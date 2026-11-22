const {
    ADMIN_CHANNEL_ID,
    PermissionFlagsBits
} = require('./AdminConstants');
const { buildAdminHelpView } = require('./AdminViewBuilders');
const {
    handleHelpCommand,
    handleAnnounceButton,
    handleDisabledButton,
    handleRefreshButton,
    handleDismissButton
} = require('./AdminHandlers');

function setupAdminCommands(client) {
    client.once('clientReady', async () => {
        try {
            const channel = await client.channels.fetch(ADMIN_CHANNEL_ID).catch(() => null);
            if (!channel) {
                console.warn(`[AdminCommands] Admin channel ${ADMIN_CHANNEL_ID} not found.`);
                return;
            }

            const messages = await channel.messages.fetch({ limit: 15 }).catch(() => null);
            const existing = messages?.find(
                m => m.author.id === client.user.id &&
                     m.embeds.some(e => e.data?.title?.includes('Command Center & Prefix Guide'))
            );

            const view = buildAdminHelpView();

            if (existing) {
                const existingEmbed = existing.embeds?.[0];
                const needsUpdate = !existingEmbed ||
                    existingEmbed.title !== view.embeds[0].data?.title ||
                    existingEmbed.description !== view.embeds[0].data?.description;

                if (needsUpdate) {
                    await existing.edit(view).catch(() => null);
                    console.log('[AdminCommands] Updated existing Prefix & Commands Guide embed.');
                } else {
                    console.log('[AdminCommands] Prefix & Commands Guide embed is already up to date.');
                }
            } else {
                await channel.send(view).catch(() => null);
                console.log('[AdminCommands] Posted new Prefix & Commands Guide embed.');
            }
        } catch (err) {
            console.error('[AdminCommands] Error initializing command guide panel:', err);
        }
    });

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;

        const content = message.content.trim().toLowerCase();

        if (content !== '/' && content !== '/help' && content !== '/commands') {
            return;
        }

        const isAdmin = message.member?.permissions?.has(PermissionFlagsBits.Administrator);
        if (!isAdmin) return;

        await handleHelpCommand(message);
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;

        const { customId, member } = interaction;
        if (!customId.startsWith('btn_admin_cmd_')) return;

        if (!member?.permissions?.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                content: '❌ Only Administrators can interact with this panel.',
                ephemeral: true
            });
        }

        if (customId === 'btn_admin_cmd_announce') {
            return await handleAnnounceButton(interaction);
        }

        if (customId === 'btn_admin_cmd_disabled') {
            return await handleDisabledButton(interaction);
        }

        if (customId === 'btn_admin_cmd_refresh') {
            return await handleRefreshButton(interaction);
        }

        if (customId === 'btn_admin_cmd_dismiss') {
            return await handleDismissButton(interaction);
        }
    });
}

module.exports = {
    setupAdminCommands
};
