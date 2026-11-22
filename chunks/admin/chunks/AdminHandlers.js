const {
    PermissionFlagsBits,
    buildMainDashboard,
    ANNOUNCEMENT_CHANNELS,
    ADMIN_CHANNEL_ID
} = require('./AdminConstants');
const { buildAdminHelpView } = require('./AdminViewBuilders');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder, ButtonStyle } = require('./AdminConstants');

async function handleHelpCommand(message) {
    await message.delete().catch(() => {});

    const view = buildAdminHelpView();
    const dismissRow = new ActionRowBuilder().addComponents(
        ...view.components[0].components,
        new ButtonBuilder()
            .setCustomId('btn_admin_cmd_dismiss')
            .setLabel('✖️ Dismiss')
            .setStyle(ButtonStyle.Danger)
    );

    const replyMsg = await message.channel.send({
        content: `👋 **Admin Command Reference** for <@${message.author.id}>:`,
        embeds: view.embeds,
        components: [dismissRow]
    }).catch(() => null);

    if (replyMsg) {
        setTimeout(() => replyMsg.delete().catch(() => {}), 120_000);
    }
}

async function handleAnnounceButton(interaction) {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📢 Create Announcement')
        .setDescription('Select which channel(s) you want to send your announcement to:');

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('announce_select_channels')
        .setPlaceholder('Select announcement channel(s)')
        .setMinValues(1)
        .setMaxValues(ANNOUNCEMENT_CHANNELS.length)
        .addOptions(
            ANNOUNCEMENT_CHANNELS.map(ch => ({
                label: ch.label,
                value: ch.id,
                description: `Send to ${ch.label}`
            }))
        );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    return interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true
    });
}

async function handleDisabledButton(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const dashboard = await buildMainDashboard(interaction.guild);
    return interaction.editReply(dashboard);
}

async function handleRefreshButton(interaction) {
    const view = buildAdminHelpView();
    await interaction.update(view);
    const notice = await interaction.followUp({
        content: '✅ Command Center & Prefix Guide refreshed.',
        ephemeral: true
    }).catch(() => null);
    return;
}

async function handleDismissButton(interaction) {
    return interaction.message.delete().catch(() => {});
}

module.exports = {
    handleHelpCommand,
    handleAnnounceButton,
    handleDisabledButton,
    handleRefreshButton,
    handleDismissButton
};
