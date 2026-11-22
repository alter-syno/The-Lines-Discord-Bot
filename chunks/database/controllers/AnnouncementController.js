const Announcement = require('../models/Announcement');

/**
 * Creates and stores a new announcement in MongoDB.
 * @param {Object} data
 * @param {string} data.title
 * @param {string} data.content
 * @param {string} data.authorId
 * @param {string} [data.authorTag]
 * @param {boolean} [data.includeName]
 * @param {boolean} [data.pingRole]
 * @param {Array<{channelId: string, channelName?: string, messageId?: string}>} [data.targetChannels]
 * @param {Array<{name: string, url: string, contentType?: string, size?: number}>} [data.attachments]
 * @returns {Promise<Object>} Created Announcement document
 */
async function createAnnouncement(data) {
    try {
        const rawAttachments = Array.isArray(data.attachments) ? data.attachments : [];
        if (rawAttachments.length > 5) {
            throw new Error(`Cannot save announcement with ${rawAttachments.length} attachments. Limit is 5.`);
        }

        const announcement = new Announcement({
            isExistingThread: Boolean(data.isExistingThread),
            title: data.title,
            content: data.content,
            authorId: data.authorId,
            authorTag: data.authorTag || '',
            includeName: Boolean(data.includeName),
            pingRole: Boolean(data.pingRole),
            targetChannels: Array.isArray(data.targetChannels) ? data.targetChannels : [],
            attachments: rawAttachments.slice(0, 5),
            attachmentCount: Math.min(rawAttachments.length, 5),
            sentAt: new Date()
        });

        const saved = await announcement.save();
        console.log(`[Database] Announcement "${data.title}" saved to MongoDB (ID: ${saved._id}, Attachments: ${saved.attachmentCount})`);
        return saved;
    } catch (error) {
        console.error('[Database] Failed to save announcement to MongoDB:', error.message);
        throw error;
    }
}

/**
 * Retrieves the latest announcements from MongoDB.
 * @param {number} limit
 * @returns {Promise<Array<Object>>}
 */
async function getRecentAnnouncements(limit = 10) {
    try {
        return await Announcement.find()
            .sort({ sentAt: -1 })
            .limit(limit)
            .lean();
    } catch (error) {
        console.error('[Database] Failed to retrieve recent announcements:', error.message);
        return [];
    }
}

/**
 * Retrieves a single announcement by its MongoDB ID.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function getAnnouncementById(id) {
    try {
        return await Announcement.findById(id).lean();
    } catch (error) {
        console.error(`[Database] Failed to retrieve announcement ${id}:`, error.message);
        return null;
    }
}

module.exports = {
    createAnnouncement,
    getRecentAnnouncements,
    getAnnouncementById
};
