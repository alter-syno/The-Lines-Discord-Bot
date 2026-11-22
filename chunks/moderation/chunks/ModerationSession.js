const {
    modSessions,
    SESSION_TTL_MS,
    upsertModerationSession,
    deleteModerationSession,
    getModerationSession
} = require('./ModerationConstants');

function extractSessionId(customId) {
    if (!customId) return null;
    if (customId.startsWith('open_mod_ephemeral_')) return customId.slice('open_mod_ephemeral_'.length);
    if (customId.startsWith('modal_reason_')) return customId.slice('modal_reason_'.length);
    const match = customId.match(/(\d{15,22}_\d{10,16})$/);
    if (match) return match[1];
    const parts = customId.split('_');
    if (parts.length >= 2) return parts.slice(-2).join('_');
    return null;
}

function serializeSession(session) {
    let targetUserAvatar = session.targetUserAvatar || null;
    try {
        if (typeof session.targetUser?.displayAvatarURL === 'function') {
            targetUserAvatar = session.targetUser.displayAvatarURL({ dynamic: true, size: 256 });
        }
    } catch { }

    return {
        sessionId: session.sessionId,
        moderatorId: session.moderatorId,
        targetUserId: session.targetUserId || session.targetUser?.id,
        targetUserTag: session.targetUser?.tag || session.targetUserTag || '',
        targetUserAvatar,
        channelId: session.channelId,
        guildId: session.guildId,
        action: session.action,
        step: session.step,
        scope: session.scope,
        isPermanent: session.isPermanent,
        durationMs: session.durationMs,
        durationFormatted: session.durationFormatted,
        actionExpiresAt: session.expiresAt || null,
        reason: session.reason || '',
        restrictedRejoin: !!session.restrictedRejoin,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS)
    };
}

async function persistSession(session) {
    if (!session?.sessionId) return;
    modSessions.set(session.sessionId, session);
    await upsertModerationSession(serializeSession(session));
}

async function forgetSession(sessionId) {
    if (!sessionId) return;
    modSessions.delete(sessionId);
    await deleteModerationSession(sessionId);
}

async function hydrateSession(client, data) {
    if (!data) return null;

    const cached = modSessions.get(data.sessionId);
    if (cached?.targetUser && cached?.guild) {
        cached.step = data.step ?? cached.step;
        cached.scope = data.scope ?? cached.scope;
        cached.reason = data.reason ?? cached.reason;
        cached.isPermanent = data.isPermanent ?? cached.isPermanent;
        cached.durationMs = data.durationMs ?? cached.durationMs;
        cached.durationFormatted = data.durationFormatted ?? cached.durationFormatted;
        cached.expiresAt = data.actionExpiresAt ? new Date(data.actionExpiresAt) : cached.expiresAt;
        cached.restrictedRejoin = data.restrictedRejoin ?? cached.restrictedRejoin;
        return cached;
    }

    const guild = client.guilds.cache.get(data.guildId)
        || await client.guilds.fetch(data.guildId).catch(() => null);
    const targetUser = await client.users.fetch(data.targetUserId).catch(() => {
        const fallbackAvatar = data.targetUserAvatar;
        return {
            id: data.targetUserId,
            tag: data.targetUserTag || data.targetUserId,
            username: data.targetUserTag || data.targetUserId,
            displayAvatarURL: () => fallbackAvatar
        };
    });
    const channel = guild?.channels?.cache?.get(data.channelId)
        || await guild?.channels?.fetch(data.channelId).catch(() => null);

    const session = {
        sessionId: data.sessionId,
        moderatorId: data.moderatorId,
        moderator: { id: data.moderatorId },
        targetUser,
        targetUserId: data.targetUserId,
        targetUserTag: data.targetUserTag,
        targetUserAvatar: data.targetUserAvatar,
        channelId: data.channelId,
        channel,
        guildId: data.guildId,
        guild,
        action: data.action,
        step: data.step,
        scope: data.scope || 'server',
        isPermanent: data.isPermanent !== false,
        durationMs: data.durationMs ?? null,
        durationFormatted: data.durationFormatted || 'Permanent',
        expiresAt: data.actionExpiresAt ? new Date(data.actionExpiresAt) : null,
        reason: data.reason || '',
        restrictedRejoin: !!data.restrictedRejoin
    };

    modSessions.set(session.sessionId, session);
    return session;
}

async function loadSession(client, sessionId) {
    if (!sessionId) return null;
    const cached = modSessions.get(sessionId);
    if (cached?.targetUser && cached?.guild) return cached;

    const stored = await getModerationSession(sessionId);
    if (!stored) return cached || null;
    return hydrateSession(client, stored);
}

module.exports = {
    extractSessionId,
    persistSession,
    forgetSession,
    hydrateSession,
    loadSession
};
