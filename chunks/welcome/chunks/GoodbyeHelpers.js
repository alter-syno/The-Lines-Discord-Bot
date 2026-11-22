const { getInviter, getInviterId, getInviterData, findInviterIdByUsername, getOriginalInviterData } = require('./GoodbyeConstants');
const { buildDiscordInviteUrl } = require('../../api/api');

async function resolveInviterForGoodbye(member, client) {
    const inviterData = getInviterData(member.id);
    let realInviter = inviterData?.username || getInviter(member.id);
    let inviterId = inviterData?.userId || getInviterId(member.id);
    let inviteCode = inviterData?.code || null;
    let inviteLink = inviterData?.link || (inviteCode ? buildDiscordInviteUrl(inviteCode) : null);
    let showInviterName = inviterData ? inviterData.showInviterName !== false : true;

    if (!realInviter || !inviterId) {
        const originalData = await getOriginalInviterData(member.id);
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
        const foundMember = member.guild.members.cache.find(m =>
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

async function checkDuplicateGoodbye(channel, client, member) {
    try {
        const recent = await channel.messages.fetch({ limit: 6 }).catch(() => null);
        if (recent) {
            const targetName = member.user?.username || member.displayName;
            const alreadyPosted = recent.find(m =>
                m.author.id === client.user.id &&
                m.embeds.some(e => e.title === 'A member has left' && e.description?.includes(targetName)) &&
                (Date.now() - m.createdTimestamp) < 15000
            );
            if (alreadyPosted) {
                return true;
            }
        }
    } catch {}
    return false;
}

async function cleanupDuplicateGoodbye(channel, client, sentMessage, member) {
    setTimeout(async () => {
        try {
            const latest = await channel.messages.fetch({ limit: 6 }).catch(() => null);
            if (latest) {
                const targetName = member.user?.username || member.displayName;
                const duplicates = latest.filter(m =>
                    m.author.id === client.user.id &&
                    m.id !== sentMessage.id &&
                    m.embeds.some(e => e.title === 'A member has left' && e.description?.includes(targetName)) &&
                    Math.abs(m.createdTimestamp - sentMessage.createdTimestamp) < 15000
                );
                for (const [, dup] of duplicates) {
                    console.log(`[Goodbye] Cleaned up duplicate goodbye message (${dup.id}) from second bot instance.`);
                    await dup.delete().catch(() => null);
                }
            }
        } catch {}
    }, 2500);
}

function extractLeftRoles(member) {
    return member.roles?.cache
        ? Array.from(member.roles.cache.values())
            .filter(r => r.name !== '@everyone')
            .map(r => ({ id: r.id, name: r.name, color: r.color }))
        : [];
}

module.exports = {
    resolveInviterForGoodbye,
    checkDuplicateGoodbye,
    cleanupDuplicateGoodbye,
    extractLeftRoles
};
