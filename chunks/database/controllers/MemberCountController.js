const ServerMemberCount = require('../models/ServerMemberCount');

const MAX_HISTORY = 500;

async function updateServerMemberCount({
    guildId,
    guildName = '',
    guildIconUrl = null,
    memberCount,
    event,
    userId = null,
    username = null
}) {
    if (!guildId || memberCount == null) {
        console.warn('[MemberCount] Missing guildId or memberCount — skipping.');
        return null;
    }

    const now = new Date();

    const incFields = {};
    if (event === 'join')  incFields.totalJoins  = 1;
    if (event === 'leave') incFields.totalLeaves = 1;
    if (event === 'ban')   incFields.totalBans   = 1;

    try {
        const updated = await ServerMemberCount.findOneAndUpdate(
            { guildId },
            {
                $set: {
                    guildName,
                    guildIconUrl,
                    currentCount: memberCount,
                    lastEvent: event,
                    lastEventUserId: userId,
                    lastEventUsername: username,
                    lastUpdatedAt: now
                },
                $inc: incFields,
                $max: { peakCount: memberCount },
                $min: { lowestCount: memberCount },
                $push: {
                    history: {
                        $each: [{
                            count: memberCount,
                            event,
                            userId,
                            username,
                            timestamp: now
                        }],
                        $slice: -MAX_HISTORY
                    }
                },
                $setOnInsert: {
                    peakCountAt: now,
                    lowestCountAt: now
                }
            },
            {
                upsert: true,
                new: true,
                lean: true,
                runValidators: false
            }
        );

        if (updated) {
            const datePatch = {};
            if (updated.peakCount === memberCount)   datePatch.peakCountAt   = now;
            if (updated.lowestCount === memberCount)  datePatch.lowestCountAt = now;
            if (Object.keys(datePatch).length) {
                await ServerMemberCount.updateOne({ guildId }, { $set: datePatch });
            }
        }

        console.log(
            `[MemberCount] ${event.toUpperCase()} → Guild "${guildName}" (${guildId}) ` +
            `now at ${memberCount} members` +
            (username ? ` | triggered by ${username}` : '')
        );

        return updated;
    } catch (error) {
        console.error('[MemberCount] Failed to update server member count:', error.message);
        return null;
    }
}

async function getServerMemberCount(guildId) {
    if (!guildId) return null;
    try {
        return await ServerMemberCount.findOne({ guildId }).lean();
    } catch (error) {
        console.error('[MemberCount] Failed to fetch server member count:', error.message);
        return null;
    }
}

async function getServerMemberCountHistory(guildId, limit = 50) {
    if (!guildId) return [];
    try {
        const doc = await ServerMemberCount.findOne(
            { guildId },
            { history: { $slice: -limit } }
        ).lean();
        if (!doc || !doc.history) return [];
        return doc.history.reverse();
    } catch (error) {
        console.error('[MemberCount] Failed to fetch member count history:', error.message);
        return [];
    }
}

async function getServerMemberCountStats(guildId, from, to) {
    if (!guildId) return null;
    try {
        const doc = await ServerMemberCount.findOne({ guildId }).lean();
        if (!doc) return null;

        const rangeEntries = (doc.history || []).filter(h => {
            const t = new Date(h.timestamp).getTime();
            return t >= from.getTime() && t <= to.getTime();
        });

        const counts = rangeEntries.map(h => h.count);
        const joins  = rangeEntries.filter(h => h.event === 'join').length;
        const leaves = rangeEntries.filter(h => h.event === 'leave').length;
        const bans   = rangeEntries.filter(h => h.event === 'ban').length;

        return {
            guildId: doc.guildId,
            guildName: doc.guildName,
            currentCount: doc.currentCount,
            peakCount: doc.peakCount,
            lowestCount: doc.lowestCount,
            range: { from, to },
            eventsInRange: rangeEntries.length,
            joinsInRange: joins,
            leavesInRange: leaves,
            bansInRange: bans,
            netChange: joins - leaves - bans,
            highInRange: counts.length ? Math.max(...counts) : null,
            lowInRange: counts.length ? Math.min(...counts) : null
        };
    } catch (error) {
        console.error('[MemberCount] Failed to compute stats:', error.message);
        return null;
    }
}

async function syncServerMemberCount(guild) {
    if (!guild) return null;
    return updateServerMemberCount({
        guildId: guild.id,
        guildName: guild.name,
        guildIconUrl: guild.iconURL?.({ dynamic: true, size: 128 }) || null,
        memberCount: guild.memberCount,
        event: 'sync',
        userId: null,
        username: null
    });
}

module.exports = {
    ServerMemberCount,
    updateServerMemberCount,
    getServerMemberCount,
    getServerMemberCountHistory,
    getServerMemberCountStats,
    syncServerMemberCount
};
