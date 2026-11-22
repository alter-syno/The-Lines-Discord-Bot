const { PermissionFlagsBits, getDisabledChannel } = require('./Constants');

async function handleRestrictedMessage(message) {
    if (!message.guild || message.author.bot) return false;

    const config = getDisabledChannel(message.channelId);
    if (!config) return false;

    const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
    if (!member) return false;

    if (member.permissions.has(PermissionFlagsBits.Administrator) || message.guild.ownerId === message.author.id) {
        return false;
    }

    if (config.targetType === 'specific') {
        if (!config.roleIds || config.roleIds.length === 0) return false;
        const hasRestrictedRole = config.roleIds.some(roleId => member.roles.cache.has(roleId));
        if (!hasRestrictedRole) {
            return false;
        }
    }

    const hasText = !!(message.content && message.content.trim().length > 0);
    const hasAttachments = !!(message.attachments && message.attachments.size > 0);
    const hasStickers = !!(message.stickers && message.stickers.size > 0);

    let isViolation = false;
    let dmText = '';

    if (config.mode === 'no_messages') {
        if (hasText) {
            isViolation = true;
            dmText = `❌ No messages are allowed in #${message.channel.name}. This message is only visible to you.`;
        }
    } else if (config.mode === 'no_attachments') {
        if (hasAttachments || hasStickers) {
            isViolation = true;
            dmText = `❌ No attachments are allowed in #${message.channel.name}. This message is only visible to you.`;
        }
    } else if (config.mode === 'both') {
        if (hasText || hasAttachments || hasStickers) {
            isViolation = true;
            if (hasAttachments && !hasText) {
                dmText = `❌ No attachments are allowed in #${message.channel.name}. This message is only visible to you.`;
            } else {
                dmText = `❌ No messages are allowed in #${message.channel.name}. This message is only visible to you.`;
            }
        }
    }

    if (!isViolation) return false;

    try {
        await message.delete();
    } catch (err) {
        console.error(`[ChannelConfig] Failed to delete restricted message in #${message.channel.name}:`, err.message);
    }

    try {
        await message.author.send({ content: dmText });
    } catch (dmErr) {
        console.log(`[ChannelConfig] Could not DM user ${message.author.tag} (DMs might be closed)`);
    }

    return true;
}

module.exports = {
    handleRestrictedMessage
};
