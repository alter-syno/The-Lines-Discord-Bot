const { inviteOwners, memberInviters } = require('./InviteConstants');
const { buildDiscordInviteUrl } = require('../../api/api');

function getInviter(userId) {
    const data = memberInviters.get(userId);
    if (!data) return null;
    return typeof data === 'string' ? data : (data.username || null);
}

function getInviterId(userId) {
    const data = memberInviters.get(userId);
    if (data && typeof data === 'object' && data.userId) {
        return data.userId;
    }
    const username = typeof data === 'string' ? data : data?.username;
    if (username) {
        return findInviterIdByUsername(username);
    }
    return null;
}

function getInviterData(userId) {
    const data = memberInviters.get(userId);
    if (!data) return null;
    if (typeof data === 'string') {
        const foundId = findInviterIdByUsername(data);
        return { username: data, userId: foundId, code: null, link: null, showInviterName: true };
    }
    return {
        ...data,
        link: data.link || (data.code ? buildDiscordInviteUrl(data.code) : null)
    };
}

function getInviteCode(userId) {
    const data = memberInviters.get(userId);
    return (typeof data === 'object' && data?.code) ? data.code : null;
}

function getInviteLink(userId) {
    const data = memberInviters.get(userId);
    if (data?.link) return data.link;
    if (data?.code) return buildDiscordInviteUrl(data.code);
    return null;
}

function registerInviteInCache(code, uses = 0) {
    if (!code) return;
    inviteCache.set(code, { uses });
}

function findInviterIdByUsername(username) {
    if (!username) return null;
    for (const [, owner] of inviteOwners) {
        if (owner.username?.toLowerCase() === username.toLowerCase()) {
            return owner.userId;
        }
    }
    return null;
}

module.exports = {
    getInviter,
    getInviterId,
    getInviterData,
    getInviteCode,
    getInviteLink,
    registerInviteInCache,
    findInviterIdByUsername
};
