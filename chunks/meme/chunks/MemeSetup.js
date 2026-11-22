const {
    MEME_CHANNEL_ID,
    MEME_PREFIXES,
    userCooldowns,
    USER_COOLDOWN_MS,
    deferPublic,
    safeReply,
    isUnknownInteraction,
    MEME_APIS
} = require('./MemeConstants');
const { handleMemeRequest } = require('./MemeHandlers');

function setupMeme(client) {
    client.on('messageCreate', async (message) => {
        try {
            if (message.author.bot || !message.guild) return;

            if (message.channelId !== MEME_CHANNEL_ID) return;

            const rawContent = message.content.trim();
            const lower = rawContent.toLowerCase();

            const matchedPrefix = MEME_PREFIXES.find(prefix => {
                if (lower === prefix) return true;
                if (lower.startsWith(prefix + ' ')) return true;
                return false;
            });

            if (!matchedPrefix) return;

            const remainder = rawContent.slice(matchedPrefix.length).trim();
            const subreddit = remainder ? remainder.split(/\s+/)[0] : null;

            console.log(`[Meme] Command triggered by ${message.author.tag} in #${message.channel.name || MEME_CHANNEL_ID} (prefix: "${matchedPrefix}", arg: "${subreddit || 'none'}")`);

            await handleMemeRequest(message, message.author.id, message.author.tag, subreddit);
        } catch (err) {
            console.error('[Meme] messageCreate error:', err);
        }
    });

    client.on('interactionCreate', async (interaction) => {
        try {
            if (!interaction.isButton()) return;
            if (!interaction.customId.startsWith('meme_')) return;
            if (interaction.channelId !== MEME_CHANNEL_ID) return;
            if (interaction.replied || interaction.deferred) return;

            const lastTime = userCooldowns.get(interaction.user.id);
            if (lastTime && Date.now() - lastTime < USER_COOLDOWN_MS) {
                const remaining = Math.ceil((USER_COOLDOWN_MS - (Date.now() - lastTime)) / 1000);
                const warning = `⏳ Slow down, <@${interaction.user.id}>! Please wait **${remaining}s** before grabbing another meme.`;
                return await safeReply(interaction, { content: warning, ephemeral: true });
            }

            const acked = await deferPublic(interaction);
            if (!acked) return;

            let subreddit = null;
            if (interaction.customId === 'meme_dank') subreddit = 'dankmemes';
            if (interaction.customId === 'meme_wholesome') subreddit = 'wholesomememes';

            console.log(`[Meme] Button ${interaction.customId} clicked by ${interaction.user.tag}`);
            await handleMemeRequest(interaction, interaction.user.id, interaction.user.tag, subreddit);
        } catch (err) {
            if (isUnknownInteraction(err)) return;
            console.error('[Meme] Button interaction error:', err);
        }
    });

    console.log(`[Meme] System initialized for channel ${MEME_CHANNEL_ID} with ${MEME_APIS.length} free meme APIs & Dank Memer prefixes`);
}

module.exports = {
    setupMeme
};
