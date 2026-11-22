const WelcomeRecord = require('../models/WelcomeRecord');
const GoodbyeRecord = require('../models/GoodbyeRecord');
const BanRecord = require('../models/BanRecord');
const EventLock = require('../models/EventLock');
const { buildDiscordInviteUrl } = require('../../api/api');

const localEventLocks = new Map();

async function acquireEventLock(action, guildId, userId, ttlSeconds = 20) {
    if (!action || !guildId || !userId) return true;

    const lockKey = `${action}:${guildId}:${userId}`;
    const now = Date.now();

    const localExpires = localEventLocks.get(lockKey);
    if (localExpires && now < localExpires) {
        console.warn(`[Lock] Duplicate ${action} event blocked locally for user ${userId}`);
        return false;
    }
    localEventLocks.set(lockKey, now + (ttlSeconds * 1000));

    if (localEventLocks.size > 200) {
        for (const [k, exp] of localEventLocks.entries()) {
            if (now >= exp) localEventLocks.delete(k);
        }
    }

    try {
        const expiresAt = new Date(now + (ttlSeconds * 1000));
        await EventLock.create({
            lockKey,
            action,
            guildId,
            userId,
            expiresAt
        });
        return true;
    } catch (err) {
        if (err.code === 11000) {
            console.warn(`[Lock] Duplicate ${action} event blocked by MongoDB lock for user ${userId}`);
            return false;
        }
        console.warn(`[Lock] MongoDB lock check failed (${err.message}), falling back to local lock.`);
        return true;
    }
}

async function saveWelcomeRecord(data) {
    try {
        const record = new WelcomeRecord({
            userId: data.userId,
            username: data.username,
            discriminator: data.discriminator || '0',
            tag: data.tag || data.username,
            globalName: data.globalName || null,
            displayName: data.displayName || data.username,
            avatarUrl: data.avatarUrl || null,
            isBot: !!data.isBot,
            accountCreatedAt: data.accountCreatedAt || null,
            joinedAt: data.joinedAt || new Date(),
            guildId: data.guildId,
            guildName: data.guildName || '',
            guildIconUrl: data.guildIconUrl || null,
            memberCount: data.memberCount || 0,
            inviter: data.inviter || null,
            inviterId: data.inviterId || null,
            inviteCode: data.inviteCode || null,
            inviteLink: data.inviteLink || (data.inviteCode ? buildDiscordInviteUrl(data.inviteCode) : null),
            showInviterName: data.showInviterName !== false,
            channelId: data.channelId || null,
            messageId: data.messageId || null,
            rawDetails: data.rawDetails || {}
        });

        const saved = await record.save();
        console.log(`[Database] Welcome record saved for ${saved.tag} (${saved.userId})`);
        return saved;
    } catch (error) {
        console.error('[Database] Failed to save welcome record to MongoDB:', error.message);
        return null;
    }
}

async function saveGoodbyeRecord(data) {
    try {
        const record = new GoodbyeRecord({
            userId: data.userId,
            username: data.username,
            discriminator: data.discriminator || '0',
            tag: data.tag || data.username,
            globalName: data.globalName || null,
            displayName: data.displayName || data.username,
            avatarUrl: data.avatarUrl || null,
            isBot: !!data.isBot,
            accountCreatedAt: data.accountCreatedAt || null,
            joinedAt: data.joinedAt || null,
            leftAt: data.leftAt || new Date(),
            roles: data.roles || [],
            guildId: data.guildId,
            guildName: data.guildName || '',
            guildIconUrl: data.guildIconUrl || null,
            memberCount: data.memberCount || 0,
            inviter: data.inviter || null,
            inviterId: data.inviterId || null,
            inviteCode: data.inviteCode || null,
            inviteLink: data.inviteLink || (data.inviteCode ? buildDiscordInviteUrl(data.inviteCode) : null),
            showInviterName: data.showInviterName !== false,
            channelId: data.channelId || null,
            messageId: data.messageId || null,
            rawDetails: data.rawDetails || {}
        });

        const saved = await record.save();
        console.log(`[Database] Goodbye record saved for ${saved.tag} (${saved.userId})`);
        return saved;
    } catch (error) {
        console.error('[Database] Failed to save goodbye record to MongoDB:', error.message);
        return null;
    }
}

async function saveBanRecord(data) {
    try {
        const record = new BanRecord({
            userId: data.userId,
            username: data.username,
            discriminator: data.discriminator || '0',
            tag: data.tag || data.username,
            globalName: data.globalName || null,
            avatarUrl: data.avatarUrl || null,
            isBot: !!data.isBot,
            accountCreatedAt: data.accountCreatedAt || null,
            bannedAt: data.bannedAt || new Date(),
            reason: data.reason || 'No reason provided',
            guildId: data.guildId,
            guildName: data.guildName || '',
            guildIconUrl: data.guildIconUrl || null,
            memberCount: data.memberCount || 0,
            inviter: data.inviter || null,
            inviterId: data.inviterId || null,
            inviteCode: data.inviteCode || null,
            inviteLink: data.inviteLink || (data.inviteCode ? buildDiscordInviteUrl(data.inviteCode) : null),
            showInviterName: data.showInviterName !== false,
            channelId: data.channelId || null,
            messageId: data.messageId || null,
            rawDetails: data.rawDetails || {}
        });

        const saved = await record.save();
        console.log(`[Database] Ban record saved for ${saved.tag} (${saved.userId})`);
        return saved;
    } catch (error) {
        console.error('[Database] Failed to save ban record to MongoDB:', error.message);
        return null;
    }
}

async function getOriginalInviter(userId) {
    if (!userId) return null;
    try {
        const welcomeDoc = await WelcomeRecord.findOne({
            userId,
            inviter: { $ne: null, $exists: true }
        }).sort({ createdAt: -1 }).lean();

        return welcomeDoc ? welcomeDoc.inviter : null;
    } catch (error) {
        console.error('[Database] Failed to lookup original inviter from MongoDB:', error.message);
        return null;
    }
}

async function getOriginalInviterData(userId) {
    if (!userId) return null;
    try {
        const welcomeDoc = await WelcomeRecord.findOne({
            userId,
            inviter: { $ne: null, $exists: true }
        }).sort({ createdAt: -1 }).lean();

        if (welcomeDoc) {
            return {
                username: welcomeDoc.inviter,
                userId: welcomeDoc.inviterId || null,
                inviteCode: welcomeDoc.inviteCode || null,
                inviteLink: welcomeDoc.inviteLink || (welcomeDoc.inviteCode ? buildDiscordInviteUrl(welcomeDoc.inviteCode) : null),
                showInviterName: welcomeDoc.showInviterName !== false
            };
        }
        return null;
    } catch (error) {
        console.error('[Database] Failed to lookup original inviter data from MongoDB:', error.message);
        return null;
    }
}

async function repairMissingInviterIds(usernameToIdMap = {}) {
    try {
        const entries = usernameToIdMap instanceof Map ? Array.from(usernameToIdMap.entries()) : Object.entries(usernameToIdMap);
        for (const [uname, uid] of entries) {
            if (!uname || !uid) continue;
            const regex = new RegExp(`^${uname}$`, 'i');
            await WelcomeRecord.updateMany({ inviter: regex, inviterId: null }, { $set: { inviterId: uid } });
            await GoodbyeRecord.updateMany({ inviter: regex, inviterId: null }, { $set: { inviterId: uid } });
            await BanRecord.updateMany({ inviter: regex, inviterId: null }, { $set: { inviterId: uid } });
        }
    } catch (error) {
        console.error('[Database] Error repairing missing inviter IDs:', error.message);
    }
}

async function getWelcomeRecords(filter = {}, limit = 50) {
    try {
        return await WelcomeRecord.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    } catch (error) {
        console.error('[Database] Error fetching welcome records:', error.message);
        return [];
    }
}

async function getGoodbyeRecords(filter = {}, limit = 50) {
    try {
        return await GoodbyeRecord.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    } catch (error) {
        console.error('[Database] Error fetching goodbye records:', error.message);
        return [];
    }
}

async function getBanRecords(filter = {}, limit = 50) {
    try {
        return await BanRecord.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    } catch (error) {
        console.error('[Database] Error fetching ban records:', error.message);
        return [];
    }
}

async function getMemberHistory(userId) {
    try {
        const [welcomes, goodbyes, bans] = await Promise.all([
            WelcomeRecord.find({ userId }).sort({ createdAt: -1 }).lean(),
            GoodbyeRecord.find({ userId }).sort({ createdAt: -1 }).lean(),
            BanRecord.find({ userId }).sort({ createdAt: -1 }).lean()
        ]);
        return { welcomes, goodbyes, bans };
    } catch (error) {
        console.error('[Database] Error fetching member history:', error.message);
        return { welcomes: [], goodbyes: [], bans: [] };
    }
}

module.exports = {
    WelcomeRecord,
    GoodbyeRecord,
    BanRecord,
    EventLock,
    acquireEventLock,
    saveWelcomeRecord,
    saveGoodbyeRecord,
    saveBanRecord,
    getOriginalInviter,
    getOriginalInviterData,
    repairMissingInviterIds,
    getWelcomeRecords,
    getGoodbyeRecords,
    getBanRecords,
    getMemberHistory
};
