const {
    safeReply,
    safeUpdate,
    isUnknownInteraction,
    userCooldowns,
    USER_COOLDOWN_MS,
    EmbedBuilder
} = require('./MemeConstants');
const { fetchMemeWithFailover } = require('./MemeHelpers');
const { buildMemeEmbed, buildMemeButtons } = require('./MemeViewBuilders');

async function handleMemeRequest(target, userId, userTag, subreddit = null) {
    try {
        const isInteraction = Boolean(target && (typeof target.isRepliable === 'function' ? target.isRepliable() : target.token));

        const lastTime = userCooldowns.get(userId);
        if (lastTime && Date.now() - lastTime < USER_COOLDOWN_MS) {
            const remaining = Math.ceil((USER_COOLDOWN_MS - (Date.now() - lastTime)) / 1000);
            const warning = `⏳ Slow down, <@${userId}>! Please wait **${remaining}s** before grabbing another meme.`;
            if (isInteraction) {
                return await safeReply(target, { content: warning, ephemeral: true });
            } else if (target.reply) {
                return await target.reply({ content: warning }).catch(() => {});
            }
            return;
        }
        userCooldowns.set(userId, Date.now());

        const result = await fetchMemeWithFailover(subreddit);

        if (result.allExhausted) {
            const exhaustedEmbed = new EmbedBuilder()
                .setColor(0xED4245)
                .setTitle('⚠️ that\'s all for today')
                .setDescription(
                    'All free meme APIs have reached their daily limit or are temporarily on cooldown.\n\n' +
                    '📌 **Note:** *that\'s all for today*\n' +
                    'Check back soon or try again later once the API quotas refresh!'
                )
                .setFooter({ text: 'that\'s all for today • Free Meme API Quota Limit' })
                .setTimestamp();

            const payload = { embeds: [exhaustedEmbed], components: [] };
            if (isInteraction) {
                return await safeUpdate(target, payload);
            } else if (target.reply) {
                return await target.reply(payload).catch(() => target.channel?.send(payload).catch(() => {}));
            } else if (target.channel && target.channel.send) {
                return await target.channel.send(payload).catch(() => {});
            }
            return;
        }

        const embed = buildMemeEmbed(result.meme, result.apiName, userTag);
        const buttons = buildMemeButtons();
        const payload = { embeds: [embed], components: [buttons] };

        if (isInteraction) {
            return await safeUpdate(target, payload);
        } else if (target.reply) {
            return await target.reply(payload).catch(() => target.channel?.send(payload).catch(() => {}));
        } else if (target.channel && target.channel.send) {
            return await target.channel.send(payload).catch(() => {});
        }
    } catch (err) {
        if (isUnknownInteraction(err)) return;
        console.error('[Meme] Error handling meme request:', err);
    }
}

module.exports = {
    handleMemeRequest
};
