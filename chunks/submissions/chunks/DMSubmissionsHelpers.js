const { DMConvinceRecord, convincedUserIds, isCacheLoaded } = require('./DMSubmissionsConstants');
const { buildDiscordInviteUrl, DEFAULT_SERVER_INVITE } = require('../../api/api');

async function loadConvincedUsersCache() {
    if (isCacheLoaded) return;
    try {
        const records = await DMConvinceRecord.find({}, { userId: 1 }).lean();
        records.forEach(r => convincedUserIds.add(r.userId));
        isCacheLoaded = true;
        console.log(`[DM Convince] Loaded ${convincedUserIds.size} users who already received the server invite convince message.`);
    } catch (err) {
        console.warn('[DM Convince] Failed to load convinced users from DB:', err.message);
    }
}

async function checkUserInServer(client, userId) {
    if (!client || !userId) return { inServer: false, guild: null, member: null };

    for (const [, guild] of client.guilds.cache) {
        try {
            const member = guild.members.cache.get(userId) || await guild.members.fetch(userId).catch(() => null);
            if (member) {
                return { inServer: true, guild, member };
            }
        } catch {
        }
    }

    const primaryGuild = client.guilds.cache.first() || null;
    return { inServer: false, guild: primaryGuild, member: null };
}

async function getServerInviteLink(guild) {
    if (!guild) return process.env.SERVER_INVITE_URL || DEFAULT_SERVER_INVITE;

    if (guild.vanityURLCode) {
        return buildDiscordInviteUrl(guild.vanityURLCode);
    }

    try {
        const guildInvites = await guild.invites.fetch().catch(() => null);
        if (guildInvites && guildInvites.size > 0) {
            const permanent = guildInvites.find(inv => inv.maxAge === 0);
            if (permanent) return buildDiscordInviteUrl(permanent.code);
            const first = guildInvites.first();
            if (first) return buildDiscordInviteUrl(first.code);
        }
    } catch {
    }

    try {
        const channel = guild.systemChannel || guild.rulesChannel || guild.channels.cache.find(c => c.isTextBased() && c.permissionsFor(guild.members.me)?.has('CreateInstantInvite'));
        if (channel) {
            const invite = await channel.createInvite({
                maxAge: 0,
                maxUses: 0,
                reason: 'Community invite for external DM submitters'
            }).catch(() => null);
            if (invite) return buildDiscordInviteUrl(invite.code);
        }
    } catch {
    }

    return process.env.SERVER_INVITE_URL || DEFAULT_SERVER_INVITE;
}

module.exports = {
    loadConvincedUsersCache,
    checkUserInServer,
    getServerInviteLink
};
