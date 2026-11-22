const { ALLOWED_INFO_CHANNELS } = require('./BotInfoConstants');
const { isWhoAreYouQuery } = require('./BotInfoHelpers');
const {
    buildBotInfoOverviewView,
    buildBotInfoTechView,
    buildBotInfoFeaturesView,
    buildBotInfoStatsView
} = require('./BotInfoViewBuilders');

function setupBotInfo(client) {
    client.on('messageCreate', async (message) => {
        try {
            if (!message || message.author?.bot) return;

            if (!ALLOWED_INFO_CHANNELS.includes(message.channelId)) return;

            const content = message.content?.trim() || '';
            const lower = content.toLowerCase();

            const botUsername = client.user?.username?.toLowerCase() || '';
            const isMentioned = Boolean(
                (client.user && message.mentions.has(client.user.id) && !message.mentions.everyone) ||
                (message.reference && message.mentions.repliedUser?.id === client.user?.id) ||
                lower.includes('@the lines') ||
                lower.includes('@thelines') ||
                lower.includes('@bot') ||
                (botUsername && lower.includes(`@${botUsername}`))
            );

            const isExplicitCommand =
                lower === '!botinfo' ||
                lower === '/botinfo' ||
                lower === '!whoareyou' ||
                lower === '/whoareyou' ||
                lower === '!who' ||
                lower === '/who';

            const isWhoQuery = isWhoAreYouQuery(content);

            if ((isMentioned && isWhoQuery) || isExplicitCommand) {
                const view = buildBotInfoOverviewView(client);
                return await message.reply({
                    embeds: view.embeds,
                    components: view.components
                }).catch(err => {
                    console.error('[BotInfo] Failed to send bot info reply:', err.message);
                });
            }
        } catch (err) {
            console.error('[BotInfo] Error in messageCreate listener:', err);
        }
    });

    client.on('interactionCreate', async (interaction) => {
        try {
            if (!interaction.isButton()) return;
            const customId = interaction.customId;
            if (!customId || !customId.startsWith('btn_botinfo_')) return;

            let view;
            switch (customId) {
                case 'btn_botinfo_tech':
                    view = buildBotInfoTechView(client);
                    break;
                case 'btn_botinfo_features':
                    view = buildBotInfoFeaturesView(client);
                    break;
                case 'btn_botinfo_stats':
                    view = buildBotInfoStatsView(client);
                    break;
                case 'btn_botinfo_overview':
                default:
                    view = buildBotInfoOverviewView(client);
                    break;
            }

            return await interaction.update({
                embeds: view.embeds,
                components: view.components
            }).catch(err => {
                console.error('[BotInfo] Failed to update button interaction:', err.message);
            });
        } catch (err) {
            console.error('[BotInfo] Error in interactionCreate listener:', err);
        }
    });

    console.log(`[BotInfo] ✓ Bot info module loaded for channels: ${ALLOWED_INFO_CHANNELS.join(', ')}`);
}

module.exports = {
    setupBotInfo
};
