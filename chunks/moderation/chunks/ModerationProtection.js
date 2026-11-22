const { PermissionFlagsBits, PROTECTED_ROLE_IDS } = require('./ModerationConstants');

async function checkModerationProtection(guild, targetUser) {
    if (!targetUser) return { protected: false };

    if (targetUser.bot) {
        return {
            protected: true,
            reason: `🤖 **${targetUser.tag || targetUser.username}** is a bot. Bots cannot be banned, muted, kicked, or restricted.`
        };
    }

    if (guild.ownerId === targetUser.id) {
        return {
            protected: true,
            reason: `👑 **${targetUser.tag || targetUser.username}** is the Server Owner and cannot be moderated.`
        };
    }

    const member = await guild.members.fetch(targetUser.id).catch(() => null);
    if (member) {
        if (member.permissions?.has(PermissionFlagsBits.Administrator)) {
            return {
                protected: true,
                reason: `🛡️ **${targetUser.tag || targetUser.username}** has Administrator permissions and cannot be moderated.`
            };
        }

        for (const roleId of PROTECTED_ROLE_IDS) {
            if (member.roles?.cache?.has(roleId)) {
                return {
                    protected: true,
                    reason: `🛡️ **${targetUser.tag || targetUser.username}** holds a protected staff/admin role (<@&${roleId}>) and cannot be banned, muted, kicked, or restricted.`
                };
            }
        }
    }

    return { protected: false };
}

module.exports = {
    checkModerationProtection
};
