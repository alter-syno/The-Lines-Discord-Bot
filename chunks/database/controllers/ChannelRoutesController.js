const UserChannelPreference = require('../models/UserChannelPreference');
const ChannelRoutesConfig = require('../models/ChannelRoutesConfig');

/**
 * Bulk upserts channel/category visibility preferences for a user using indexed queries.
 * @param {string} userId
 * @param {string} guildId
 * @param {Array<{channelId: string, channelName?: string, type?: string, preference: string, isExclusive?: boolean}>} items
 * @returns {Promise<boolean>}
 */
async function setUserPreferences(userId, guildId, items) {
    if (!userId || !guildId || !Array.isArray(items) || items.length === 0) return false;
    try {
        const bulkOps = items.map(item => ({
            updateOne: {
                filter: { userId, guildId, channelId: item.channelId },
                update: {
                    $set: {
                        channelName: item.channelName || '',
                        type: item.type || 'channel',
                        preference: item.preference,
                        isExclusive: Boolean(item.isExclusive),
                        updatedAt: new Date()
                    }
                },
                upsert: true
            }
        }));

        await UserChannelPreference.bulkWrite(bulkOps, { ordered: false });
        return true;
    } catch (error) {
        console.error(`[Database:Routes] Failed to bulk update preferences for user ${userId}:`, error.message);
        return false;
    }
}

/**
 * Fast-fetches all visibility preferences for a user in a guild using indexed query.
 * @param {string} userId
 * @param {string} guildId
 * @returns {Promise<Array<Object>>}
 */
async function getUserPreferences(userId, guildId) {
    if (!userId || !guildId) return [];
    try {
        return await UserChannelPreference.find({ userId, guildId }).lean();
    } catch (error) {
        console.error(`[Database:Routes] Failed to fetch preferences for user ${userId}:`, error.message);
        return [];
    }
}

/**
 * Removes preferences for specific channels or categories when reset by a user.
 * @param {string} userId
 * @param {string} guildId
 * @param {Array<string>} channelIds
 * @returns {Promise<boolean>}
 */
async function removeUserPreferences(userId, guildId, channelIds) {
    if (!userId || !guildId || !Array.isArray(channelIds) || channelIds.length === 0) return false;
    try {
        await UserChannelPreference.deleteMany({
            userId,
            guildId,
            channelId: { $in: channelIds }
        });
        return true;
    } catch (error) {
        console.error(`[Database:Routes] Failed to remove preferences for user ${userId}:`, error.message);
        return false;
    }
}

/**
 * Resets all visibility preferences for a user in a guild (e.g. Unhide All / Reset All).
 * @param {string} userId
 * @param {string} guildId
 * @returns {Promise<boolean>}
 */
async function resetAllUserPreferences(userId, guildId) {
    if (!userId || !guildId) return false;
    try {
        await UserChannelPreference.deleteMany({ userId, guildId });
        return true;
    } catch (error) {
        console.error(`[Database:Routes] Failed to reset all preferences for user ${userId}:`, error.message);
        return false;
    }
}

/**
 * Saves or updates the main ChannelRoutes configuration message for a guild.
 * @param {Object} data
 * @param {string} data.guildId
 * @param {string} data.channelId
 * @param {string} data.messageId
 * @returns {Promise<Object|null>}
 */
async function saveChannelRoutesConfig({ guildId, channelId, messageId }) {
    if (!guildId || !channelId || !messageId) return null;
    try {
        const config = await ChannelRoutesConfig.findOneAndUpdate(
            { guildId },
            {
                $set: {
                    channelId,
                    messageId,
                    lastSyncedAt: new Date()
                }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return config;
    } catch (error) {
        console.error(`[Database:Routes] Failed to save config for guild ${guildId}:`, error.message);
        return null;
    }
}

/**
 * Fast-fetches the ChannelRoutes configuration message by guild ID.
 * @param {string} guildId
 * @returns {Promise<Object|null>}
 */
async function getChannelRoutesConfig(guildId) {
    if (!guildId) return null;
    try {
        return await ChannelRoutesConfig.findOne({ guildId }).lean();
    } catch (error) {
        console.error(`[Database:Routes] Failed to get config for guild ${guildId}:`, error.message);
        return null;
    }
}

module.exports = {
    setUserPreferences,
    getUserPreferences,
    removeUserPreferences,
    resetAllUserPreferences,
    saveChannelRoutesConfig,
    getChannelRoutesConfig
};
