const ModerationCase = require('../models/ModerationCase');
const ModerationSession = require('../models/ModerationSession');

const activeBansCache = new Map();
const activeMutesCache = new Map();
const activeRestrictionsCache = new Map();

function buildCacheKey(guildId, userId, channelId = 'server') {
    return `${guildId}:${userId}:${channelId || 'server'}`;
}

async function initModerationCache() {
    try {
        const activeCases = await ModerationCase.find({ active: true }).lean();
        activeBansCache.clear();
        activeMutesCache.clear();
        activeRestrictionsCache.clear();

        for (const c of activeCases) {
            if (!c.isPermanent && c.expiresAt && new Date(c.expiresAt) <= new Date()) {
                continue;
            }

            if (c.action === 'ban') {
                const key = buildCacheKey(c.guildId, c.userId, c.scope === 'channel' ? c.channelId : 'server');
                activeBansCache.set(key, c);
            } else if (c.action === 'mute') {
                const key = buildCacheKey(c.guildId, c.userId, c.scope === 'channel' ? c.channelId : 'server');
                activeMutesCache.set(key, c);
            }

            if (c.restrictedRejoin) {
                const rKey = `${c.guildId}:${c.userId}`;
                activeRestrictionsCache.set(rKey, c);
            }
        }

        console.log(`[ModerationController] Loaded ${activeCases.length} active moderation cases into fast cache.`);
    } catch (err) {
        console.error('[ModerationController] Error loading moderation cache:', err.message);
    }
}

async function getNextCaseId() {
    try {
        const lastCase = await ModerationCase.findOne().sort({ caseId: -1 }).select('caseId').lean();
        return (lastCase?.caseId || 0) + 1;
    } catch {
        return Date.now();
    }
}

async function createModerationCase(data) {
    try {
        const caseId = await getNextCaseId();
        const docData = {
            ...data,
            caseId
        };

        const moderationCase = await ModerationCase.create(docData);

        if (moderationCase.active) {
            if (moderationCase.action === 'ban') {
                const key = buildCacheKey(
                    moderationCase.guildId,
                    moderationCase.userId,
                    moderationCase.scope === 'channel' ? moderationCase.channelId : 'server'
                );
                activeBansCache.set(key, moderationCase.toObject());
            } else if (moderationCase.action === 'mute') {
                const key = buildCacheKey(
                    moderationCase.guildId,
                    moderationCase.userId,
                    moderationCase.scope === 'channel' ? moderationCase.channelId : 'server'
                );
                activeMutesCache.set(key, moderationCase.toObject());
            }

            if (moderationCase.restrictedRejoin) {
                const rKey = `${moderationCase.guildId}:${moderationCase.userId}`;
                activeRestrictionsCache.set(rKey, moderationCase.toObject());
            }
        }

        return moderationCase;
    } catch (err) {
        console.error('[ModerationController] Error creating moderation case:', err);
        throw err;
    }
}

function isUserBanned(guildId, userId, channelId) {
    if (channelId) {
        const chKey = buildCacheKey(guildId, userId, channelId);
        const chBan = activeBansCache.get(chKey);
        if (chBan) return chBan;
    }

    const srvKey = buildCacheKey(guildId, userId, 'server');
    return activeBansCache.get(srvKey) || null;
}

function isUserMuted(guildId, userId, channelId) {
    if (channelId) {
        const chKey = buildCacheKey(guildId, userId, channelId);
        const chMute = activeMutesCache.get(chKey);
        if (chMute) return chMute;
    }

    const srvKey = buildCacheKey(guildId, userId, 'server');
    return activeMutesCache.get(srvKey) || null;
}

function isUserRestricted(guildId, userId) {
    const key = `${guildId}:${userId}`;
    return activeRestrictionsCache.get(key) || null;
}

async function checkUserRestricted(guildId, userId) {
    const cached = isUserRestricted(guildId, userId);
    if (cached) return cached;
    try {
        const found = await ModerationCase.findOne({
            guildId,
            userId,
            restrictedRejoin: true,
            active: true
        }).lean();
        if (found) {
            activeRestrictionsCache.set(`${guildId}:${userId}`, found);
            return found;
        }
    } catch (err) {
        console.error('[ModerationController] checkUserRestricted DB fallback error:', err.message);
    }
    return null;
}

async function deactivateActiveBans(guildId, userId, moderatorId, reason, channelId = null, moderatorData = {}) {
    const query = {
        guildId,
        userId,
        action: 'ban',
        active: true
    };
    if (channelId) {
        query.channelId = channelId;
    }

    const cases = await ModerationCase.find(query);
    if (!cases.length) return [];

    await ModerationCase.updateMany(query, {
        $set: {
            active: false,
            unactionedAt: new Date(),
            unactionedBy: moderatorId,
            unactionedByTag: moderatorData?.tag || null,
            unactionedByDisplayName: moderatorData?.displayName || null,
            unactionedByAvatar: moderatorData?.avatar || null,
            unactionedByHighestRole: moderatorData?.highestRole || null,
            unactionReason: reason
        }
    });

    if (channelId) {
        activeBansCache.delete(buildCacheKey(guildId, userId, channelId));
    } else {
        activeBansCache.delete(buildCacheKey(guildId, userId, 'server'));
        for (const [key] of activeBansCache.entries()) {
            if (key.startsWith(`${guildId}:${userId}:`)) {
                activeBansCache.delete(key);
            }
        }
    }

    return cases;
}

async function deactivateActiveMutes(guildId, userId, moderatorId, reason, channelId = null, moderatorData = {}) {
    const query = {
        guildId,
        userId,
        action: 'mute',
        active: true
    };
    if (channelId) {
        query.channelId = channelId;
    }

    const cases = await ModerationCase.find(query);
    if (!cases.length) return [];

    await ModerationCase.updateMany(query, {
        $set: {
            active: false,
            unactionedAt: new Date(),
            unactionedBy: moderatorId,
            unactionedByTag: moderatorData?.tag || null,
            unactionedByDisplayName: moderatorData?.displayName || null,
            unactionedByAvatar: moderatorData?.avatar || null,
            unactionedByHighestRole: moderatorData?.highestRole || null,
            unactionReason: reason
        }
    });

    if (channelId) {
        activeMutesCache.delete(buildCacheKey(guildId, userId, channelId));
    } else {
        activeMutesCache.delete(buildCacheKey(guildId, userId, 'server'));
        for (const [key] of activeMutesCache.entries()) {
            if (key.startsWith(`${guildId}:${userId}:`)) {
                activeMutesCache.delete(key);
            }
        }
    }

    return cases;
}

async function deactivateActiveRestrictions(guildId, userId, moderatorId, reason, moderatorData = {}) {
    const query = {
        guildId,
        userId,
        restrictedRejoin: true,
        active: true
    };

    const cases = await ModerationCase.find(query);
    if (!cases.length) return [];

    await ModerationCase.updateMany(query, {
        $set: {
            active: false,
            restrictedRejoin: false,
            unactionedAt: new Date(),
            unactionedBy: moderatorId,
            unactionedByTag: moderatorData?.tag || null,
            unactionedByDisplayName: moderatorData?.displayName || null,
            unactionedByAvatar: moderatorData?.avatar || null,
            unactionedByHighestRole: moderatorData?.highestRole || null,
            unactionReason: reason
        }
    });

    activeRestrictionsCache.delete(`${guildId}:${userId}`);
    return cases;
}

async function getExpiredCases() {
    return ModerationCase.find({
        active: true,
        isPermanent: false,
        expiresAt: { $lte: new Date() }
    });
}

async function getActiveRestrictedUsers(guildId) {
    try {
        return await ModerationCase.find({
            guildId,
            restrictedRejoin: true,
            active: true
        }).sort({ createdAt: -1 }).lean();
    } catch (err) {
        console.error('[ModerationController] Error fetching active restricted users:', err);
        return [];
    }
}

async function upsertModerationSession(data) {
    try {
        await ModerationSession.findOneAndUpdate(
            { sessionId: data.sessionId },
            { $set: data },
            { upsert: true, returnDocument: 'after' }
        );
        return true;
    } catch (err) {
        console.error('[ModerationController] Failed to persist wizard session:', err.message);
        return false;
    }
}

async function getModerationSession(sessionId) {
    try {
        return await ModerationSession.findOne({
            sessionId,
            expiresAt: { $gt: new Date() }
        }).lean();
    } catch (err) {
        console.error('[ModerationController] Failed to load wizard session:', err.message);
        return null;
    }
}

async function deleteModerationSession(sessionId) {
    try {
        await ModerationSession.deleteOne({ sessionId });
    } catch (err) {
        console.error('[ModerationController] Failed to delete wizard session:', err.message);
    }
}

module.exports = {
    initModerationCache,
    createModerationCase,
    isUserBanned,
    isUserMuted,
    isUserRestricted,
    checkUserRestricted,
    getActiveRestrictedUsers,
    deactivateActiveBans,
    deactivateActiveMutes,
    deactivateActiveRestrictions,
    getExpiredCases,
    upsertModerationSession,
    getModerationSession,
    deleteModerationSession,
    activeBansCache,
    activeMutesCache,
    activeRestrictionsCache
};
