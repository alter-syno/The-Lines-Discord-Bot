const ReactionRoleMessage = require('../models/ReactionRoleMessage');
const MemberReactionRole = require('../models/MemberReactionRole');

/**
 * Saves or updates a category's reaction role message mapping in MongoDB.
 * @param {Object} data
 * @param {string} data.categoryId
 * @param {string} data.channelId
 * @param {string} data.messageId
 * @param {string} data.title
 * @param {string} [data.description]
 * @param {boolean} [data.mutuallyExclusive]
 * @param {Array<Object>} [data.roles]
 * @returns {Promise<Object>}
 */
async function upsertReactionRoleMessage(data) {
    try {
        const updated = await ReactionRoleMessage.findOneAndUpdate(
            { categoryId: data.categoryId },
            {
                $set: {
                    channelId: data.channelId,
                    messageId: data.messageId,
                    title: data.title,
                    description: data.description || '',
                    mutuallyExclusive: Boolean(data.mutuallyExclusive),
                    roles: data.roles || [],
                    lastSyncedAt: new Date()
                }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return updated;
    } catch (error) {
        console.error(`[Database:Roles] Failed to upsert reaction role message for ${data.categoryId}:`, error.message);
        return null;
    }
}

/**
 * Fast-fetches a reaction role message mapping by its Discord message ID using indexed lookup.
 * @param {string} messageId
 * @returns {Promise<Object|null>}
 */
async function getReactionRoleMessageByMessageId(messageId) {
    if (!messageId) return null;
    try {
        return await ReactionRoleMessage.findOne({ messageId }).lean();
    } catch (error) {
        console.error(`[Database:Roles] Failed to fetch message by ID ${messageId}:`, error.message);
        return null;
    }
}

/**
 * Fast-fetches all stored reaction role messages for caching/startup.
 * @returns {Promise<Array<Object>>}
 */
async function getAllReactionRoleMessages() {
    try {
        return await ReactionRoleMessage.find().lean();
    } catch (error) {
        console.error('[Database:Roles] Failed to fetch all reaction role messages:', error.message);
        return [];
    }
}

/**
 * Records or updates a member's role assignment in MongoDB.
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} [params.userTag]
 * @param {string} params.guildId
 * @param {string} params.categoryId
 * @param {string} params.roleId
 * @param {string} [params.roleName]
 * @param {string} [params.emoji]
 * @returns {Promise<Object|null>}
 */
async function recordRoleAssignment({ userId, userTag, guildId, categoryId, roleId, roleName, emoji }) {
    if (!userId || !roleId || !guildId) return null;
    try {
        const record = await MemberReactionRole.findOneAndUpdate(
            { userId, roleId, guildId },
            {
                $set: {
                    userTag: userTag || '',
                    categoryId: categoryId || 'general',
                    roleName: roleName || '',
                    emoji: emoji || '',
                    active: true,
                    assignedAt: new Date(),
                    removedAt: null
                }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return record;
    } catch (error) {
        console.error(`[Database:Roles] Failed to record role assignment for user ${userId} / role ${roleId}:`, error.message);
        return null;
    }
}

/**
 * Deletes a member's reaction role record from MongoDB when they unreact or lose the role.
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} params.guildId
 * @param {string} params.roleId
 * @returns {Promise<boolean>}
 */
async function deleteRoleAssignment({ userId, guildId, roleId }) {
    if (!userId || !roleId || !guildId) return false;
    try {
        await MemberReactionRole.deleteMany({ userId, roleId, guildId });
        return true;
    } catch (error) {
        console.error(`[Database:Roles] Failed to delete role assignment for user ${userId} / role ${roleId}:`, error.message);
        return false;
    }
}

/**
 * Records that a member removed their reaction and lost the role by deleting it from database.
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} params.guildId
 * @param {string} params.roleId
 * @returns {Promise<boolean>}
 */
async function recordRoleRemoval({ userId, guildId, roleId }) {
    return await deleteRoleAssignment({ userId, guildId, roleId });
}

/**
 * Fast-fetches all active reaction roles assigned to a user in a guild.
 * @param {string} userId
 * @param {string} guildId
 * @returns {Promise<Array<Object>>}
 */
async function getUserActiveRoles(userId, guildId) {
    if (!userId || !guildId) return [];
    try {
        return await MemberReactionRole.find({
            userId,
            guildId,
            active: true
        }).lean();
    } catch (error) {
        console.error(`[Database:Roles] Failed to fetch active roles for user ${userId}:`, error.message);
        return [];
    }
}

module.exports = {
    upsertReactionRoleMessage,
    getReactionRoleMessageByMessageId,
    getAllReactionRoleMessages,
    recordRoleAssignment,
    recordRoleRemoval,
    deleteRoleAssignment,
    getUserActiveRoles
};
