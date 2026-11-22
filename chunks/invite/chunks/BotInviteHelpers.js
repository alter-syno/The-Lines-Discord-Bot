const { inviteSessions, PermissionFlagsBits, ALLOWED_STAFF_ROLES } = require('./BotInviteConstants');

function getSession(userId) {
    const session = inviteSessions.get(userId);
    if (!session) return null;
    if (Date.now() - session.updatedAt > 10 * 60 * 1000) {
        inviteSessions.delete(userId);
        return null;
    }
    return session;
}

function createOrResetSession(userId) {
    const session = {
        userId,
        isPermanent: true,
        maxAge: 0,
        hasLimit: false,
        maxUses: 0,
        showInviterName: true,
        updatedAt: Date.now()
    };
    inviteSessions.set(userId, session);
    return session;
}

function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return 'Never (Permanent)';
    if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
    return `${Math.round(seconds / 86400)} day(s)`;
}

function hasPermission(member, guild) {
    if (!member) return false;
    if (guild && guild.ownerId === member.id) return true;
    if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
    return member.roles?.cache?.some(r => ALLOWED_STAFF_ROLES.includes(r.id));
}

module.exports = {
    getSession,
    createOrResetSession,
    formatDuration,
    hasPermission
};
