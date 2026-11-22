const { ChannelType, userCooldowns, COOLDOWN_MS } = require('./DMSubmissionsConstants');
const { loadConvincedUsersCache, checkUserInServer } = require('./DMSubmissionsHelpers');
const { createDMSubmissionEmbed, createDMSubmissionRow } = require('./DMSubmissionsUI');
const { convinceUserToJoinServer } = require('./DMSubmissionsConvince');

function setupDMSubmissions(client) {
    loadConvincedUsersCache();

    client.on('messageCreate', async (message) => {
        try {
            if (message.author.bot) return;

            if (message.partial) {
                try {
                    await message.fetch();
                } catch {
                    return;
                }
            }

            const isDM = !message.guild || message.channel.type === ChannelType.DM || Boolean(message.channel.isDMBased?.());
            if (!isDM) return;

            const now = Date.now();
            const lastTime = userCooldowns.get(message.author.id) || 0;
            if (now - lastTime < COOLDOWN_MS) {
                return;
            }
            userCooldowns.set(message.author.id, now);

            const { inServer } = await checkUserInServer(client, message.author.id);

            console.log(`[DM Submission] User ${message.author.tag} (${message.author.id}) messaged bot in DM: "${message.content}". Server Member: ${inServer ? 'YES' : 'NO'}. Sending submission ticket.`);

            const embed = createDMSubmissionEmbed(inServer);
            const row = createDMSubmissionRow();

            await message.reply({
                embeds: [embed],
                components: [row]
            }).catch(async (replyErr) => {
                console.warn('[DM Submission] Direct reply failed, falling back to channel.send:', replyErr.message);
                await message.channel.send({
                    embeds: [embed],
                    components: [row]
                }).catch(sendErr => {
                    console.error('[DM Submission] Failed to send submission prompt to user DM:', sendErr.message);
                });
            });

            if (!inServer) {
                await convinceUserToJoinServer(client, message.author, message.channel);
            }
        } catch (error) {
            console.error('[DM Submission] Error handling DM message:', error);
        }
    });

    console.log('[DM Submission] Direct Message Music Submission handler initialized.');
}

module.exports = {
    setupDMSubmissions
};
