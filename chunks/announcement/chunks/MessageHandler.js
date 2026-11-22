const { ALLOWED_COMMAND_CHANNELS, authorInitialAttachments } = require('./Constants');
const { buildStep1View } = require('./ViewBuilders');

async function handleMessage(message) {
    if (message.author.bot) return;
    if (!ALLOWED_COMMAND_CHANNELS.includes(message.channelId)) return;
    if (!message.content.toLowerCase().startsWith('/announce')) return;

    if (!message.member.permissions.has('Administrator')) {
        return message.reply({
            content: '❌ You do not have permission to use this command.'
        });
    }

    if (message.attachments.size > 5) {
        return message.reply({
            content: `❌ You attached **${message.attachments.size}** files. You can only attach up to **5** attachments (1-5 limit). Please try again.`
        });
    }

    const initialAttachments = Array.from(message.attachments.values()).slice(0, 5).map(att => ({
        name: att.name,
        url: att.url,
        contentType: att.contentType,
        size: att.size
    }));

    if (initialAttachments.length > 0) {
        authorInitialAttachments.set(message.author.id, initialAttachments);
    }

    await message.delete().catch(() => {});

    const step1View = buildStep1View(initialAttachments.length);
    await message.channel.send({
        embeds: step1View.embeds,
        components: step1View.components
    });
}

module.exports = {
    handleMessage
};
