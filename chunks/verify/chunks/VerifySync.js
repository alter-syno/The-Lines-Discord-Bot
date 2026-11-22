const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, VERIFY_CHANNEL_ID, RULES_CHANNEL_ID, serverInfo } = require('./VerifyConstants');

async function syncVerifyEmbeds(client) {
    try {
        const channel = await client.channels.fetch(VERIFY_CHANNEL_ID).catch(() => null);
        if (!channel) {
            console.warn('[Verify] Verification channel not found:', VERIFY_CHANNEL_ID);
            return;
        }

        const messages = await channel.messages.fetch({ limit: 25 });
        const existing = messages.find(
            m => m.author.id === client.user.id && m.embeds.some(e => e.data?.title === '🔒 Verification')
        );

        const highlightsText = serverInfo.highlights
            .map(h => `${h.emoji} **${h.label}** — ${h.detail}`)
            .join('\n');

        const serverEmbed = new EmbedBuilder()
            .setColor(0x2b2d31)
            .setTitle(serverInfo.title)
            .setDescription(
                `*${serverInfo.tagline}*\n\n` +
                `${serverInfo.description}\n\n` +
                highlightsText
            )
            .setFooter({ text: serverInfo.footer });

        const verifyEmbed = new EmbedBuilder()
            .setColor(0x2b2d31)
            .setTitle('🔒 Verification')
            .setDescription(
                `Read the rules in <#${RULES_CHANNEL_ID}> and server info above, then click **Verify** below.\n\n` +
                `A confirmation prompt will appear — check **"I agree"** to get verified and unlock the full server.`
            )
            .setFooter({ text: 'The Lines · Verification' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify_member')
                .setLabel('Verify')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅'),
            new ButtonBuilder()
                .setCustomId('unverify_member')
                .setLabel('Unverify')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🔓')
        );

        if (existing) {
            const existingVerify = existing.embeds?.find(e => e.data?.title === '🔒 Verification');
            const needsUpdate = !existingVerify ||
                existingVerify.data?.description !== verifyEmbed.data?.description ||
                existing.embeds?.length !== 2;

            if (needsUpdate) {
                await existing.edit({ embeds: [serverEmbed, verifyEmbed], components: [row] });
                console.log('[Verify] Updated existing verification embed in-place.');
            } else {
                console.log('[Verify] Verification embed already up to date.');
            }

            const duplicates = messages.filter(m => m.author.id === client.user.id && m.id !== existing.id);
            for (const [, msg] of duplicates) {
                await msg.delete().catch(() => {});
            }
        } else {
            await channel.send({ embeds: [serverEmbed, verifyEmbed], components: [row] });
            console.log('[Verify] Verification embeds posted in channel');
        }
    } catch (error) {
        console.error('[Verify] Error posting verification embeds:', error);
    }
}

module.exports = {
    syncVerifyEmbeds
};
