const {
    deferUpdate,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionFlagsBits,
    setUserPreferences,
    EMBED_COLOR,
    CHANNEL_CONFIG_ID,
    userSelectionState
} = require('./ChannelRoutesConstants');
const { buildExclusiveMenuComponents } = require('./ChannelRoutesMenuBuilders');
const { isProtectedCategory } = require('./ChannelRoutesProtection');

async function handleExclusiveNavigation(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedExclusive || [];
    const { embed, rows } = await buildExclusiveMenuComponents(guild, userId, selectedIds);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleExclusiveSelection(interaction, guild, userId, customId) {
    await deferUpdate(interaction);

    const batchIndex = customId.startsWith('cfg_select_excl_')
        ? parseInt(customId.replace('cfg_select_excl_', ''), 10)
        : 0;

    const state = userSelectionState.get(userId) || {};
    state.selectedExclusiveMap = state.selectedExclusiveMap || {};
    state.selectedExclusiveMap[batchIndex] = interaction.values;
    state.selectedExclusive = Array.from(new Set(Object.values(state.selectedExclusiveMap).flat()));
    userSelectionState.set(userId, state);

    const { embed, rows } = await buildExclusiveMenuComponents(guild, userId, state.selectedExclusive);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleExclusiveContinue(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedExclusive || [];

    if (selectedIds.length === 0) {
        const { embed, rows } = await buildExclusiveMenuComponents(guild, userId, []);
        embed.setTitle('⚠️ No Categories Selected');
        embed.setDescription('Please select at least one category to keep visible before clicking **Continue**.');
        return await interaction.editReply({ embeds: [embed], components: rows });
    }

    const categoryMentions = selectedIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('🌟 Confirm Exclusive Visibility')
        .setDescription(
            `You selected to keep **${selectedIds.length} category/categories** visible:\n${categoryMentions}\n\n` +
            '⚠️ **All other non-protected categories in the server will be hidden from your account.**\n' +
            '*(Protected categories are always kept visible)*\n\n' +
            'Are you ready to apply this configuration?'
        )
        .setColor(EMBED_COLOR);

    const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_act_apply_exclusive')
            .setLabel('✨ Apply Exclusive Visibility')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_exclusive')
            .setLabel('⬅️ Change Selection')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('cfg_act_unhide_all')
            .setLabel('👁️ Unhide All')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_main')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );

    return await interaction.editReply({ embeds: [embed], components: [actionRow] });
}

async function handleExclusiveApply(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId);
    const keepCategoryIds = new Set(state?.selectedExclusive || []);

    if (keepCategoryIds.size === 0) {
        return await interaction.editReply({
            content: '⚠️ No categories selected. Please go back and select categories first.',
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('cfg_nav_exclusive').setLabel('⬅️ Back').setStyle(ButtonStyle.Primary)
                )
            ]
        });
    }

    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    const configChannel = allChannels.get(CHANNEL_CONFIG_ID);
    const configParentId = configChannel?.parentId;

    let visibleCount = 0;
    let hiddenCount = 0;

    for (const [id, ch] of allChannels) {
        if (ch.type !== ChannelType.GuildCategory) continue;

        try {
            if (keepCategoryIds.has(id)) {
                await ch.permissionOverwrites.edit(userId, {
                    ViewChannel: true
                }, { reason: `Exclusive visibility: Keep visible for ${interaction.user.tag}` });
                visibleCount++;
            } else {
                if (isProtectedCategory(id, configParentId)) continue;

                await ch.permissionOverwrites.edit(userId, {
                    ViewChannel: false
                }, { reason: `Exclusive visibility: Hide category for ${interaction.user.tag}` });
                hiddenCount++;
            }
        } catch (err) {
            console.error(`[ChannelRoutes] Error updating category ${id}:`, err.message);
        }
    }

    const exclusiveItems = [];
    for (const [id, ch] of allChannels) {
        if (ch.type !== ChannelType.GuildCategory) continue;
        if (isProtectedCategory(id, configParentId)) continue;
        if (keepCategoryIds.has(id)) {
            exclusiveItems.push({
                channelId: id,
                channelName: ch.name || '',
                type: 'category',
                preference: 'visible',
                isExclusive: true
            });
        } else {
            exclusiveItems.push({
                channelId: id,
                channelName: ch.name || '',
                type: 'category',
                preference: 'hidden',
                isExclusive: true
            });
        }
    }
    if (exclusiveItems.length > 0) {
        setUserPreferences(userId, guild.id, exclusiveItems).catch(err =>
            console.warn('[ChannelRoutes Database] Error saving exclusive preferences:', err.message)
        );
    }

    const embed = new EmbedBuilder()
        .setTitle('✨ Exclusive View Applied!')
        .setDescription(
            `Your channel view has been updated!\n\n` +
            `• **${visibleCount} categories** are now visible to your preference.\n` +
            `• **${hiddenCount} categories** have been hidden from your view.\n` +
            `• **Protected categories** remain visible.\n\n` +
            `*(You can click **Unhide All Channels** anytime to restore all channels!)*`
        )
        .setColor(EMBED_COLOR);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All Channels').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('🏠 Back to Dashboard').setStyle(ButtonStyle.Primary)
    );

    return await interaction.editReply({ embeds: [embed], components: [row] });
}

module.exports = {
    handleExclusiveNavigation,
    handleExclusiveSelection,
    handleExclusiveContinue,
    handleExclusiveApply
};
