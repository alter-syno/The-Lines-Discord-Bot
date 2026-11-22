const { MODERATOR_ROLE_IDS, PermissionFlagsBits, PRESET_REASONS } = require('./ModerationConstants');

function isAuthorizedAdmin(member) {
    if (!member) return false;
    if (member.guild.ownerId === member.id) return true;
    if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
    for (const roleId of MODERATOR_ROLE_IDS) {
        if (member.roles?.cache?.has(roleId)) return true;
    }
    return false;
}

function formatDurationMs(ms) {
    if (!ms || ms <= 0) return 'Permanent';

    const seconds = Math.floor(ms / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);

    return parts.length > 0 ? parts.join(' ') : `${seconds}s`;
}

function getCalendarDateOptions() {
    const options = [
        { label: '⏱️ 30 Minutes from now', value: 'dur_30m', description: 'Expires in 30 minutes' },
        { label: '⏱️ 1 Hour from now', value: 'dur_1h', description: 'Expires in 1 hour' },
        { label: '⏱️ 2 Hours from now', value: 'dur_2h', description: 'Expires in 2 hours' },
        { label: '⏱️ 6 Hours from now', value: 'dur_6h', description: 'Expires in 6 hours' },
        { label: '⏱️ 12 Hours from now', value: 'dur_12h', description: 'Expires in 12 hours' },
        { label: '📅 Tomorrow (24 Hours)', value: 'dur_1d', description: 'Expires in 24 hours' },
        { label: '📅 3 Days from now', value: 'dur_3d', description: 'Expires in 3 days' },
        { label: '📅 1 Week (7 Days)', value: 'dur_7d', description: 'Expires in 7 days' },
        { label: '📅 2 Weeks (14 Days)', value: 'dur_14d', description: 'Expires in 14 days' },
        { label: '📅 1 Month (30 Days)', value: 'dur_30d', description: 'Expires in 30 days' }
    ];

    const now = new Date();
    for (let i = 1; i <= 14; i++) {
        const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
        const monthName = d.toLocaleDateString('en-US', { month: 'short' });
        const dayNum = d.getDate();
        const year = d.getFullYear();
        const dateStr = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

        options.push({
            label: `📅 ${dayName}, ${monthName} ${dayNum}, ${year}`,
            value: `date_${dateStr}`,
            description: `Expires on ${dayName}, ${monthName} ${dayNum} at midnight`
        });
    }

    return options.slice(0, 25);
}

async function extractModeratorDetails(guild, moderator) {
    if (!moderator) {
        return {
            moderatorId: 'system',
            moderatorTag: 'System Automated Guard',
            moderatorUsername: 'system',
            moderatorDisplayName: 'System Automated Guard',
            moderatorAvatar: null,
            moderatorHighestRole: null,
            moderatorRoles: []
        };
    }

    const modMember = guild ? await guild.members.fetch(moderator.id).catch(() => null) : null;
    const displayName = modMember?.displayName || moderator.globalName || moderator.username;
    const highestRole = modMember?.roles?.highest && modMember.roles.highest.id !== guild?.id
        ? {
            id: modMember.roles.highest.id,
            name: modMember.roles.highest.name,
            color: modMember.roles.highest.hexColor
        }
        : null;

    const roles = modMember ? modMember.roles.cache
        .filter(r => r.id !== guild?.id)
        .map(r => ({ id: r.id, name: r.name, hexColor: r.hexColor })) : [];

    return {
        moderatorId: moderator.id,
        moderatorTag: moderator.tag || moderator.username,
        moderatorUsername: moderator.username || moderator.tag || 'Unknown',
        moderatorDisplayName: displayName,
        moderatorAvatar: typeof moderator.displayAvatarURL === 'function' ? moderator.displayAvatarURL({ dynamic: true, size: 256 }) : null,
        moderatorHighestRole: highestRole,
        moderatorRoles: roles
    };
}

async function resolveUser(client, guild, userInput) {
    if (!userInput) return null;
    if (typeof userInput === 'object' && userInput.id) return userInput;

    const cleaned = String(userInput).replace(/[<@!>]/g, '').trim();
    if (!cleaned) return null;

    try {
        const fetched = await client.users.fetch(cleaned).catch(() => null);
        if (fetched) return fetched;
    } catch { }

    const member = guild.members.cache.find(m =>
        m.id === cleaned ||
        m.user.username.toLowerCase() === cleaned.toLowerCase() ||
        m.user.tag.toLowerCase() === cleaned.toLowerCase()
    );
    return member?.user || null;
}

module.exports = {
    isAuthorizedAdmin,
    formatDurationMs,
    getCalendarDateOptions,
    extractModeratorDetails,
    resolveUser
};
