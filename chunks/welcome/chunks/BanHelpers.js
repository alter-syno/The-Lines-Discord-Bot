const { getInviter, getInviterId, getInviterData, findInviterIdByUsername, getOriginalInviterData } = require('./BanConstants');
const { buildDiscordInviteUrl } = require('../../api/api');

async function resolveInviterForBan(user, guild, client) {
    const inviterData = getInviterData(user.id);
    let realInviter = inviterData?.username || getInviter(user.id);
    let inviterId = inviterData?.userId || getInviterId(user.id);
    let inviteCode = inviterData?.code || null;
    let inviteLink = inviterData?.link || (inviteCode ? buildDiscordInviteUrl(inviteCode) : null);
    let showInviterName = inviterData ? inviterData.showInviterName !== false : true;

    if (!realInviter || !inviterId) {
        const originalData = await getOriginalInviterData(user.id);
        if (originalData) {
            if (!realInviter) realInviter = originalData.username;
            if (!inviterId) inviterId = originalData.userId;
            if (!inviteCode && originalData.inviteCode) inviteCode = originalData.inviteCode;
            if (!inviteLink && originalData.inviteLink) inviteLink = originalData.inviteLink;
            if (originalData.showInviterName !== undefined) {
                showInviterName = originalData.showInviterName;
            }
        }
    }
    if (inviteCode && !inviteLink) {
        inviteLink = buildDiscordInviteUrl(inviteCode);
    }

    if (realInviter && !inviterId) {
        inviterId = findInviterIdByUsername(realInviter);
    }
    if (realInviter && !inviterId) {
        const foundMember = guild.members.cache.find(m =>
            m.user.username.toLowerCase() === realInviter.toLowerCase() ||
            m.user.tag.toLowerCase() === realInviter.toLowerCase()
        );
        if (foundMember) {
            inviterId = foundMember.id;
        }
    }

    const displayInviter = showInviterName
        ? realInviter
        : (client.user?.username || 'The Lines Bot');

    return {
        realInviter,
        inviterId,
        inviteCode,
        inviteLink,
        showInviterName,
        displayInviter
    };
}

async function checkDuplicateBanOrKick(channel, client, user, actionTitle) {
    try {
        const recent = await channel.messages.fetch({ limit: 6 }).catch(() => null);
        if (recent) {
            const alreadyPosted = recent.find(m =>
                m.author.id === client.user.id &&
                m.embeds.some(e => e.title === actionTitle && e.description?.includes(user.username)) &&
                (Date.now() - m.createdTimestamp) < 15000
            );
            if (alreadyPosted) {
                return true;
            }
        }
    } catch {}
    return false;
}

async function cleanupDuplicateBanOrKick(channel, client, sentMessage, user, actionTitle) {
    setTimeout(async () => {
        try {
            const latest = await channel.messages.fetch({ limit: 6 }).catch(() => null);
            if (latest) {
                const duplicates = latest.filter(m =>
                    m.author.id === client.user.id &&
                    m.id !== sentMessage.id &&
                    m.embeds.some(e => e.title === actionTitle && e.description?.includes(user.username)) &&
                    Math.abs(m.createdTimestamp - sentMessage.createdTimestamp) < 15000
                );
                for (const [, dup] of duplicates) {
                    console.log(`[Ban] Cleaned up duplicate ${actionTitle} message (${dup.id}) from second bot instance.`);
                    await dup.delete().catch(() => null);
                }
            }
        } catch {}
    }, 2500);
}

module.exports = {
    resolveInviterForBan,
    checkDuplicateBanOrKick,
    cleanupDuplicateBanOrKick
};
