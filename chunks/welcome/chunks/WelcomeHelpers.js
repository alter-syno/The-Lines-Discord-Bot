const { getInviter, getInviterId, getInviterData, findInviterIdByUsername } = require('./WelcomeConstants');

async function resolveInviter(member, client) {
    await new Promise(resolve => setTimeout(resolve, 500));
    const inviterData = getInviterData(member.id);
    const realInviter = inviterData?.username || getInviter(member.id);
    let inviterId = inviterData?.userId || getInviterId(member.id);
    const inviteCode = inviterData?.code || null;
    const inviteLink = inviterData?.link || (inviteCode ? `https://discord.gg/${inviteCode}` : null);
    const showInviterName = inviterData ? inviterData.showInviterName !== false : true;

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

async function checkDuplicateWelcome(channel, client, member) {
    try {
        const recent = await channel.messages.fetch({ limit: 6 }).catch(() => null);
        if (recent) {
            const alreadyPosted = recent.find(m =>
                m.author.id === client.user.id &&
                m.embeds.some(e => e.title === `Welcome aboard, ${member.user.username}` || e.description?.includes(`<@${member.id}>`)) &&
                (Date.now() - m.createdTimestamp) < 15000
            );
            if (alreadyPosted) {
                return true;
            }
        }
    } catch {}
    return false;
}

async function cleanupDuplicateWelcome(channel, client, sentMessage, member) {
    setTimeout(async () => {
        try {
            const latest = await channel.messages.fetch({ limit: 6 }).catch(() => null);
            if (latest) {
                const duplicates = latest.filter(m =>
                    m.author.id === client.user.id &&
                    m.id !== sentMessage.id &&
                    m.embeds.some(e => e.title === `Welcome aboard, ${member.user.username}` || e.description?.includes(`<@${member.id}>`)) &&
                    Math.abs(m.createdTimestamp - sentMessage.createdTimestamp) < 15000
                );
                for (const [, dup] of duplicates) {
                    console.log(`[Welcome] Cleaned up duplicate message (${dup.id}) from second bot instance.`);
                    await dup.delete().catch(() => null);
                }
            }
        } catch {}
    }, 2500);
}

function extractMemberRoles(member) {
    return member.roles?.cache
        ? Array.from(member.roles.cache.values()).map(r => ({ id: r.id, name: r.name, color: r.color }))
        : [];
}

module.exports = {
    resolveInviter,
    checkDuplicateWelcome,
    cleanupDuplicateWelcome,
    extractMemberRoles
};
