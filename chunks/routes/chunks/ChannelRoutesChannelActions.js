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
    userSelectionState
} = require('./ChannelRoutesConstants');
const { buildChannelsMenuComponents } = require('./ChannelRoutesMenuBuilders');
const { isProtectedChannel } = require('./ChannelRoutesProtection');

async function handleChannelNavigation(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedChannels || [];
    const page = state.channelPage || 0;
    const { embed, rows } = await buildChannelsMenuComponents(guild, userId, selectedIds, page);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleChannelPagination(interaction, userId, customId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    let page = state.channelPage || 0;
    if (customId === 'cfg_btn_chans_prev' && page > 0) page--;
    if (customId === 'cfg_btn_chans_next') page++;
    state.channelPage = page;
    userSelectionState.set(userId, state);

    const { embed, rows } = await buildChannelsMenuComponents(interaction.guild, userId, state.selectedChannels || [], page);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleChannelSelection(interaction, guild, userId, customId) {
    await deferUpdate(interaction);

    const batchKey = customId;
    const state = userSelectionState.get(userId) || {};
    state.selectedChannelsMap = state.selectedChannelsMap || {};
    state.selectedChannelsMap[batchKey] = interaction.values;
    state.selectedChannels = Array.from(new Set(Object.values(state.selectedChannelsMap).flat()));
    userSelectionState.set(userId, state);

    const page = state.channelPage || 0;
    const { embed, rows } = await buildChannelsMenuComponents(guild, userId, state.selectedChannels, page);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleChannelClear(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    state.selectedChannelsMap = {};
    state.selectedChannels = [];
    userSelectionState.set(userId, state);

    const page = state.channelPage || 0;
    const { embed, rows } = await buildChannelsMenuComponents(guild, userId, [], page);
    return await interaction.editReply({ embeds: [embed], components: rows });
}

async function handleChannelContinue(interaction, guild, userId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId) || {};
    const selectedIds = state.selectedChannels || [];

    if (selectedIds.length === 0) {
        const page = state.channelPage || 0;
        const { embed, rows } = await buildChannelsMenuComponents(guild, userId, [], page);
        embed.setTitle('⚠️ No Channels Selected');
        embed.setDescription('Please select at least one channel from the menu below before clicking **Continue**.');
        return await interaction.editReply({ embeds: [embed], components: rows });
    }

    const channelMentions = selectedIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('💬 Channel Actions')
        .setDescription(
            `You selected **${selectedIds.length} channel(s)**:\n${channelMentions}\n\n` +
            'What would you like to do with these channels for your view?'
        )
        .setColor(EMBED_COLOR);

    const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_act_show_chans')
            .setLabel('👁️ Show (Make Visible)')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_act_hide_chans')
            .setLabel('🙈 Hide (Not Visible)')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('cfg_act_reset_chans')
            .setLabel('🔄 Reset to Default')
            .setStyle(ButtonStyle.Secondary)
    );

    const backRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_nav_channels')
            .setLabel('⬅️ Change Channels')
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

async function handleChannelAction(interaction, guild, userId, customId) {
    await deferUpdate(interaction);

    const state = userSelectionState.get(userId);
    const targetIds = state?.selectedChannels || [];

    if (targetIds.length === 0) {
        return await interaction.editReply({
            content: '⚠️ No channels selected. Please go back and select channels first.',
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('cfg_nav_channels').setLabel('⬅️ Back to Channels').setStyle(ButtonStyle.Primary)
                )
            ]
        });
    }

    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    let successCount = 0;
    let errorCount = 0;

    for (const chId of targetIds) {
        const ch = allChannels.get(chId);
        if (!ch) continue;

        if (customId === 'cfg_act_hide_chans' && isProtectedChannel(chId, ch.parentId)) {
            continue;
        }

        try {
            if (customId === 'cfg_act_show_chans') {
                await ch.permissionOverwrites.edit(userId, {
                    ViewChannel: true
                }, { reason: `User visibility preference: Show channel for ${interaction.user.tag}` });
            } else if (customId === 'cfg_act_hide_chans') {
                await ch.permissionOverwrites.edit(userId, {
                    ViewChannel: false
                }, { reason: `User visibility preference: Hide channel for ${interaction.user.tag}` });
            } else if (customId === 'cfg_act_reset_chans') {
                await ch.permissionOverwrites.delete(userId, `User visibility preference: Reset channel for ${interaction.user.tag}`).catch(() => null);
            }
            successCount++;
        } catch (err) {
            console.error(`[ChannelRoutes] Error updating channel ${chId}:`, err.message);
            errorCount++;
        }
    }

    if (customId === 'cfg_act_show_chans' || customId === 'cfg_act_hide_chans') {
        const preference = customId === 'cfg_act_show_chans' ? 'visible' : 'hidden';
        const itemsToSave = targetIds.map(chId => {
            const ch = allChannels.get(chId);
            return {
                channelId: chId,
                channelName: ch?.name || '',
                type: 'channel',
                preference
            };
        });
        setUserPreferences(userId, guild.id, itemsToSave).catch(err =>
            console.warn('[ChannelRoutes Database] Error saving channel preferences:', err.message)
        );
    } else if (customId === 'cfg_act_reset_chans') {
        removeUserPreferences(userId, guild.id, targetIds).catch(err =>
            console.warn('[ChannelRoutes Database] Error removing channel preferences:', err.message)
        );
    }

    const actionLabel = customId === 'cfg_act_show_chans'
        ? 'made visible'
        : (customId === 'cfg_act_hide_chans' ? 'hidden' : 'reset to server default');

    const resultEmbed = new EmbedBuilder()
        .setTitle('✅ Channels Updated')
        .setDescription(
            `Successfully **${actionLabel}** ${successCount} channel(s) for your view!` +
            (errorCount > 0 ? `\n⚠️ (${errorCount} could not be updated due to missing permissions).` : '')
        )
        .setColor(EMBED_COLOR);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cfg_nav_channels').setLabel('💬 Configure More Channels').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('🏠 Dashboard').setStyle(ButtonStyle.Secondary)
    );

    return await interaction.editReply({ embeds: [resultEmbed], components: [row] });
}

module.exports = {
    handleChannelNavigation,
    handleChannelPagination,
    handleChannelSelection,
    handleChannelClear,
    handleChannelContinue,
    handleChannelAction
};
