const VerificationRecord = require('../models/VerificationRecord');

const verificationCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCacheKey(guildId, userId) {
    return `${guildId}:${userId}`;
}

async function isUserVerified(guildId, userId) {
    if (!guildId || !userId) return false;

    const key = getCacheKey(guildId, userId);
    const cached = verificationCache.get(key);
    const now = Date.now();

    if (cached && (now - cached.cachedAt) < CACHE_TTL_MS) {
        return cached.isVerified;
    }

    try {
        const record = await VerificationRecord.findOne({ guildId, userId })
            .select('isVerified')
            .lean()
            .exec();

        const isVerified = record ? Boolean(record.isVerified) : false;
        verificationCache.set(key, { isVerified, cachedAt: now });
        return isVerified;
    } catch (err) {
        console.error('[VerificationController] Error checking verification:', err.message);
        return cached ? cached.isVerified : false;
    }
}

async function setVerificationStatus(guildId, userId, isVerified, userData = {}) {
    if (!guildId || !userId) return null;

    const key = getCacheKey(guildId, userId);
    const now = new Date();

    verificationCache.set(key, { isVerified, cachedAt: Date.now() });

    try {
        const updateFields = {
            isVerified,
            ...(userData.username ? { username: userData.username } : {}),
            ...(userData.discriminator ? { discriminator: userData.discriminator } : {}),
            ...(userData.tag ? { tag: userData.tag } : {})
        };

        if (isVerified) {
            updateFields.verifiedAt = now;
        } else {
            updateFields.unverifiedAt = now;
        }

        const record = await VerificationRecord.findOneAndUpdate(
            { guildId, userId },
            { $set: updateFields },
            { upsert: true, new: true, lean: true }
        ).exec();

        return record;
    } catch (err) {
        console.error('[VerificationController] Error updating verification status:', err.message);
        return null;
    }
}

async function unverifyUser(guildId, userId) {
    return setVerificationStatus(guildId, userId, false);
}

function invalidateVerificationCache(guildId, userId) {
    verificationCache.delete(getCacheKey(guildId, userId));
}

module.exports = {
    isUserVerified,
    setVerificationStatus,
    unverifyUser,
    invalidateVerificationCache
};
