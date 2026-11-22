const {
    deferUpdate,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionFlagsBits,
    resetAllUserPreferences,
    getUserPreferences,
    EMBED_COLOR,
    userSelectionState
} = require('./ChannelRoutesConstants');

async function handleUnhideAll(interaction, guild, userId) {
    await deferUpdate(interaction);

    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    let clearedCount = 0;

    if (allChannels) {
        for (const [, ch] of allChannels) {
            try {
                await ch.permissionOverwrites.delete(userId, `Unhide/Reset requested by ${interaction.user.tag}`).catch(() => null);
                clearedCount++;
            } catch (err) {
            }
        }
    }

    userSelectionState.delete(userId);

    resetAllUserPreferences(userId, guild.id).catch(err =>
        console.warn('[ChannelRoutes Database] Error resetting preferences:', err.message)
    );

    const embed = new EmbedBuilder()
        .setTitle('👁️ All Channels & Categories Restored!')
        .setDescription(
            `Successfully restored all channels and categories for <@${userId}>!\n\n` +
            '• All custom hidden channel overrides have been completely removed.\n' +
            '• Every channel and category in the server is now visible in your sidebar according to server defaults.\n\n' +
            '*(Tip: If your Discord sidebar does not refresh immediately, press `Ctrl + R` or switch channels).*'
        )
        .setColor(EMBED_COLOR)
        .setFooter({ text: 'All server channels restored' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cfg_nav_channels').setLabel('💬 Configure Channels').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('cfg_nav_categories').setLabel('📂 Configure Categories').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('🏠 Dashboard').setStyle(ButtonStyle.Secondary)
    );

    return await interaction.editReply({ embeds: [embed], components: [row] });
}

async function handleStatusView(interaction, guild, userId) {
    await deferUpdate(interaction);

    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    if (!allChannels) {
        return await interaction.editReply({
            content: '❌ Failed to fetch channels.',
            components: []
        });
    }

    const forcedVisible = [];
    const hidden = [];

    for (const [id, ch] of allChannels) {
        const overwrite = ch.permissionOverwrites.cache.get(userId);
        if (!overwrite) continue;

        if (overwrite.allow.has(PermissionFlagsBits.ViewChannel)) {
            forcedVisible.push(`<#${id}> (${ch.type === ChannelType.GuildCategory ? 'Category' : 'Channel'})`);
        } else if (overwrite.deny.has(PermissionFlagsBits.ViewChannel)) {
            hidden.push(`<#${id}> (${ch.type === ChannelType.GuildCategory ? 'Category' : 'Channel'})`);
        }
    }

    const dbPrefs = await getUserPreferences(userId, guild.id);
    const dbHiddenCount = dbPrefs.filter(p => p.preference === 'hidden').length;
    const dbVisibleCount = dbPrefs.filter(p => p.preference === 'visible').length;

    const embed = new EmbedBuilder()
        .setTitle('📋 Your Active Visibility Overrides')
        .setColor(EMBED_COLOR)
        .setDescription(
            `Here is the list of custom visibility settings currently active for <@${userId}>:\n\n` +
            `👁️ **Forced Visible (${forcedVisible.length}):**\n` +
            (forcedVisible.length > 0 ? forcedVisible.slice(0, 15).join('\n') : '*None*') +
            '\n\n' +
            `🙈 **Hidden from You (${hidden.length}):**\n` +
            (hidden.length > 0 ? hidden.slice(0, 15).join('\n') : '*None*') +
            (dbPrefs.length > 0
                ? `\n\n💾 **Database Synced:** \`${dbPrefs.length}\` indexed overrides saved (\`${dbHiddenCount}\` hidden, \`${dbVisibleCount}\` forced visible)`
                : '')
        )
        .setFooter({ text: 'Click "Unhide All Channels" anytime to clear all overrides' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All Channels').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('cfg_act_reset_all').setLabel('🔄 Reset All Overrides').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('🏠 Back to Dashboard').setStyle(ButtonStyle.Secondary)
    );

    return await interaction.editReply({ embeds: [embed], components: [row] });
}

module.exports = {
    handleUnhideAll,
    handleStatusView
};
