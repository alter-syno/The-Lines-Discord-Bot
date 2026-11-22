const { buildMainConfigEmbed, buildMainConfigRow } = require('./ChannelRoutesViewBuilders');
const { saveChannelRoutesConfig, CHANNEL_CONFIG_ID } = require('./ChannelRoutesConstants');

async function syncChannelRoutesMessage(client) {
    try {
        const channel = await client.channels.fetch(CHANNEL_CONFIG_ID).catch(console.error);
        if (!channel) {
            console.error(`[ChannelRoutes] Channel not found: ${CHANNEL_CONFIG_ID}`);
            return;
        }

        console.log(`[ChannelRoutes] Checking configure message in #${channel.name} (${CHANNEL_CONFIG_ID})...`);
        const messages = await channel.messages.fetch({ limit: 50 }).catch(console.error);
        if (!messages) return;

        const existingMessage = messages.find(m =>
            m.author.id === client.user.id &&
            (
                m.embeds.some(e => e.title && e.title.includes('Channel & Category Visibility')) ||
                m.components.some(row => row.components.some(c => c.customId === 'btn_channel_configure' || c.customId === 'configure_channels'))
            )
        );

        const embed = buildMainConfigEmbed();
        const row = buildMainConfigRow();

        if (existingMessage) {
            const existingEmbed = existingMessage.embeds?.[0];
            const needsUpdate = !existingEmbed ||
                existingEmbed.title !== embed.data.title ||
                existingEmbed.description !== embed.data.description;

            if (needsUpdate) {
                console.log(`[ChannelRoutes] ✓ Existing configure message found (ID: ${existingMessage.id}). Updating content...`);
                await existingMessage.edit({ embeds: [embed], components: [row] }).catch(console.error);
            } else {
                console.log(`[ChannelRoutes] ✓ Existing configure message found and already up to date (ID: ${existingMessage.id}).`);
            }
            saveChannelRoutesConfig({
                guildId: channel.guild?.id || 'guild',
                channelId: channel.id,
                messageId: existingMessage.id
            }).catch(err => console.warn('[ChannelRoutes Database] Failed to save config message:', err.message));
        } else {
            console.log(`[ChannelRoutes] Sending initial configure message in #${channel.name}...`);
            const newMsg = await channel.send({ embeds: [embed], components: [row] }).catch(console.error);
            if (newMsg) {
                saveChannelRoutesConfig({
                    guildId: channel.guild?.id || 'guild',
                    channelId: channel.id,
                    messageId: newMsg.id
                }).catch(err => console.warn('[ChannelRoutes Database] Failed to save config message:', err.message));
            }
        }
    } catch (err) {
        console.error('[ChannelRoutes] Error syncing configure message:', err);
    }
}

module.exports = {
    syncChannelRoutesMessage
};
