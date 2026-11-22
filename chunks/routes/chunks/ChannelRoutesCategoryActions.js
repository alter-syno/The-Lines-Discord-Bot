const {
    deferUpdate,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    setUserPreferences,
    removeUserPreferences,
    EMBED_COLOR,
    CHANNEL_CONFIG_ID,
    userSelectionState
} = require('./ChannelRoutesConstants');
const { buildCategoriesMenuComponents } = require('./ChannelRoutesMenuBuilders');
const { isProtectedCategory } = require('./ChannelRoutesProtection');

async function handleCategoryNavigation(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedCategories || [];
    const { embed, rows } = await buildCategoriesMenuComponents(guild, userId, selectedIds);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleCategorySelection(interaction, guild, userId, customId) {
    await deferUpdate(interaction);

    const batchIndex = customId.startsWith('cfg_select_cats_')
        ? parseInt(customId.replace('cfg_select_cats_', ''), 10)
        : 0;

    const state = userSelectionState.get(userId) || {};
    state.selectedCategoriesMap = state.selectedCategoriesMap || {};
    state.selectedCategoriesMap[batchIndex] = interaction.values;
    state.selectedCategories = Array.from(new Set(Object.values(state.selectedCategoriesMap).flat()));
    userSelectionState.set(userId, state);

    const { embed, rows } = await buildCategoriesMenuComponents(guild, userId, state.selectedCategories);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleCategoryClear(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    state.selectedCategoriesMap = {};
    state.selectedCategories = [];
    userSelectionState.set(userId, state);

    const { embed, rows } = await buildCategoriesMenuComponents(guild, userId, []);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleCategoryContinue(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedCategories || [];

    if (selectedIds.length === 0) {
        const { embed, rows } = await buildCategoriesMenuComponents(guild, userId, []);
        embed.setTitle('⚠️ No Categories Selected');
        embed.setDescription('Please select at least one category from the menu below before clicking **Continue**.');
        return await interaction.editReply({ embeds: [embed], components: rows });
    }

    const categoryMentions = selectedIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('📂 Category Actions')
        .setDescription(
            `You selected **${selectedIds.length} category/categories**:\n${categoryMentions}\n\n` +
            'What would you like to do with these categories for your view?'
        )
        .setColor(EMBED_COLOR);

    const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_act_show_cats')
            .setLabel('👁️ Show (Make Visible)')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_act_hide_cats')
            .setLabel('🙈 Hide (Not Visible)')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('cfg_act_reset_cats')
            .setLabel('🔄 Reset to Default')
            .setStyle(ButtonStyle.Secondary)
    );

    const backRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_nav_categories')
            .setLabel('⬅️ Change Categories')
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

    return await interaction.editReply({ embeds: [embed], components: [actionRow, backRow] });
}

async function handleCategoryAction(interaction, guild, userId, customId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId);
    const targetIds = state?.selectedCategories || [];

    if (targetIds.length === 0) {
        return await interaction.editReply({
            content: '⚠️ No categories selected. Please go back and select categories first.',
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('cfg_nav_categories').setLabel('⬅️ Back to Categories').setStyle(ButtonStyle.Primary)
                )
            ]
        });
    }

    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    const configChannel = allChannels.get(CHANNEL_CONFIG_ID);
    const configParentId = configChannel?.parentId;

    let successCount = 0;
    let errorCount = 0;

    for (const catId of targetIds) {
        if (customId === 'cfg_act_hide_cats' && isProtectedCategory(catId, configParentId)) {
            continue;
        }

        const catChannel = allChannels.get(catId);
        if (!catChannel) continue;

        try {
            if (customId === 'cfg_act_show_cats') {
                await catChannel.permissionOverwrites.edit(userId, {
                    ViewChannel: true
                }, { reason: `User visibility preference: Show category for ${interaction.user.tag}` });
            } else if (customId === 'cfg_act_hide_cats') {
                await catChannel.permissionOverwrites.edit(userId, {
                    ViewChannel: false
                }, { reason: `User visibility preference: Hide category for ${interaction.user.tag}` });
            } else if (customId === 'cfg_act_reset_cats') {
                await catChannel.permissionOverwrites.delete(userId, `User visibility preference: Reset category for ${interaction.user.tag}`).catch(() => null);
            }
            successCount++;
        } catch (err) {
            console.error(`[ChannelRoutes] Error updating category ${catId}:`, err.message);
            errorCount++;
        }
    }

    if (customId === 'cfg_act_show_cats' || customId === 'cfg_act_hide_cats') {
        const preference = customId === 'cfg_act_show_cats' ? 'visible' : 'hidden';
        const itemsToSave = targetIds.map(catId => {
            const catCh = allChannels.get(catId);
            return {
                channelId: catId,
                channelName: catCh?.name || '',
                type: 'category',
                preference
            };
        });
        setUserPreferences(userId, guild.id, itemsToSave).catch(err =>
            console.warn('[ChannelRoutes Database] Error saving category preferences:', err.message)
        );
    } else if (customId === 'cfg_act_reset_cats') {
        removeUserPreferences(userId, guild.id, targetIds).catch(err =>
            console.warn('[ChannelRoutes Database] Error removing category preferences:', err.message)
        );
    }

    const actionLabel = customId === 'cfg_act_show_cats'
        ? 'made visible'
        : (customId === 'cfg_act_hide_cats' ? 'hidden' : 'reset to server default');

    const resultEmbed = new EmbedBuilder()
        .setTitle('✅ Categories Updated')
        .setDescription(
            `Successfully **${actionLabel}** ${successCount} category/categories for your view!` +
            (errorCount > 0 ? `\n⚠️ (${errorCount} could not be updated due to missing permissions).` : '')
        )
        .setColor(EMBED_COLOR);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cfg_nav_categories').setLabel('📂 Configure More Categories').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('🏠 Dashboard').setStyle(ButtonStyle.Secondary)
    );

    return await interaction.editReply({ embeds: [resultEmbed], components: [row] });
}

module.exports = {
    handleCategoryNavigation,
    handleCategorySelection,
    handleCategoryClear,
    handleCategoryContinue,
    handleCategoryAction
};
