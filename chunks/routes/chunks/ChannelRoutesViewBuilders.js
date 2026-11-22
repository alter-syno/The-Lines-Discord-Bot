const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EMBED_COLOR
} = require('./ChannelRoutesConstants');

function buildMainConfigEmbed() {
    return new EmbedBuilder()
        .setTitle('📁 Channel & Category Visibility Settings')
        .setDescription(
            'Customize which categories and channels are visible to you on **The Lines**!\n\n' +
            'Use the interactive controls to clean up your channel sidebar and hide channels or categories you don\'t need.\n\n' +
            '───────────────────────────────────────────────────────────────\n' +
            '📂 **Category Visibility** • Show or hide entire customizable categories\n' +
            '💬 **Channel Visibility** • Show or hide individual customizable channels\n' +
            '🌟 **Exclusive View** • Show ONLY your selected categories & hide the rest\n' +
            '👁️ **Unhide All Channels** • Restore all channels & categories immediately\n' +
            '📋 **My Overrides** • View all channels currently hidden or customized\n' +
            '🔄 **Reset to Default** • Clear your custom visibility overrides anytime\n' +
            '───────────────────────────────────────────────────────────────\n\n' +
            '*Click the **Configure** button below to open your personal visibility dashboard.*'
        )
        .setColor(EMBED_COLOR)
        .setFooter({ text: 'The Lines • Channel Visibility Management' })
        .setTimestamp();
}

function buildMainConfigRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_channel_configure')
            .setLabel('⚙️ Configure')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('⚙️')
    );
}

function buildDashboardEmbed(user) {
    return new EmbedBuilder()
        .setTitle('🎛️ Channel Visibility Dashboard')
        .setDescription(
            `Welcome, <@${user.id}>!\n\n` +
            'Choose an option below to customize which categories and channels are visible to you:\n\n' +
            '📂 **Categories** — View and configure customizable categories (Show / Hide)\n' +
            '💬 **Channels** — View and configure customizable channels (Show / Hide)\n' +
            '🌟 **Exclusive View** — Pick categories to keep; hide all others from your view\n' +
            '👁️ **Unhide All Channels** — Restore ALL channels and categories immediately\n' +
            '📋 **My Overrides** — View all channels currently hidden or forced visible\n' +
            '🔄 **Reset All** — Clear all your personal overrides and restore defaults\n\n' +
            '🛡️ *Note: Server rules, announcements, and info channels are protected and cannot be hidden.*'
        )
        .setColor(EMBED_COLOR)
        .setFooter({ text: 'Settings are personal to your account' });
}

function buildDashboardRows() {
    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_nav_categories')
            .setLabel('📂 Categories')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('cfg_nav_channels')
            .setLabel('💬 Channels')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('cfg_nav_exclusive')
            .setLabel('🌟 Exclusive View')
            .setStyle(ButtonStyle.Success)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_act_unhide_all')
            .setLabel('👁️ Unhide All Channels')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_status')
            .setLabel('📋 My Overrides')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('cfg_act_reset_all')
            .setLabel('🔄 Reset All')
            .setStyle(ButtonStyle.Danger)
    );

    return [row1, row2];
}

module.exports = {
    buildMainConfigEmbed,
    buildMainConfigRow,
    buildDashboardEmbed,
    buildDashboardRows
};
