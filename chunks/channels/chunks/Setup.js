const { PermissionFlagsBits, CONFIG_CHANNEL_ID, initChannelConfigs } = require('./Constants');
const { buildMainDashboard } = require('./DashboardBuilders');
const { handleRestrictedMessage } = require('./MessageHandler');
const { handleChannelConfigInteraction } = require('./InteractionHandler');

function setupChannelConfig(client) {
    initChannelConfigs();

    const registerSlashCommand = async () => {
        try {
            if (client.application) {
                await client.application.commands.create({
                    name: 'disabled',
                    description: 'Configure disabled channels, modes, and restricted roles (Admin only)',
                    defaultMemberPermissions: PermissionFlagsBits.Administrator
                });
                console.log('[ChannelConfig] Registered /disabled slash command');
            }
        } catch (err) {
            console.error('[ChannelConfig] Error registering slash command:', err.message);
        }
    };

    if (client.isReady()) {
        registerSlashCommand();
    } else {
        client.once('clientReady', registerSlashCommand);
    }

    client.on('messageCreate', async message => {
        if (!message.guild || message.author.bot) return;

        const content = message.content.trim().toLowerCase();

        if (content === '/disabled' || content === '!disabled') {
            if (message.channelId !== CONFIG_CHANNEL_ID) {
                if (message.member?.permissions.has(PermissionFlagsBits.Administrator)) {
                    const warning = await message.reply(
                        `⚠️ The \`/disabled\` command can only be used in <#${CONFIG_CHANNEL_ID}>.`
                    ).catch(() => null);
                    if (warning) setTimeout(() => warning.delete().catch(() => null), 6000);
                }
                return;
            }

            if (!message.member?.permissions.has(PermissionFlagsBits.Administrator)) {
                const warning = await message.reply(
                    '❌ You must be an Administrator to configure disabled channels.'
                ).catch(() => null);
                if (warning) setTimeout(() => warning.delete().catch(() => null), 6000);
                return;
            }

            await message.delete().catch(() => null);

            const dashboard = await buildMainDashboard(message.guild);
            await message.channel.send(dashboard).catch(err => {
                console.error('[ChannelConfig] Failed to send dashboard:', err);
            });
            return;
        }

        await handleRestrictedMessage(message);
    });

    client.on('interactionCreate', async interaction => {
        try {
            if (interaction.isChatInputCommand() && interaction.commandName === 'disabled') {
                if (interaction.channelId !== CONFIG_CHANNEL_ID) {
                    return await interaction.reply({
                        content: `⚠️ The \`/disabled\` command can only be used in <#${CONFIG_CHANNEL_ID}>.`,
                        ephemeral: true
                    });
                }

                if (!interaction.member?.permissions.has(PermissionFlagsBits.Administrator)) {
                    return await interaction.reply({
                        content: '❌ You must be an Administrator to configure disabled channels.',
                        ephemeral: true
                    });
                }

                await interaction.deferReply({ ephemeral: true });
                const dashboard = await buildMainDashboard(interaction.guild);
                return await interaction.editReply(dashboard);
            }

            const customId = interaction.customId;
            if (customId && (customId.startsWith('btn_dis_') || customId.startsWith('dis_sel_'))) {
                await handleChannelConfigInteraction(interaction);
            }
        } catch (err) {
            console.error('[ChannelConfig] Interaction Error:', err);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: '❌ An error occurred while processing your request.',
                    ephemeral: true
                }).catch(() => null);
            }
        }
    });
}

module.exports = {
    setupChannelConfig
};
