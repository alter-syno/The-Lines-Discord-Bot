const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ADMIN_COMMAND_CHANNEL_ID } = require('./BotInviteConstants');
const { hasPermission } = require('./BotInviteHelpers');

async function handleMessage(message) {
    if (message.author.bot || !message.guild) return;

    const content = message.content.trim();
    let inputPassword = null;

    if (/^\/invite\s+password\s*:\s*/i.test(content)) {
        inputPassword = content.replace(/^\/invite\s+password\s*:\s*/i, '').trim();
    } else if (/^\/invite\s*:\s*/i.test(content)) {
        inputPassword = content.replace(/^\/invite\s*:\s*/i, '').trim();
    } else if (/^\/invite\s+/i.test(content)) {
        inputPassword = content.replace(/^\/invite\s+/i, '').trim();
    } else {
        return;
    }

    await message.delete().catch(() => {});

    if (message.channel.id !== ADMIN_COMMAND_CHANNEL_ID) {
        const warnMsg = await message.channel.send({
            content: `❌ <@${message.author.id}>, the \`/invite\` command can only be used in <#${ADMIN_COMMAND_CHANNEL_ID}>.`
        }).catch(() => null);
        if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 5000);
        return;
    }

    if (!hasPermission(message.member, message.guild)) {
        const warnMsg = await message.channel.send({
            content: `❌ <@${message.author.id}>, you do not have permission to use this command. Accessible only to authorized staff roles.`
        }).catch(() => null);
        if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 5000);
        return;
    }

    const expectedPassword = process.env.INVITE_PASSWORD || 'invite123';
    if (inputPassword !== expectedPassword) {
        const warnMsg = await message.channel.send({
            content: `❌ <@${message.author.id}>, invalid authorization password.`
        }).catch(() => null);
        if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 5000);
        return;
    }

    const bridgeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`open_botinvite_ephemeral_${message.author.id}`)
            .setLabel('Start Invite Setup (Private)')
            .setStyle(ButtonStyle.Success)
            .setEmoji('🔒')
    );

    const bridgeMsg = await message.channel.send({
        content: `🔒 <@${message.author.id}>, authorization verified. Click below to start your private invite setup:`,
        components: [bridgeRow]
    }).catch(() => null);

    if (bridgeMsg) {
        setTimeout(() => bridgeMsg.delete().catch(() => {}), 30_000);
    }
}

module.exports = {
    handleMessage
};
