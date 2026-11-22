const Submission = require('../models/Submission');

/**
 * Creates and stores a new song submission in MongoDB.
 * @param {Object} submissionData
 * @returns {Promise<Object>} Created submission document
 */
async function createSubmission(submissionData) {
    try {
        const submission = new Submission({
            userId: submissionData.userId,
            userTag: submissionData.userTag || '',
            songName: submissionData.songName,
            artistName: submissionData.artistName,
            artistLink: submissionData.artistLink,
            streamingLink: submissionData.streamingLink,
            featuring: submissionData.featuring || [],
            isRemix: submissionData.isRemix || false,
            musicLink: submissionData.musicLink,
            coverPhoto: submissionData.coverPhoto,
            uploadChannel: submissionData.uploadChannel,
            uploadChannelHandle: submissionData.uploadChannelHandle || null,
            uploadChannelId: submissionData.uploadChannelId || null,
            uploadChannelUrl: submissionData.uploadChannelUrl || null,
            email: submissionData.email,
            fromDM: Boolean(submissionData.fromDM),
            joinedServer: Boolean(submissionData.joinedServer ?? submissionData.isServerMember),
            isServerMember: Boolean(submissionData.isServerMember ?? submissionData.joinedServer),
            status: 'pending'
        });

        const saved = await submission.save();
        console.log(`[Database] Submission created in MongoDB for user ${submissionData.userId} (ID: ${saved._id})`);
        return saved;
    } catch (error) {
        console.error('[Database] Failed to create submission in MongoDB:', error.message);
        throw error;
    }
}

/**
 * Attaches the Discord review message ID and channel ID to a submission.
 * @param {string} submissionId
 * @param {string} reviewMessageId
 * @param {string} reviewChannelId
 */
async function attachReviewMessage(submissionId, reviewMessageId, reviewChannelId) {
    try {
        const updated = await Submission.findByIdAndUpdate(
            submissionId,
            { reviewMessageId, reviewChannelId },
            { returnDocument: 'after' }
        );
        return updated;
    } catch (error) {
        console.error('[Database] Failed to attach review message ID:', error.message);
        return null;
    }
}

/**
 * Marks a submission as approved in MongoDB.
 * @param {Object} params
 * @param {string} [params.messageId]
 * @param {string} [params.userId]
 * @param {string} params.reviewedBy
 * @returns {Promise<Object|null>}
 */
async function approveSubmission({ messageId, userId, reviewedBy }) {
    try {
        const queryConditions = [];
        if (messageId) queryConditions.push({ reviewMessageId: messageId });
        if (userId) queryConditions.push({ userId, status: 'pending' });

        if (queryConditions.length === 0) {
            console.warn('[Database] Neither messageId nor userId was provided to approveSubmission.');
            return null;
        }

        const query = queryConditions.length === 1 ? queryConditions[0] : { $or: queryConditions };

        const updated = await Submission.findOneAndUpdate(
            query,
            {
                status: 'approved',
                reviewedBy,
                reviewedAt: new Date()
            },
            { returnDocument: 'after', sort: { createdAt: -1 } }
        );

        if (updated) {
            console.log(`[Database] Submission ${updated._id} (User: ${updated.userId}) marked as APPROVED by ${reviewedBy}`);
        } else {
            console.warn(`[Database] No pending submission found to approve for query:`, JSON.stringify(query));
        }

        return updated;
    } catch (error) {
        console.error('[Database] Failed to approve submission in MongoDB:', error.message);
        return null;
    }
}

/**
 * Marks a submission as disapproved with a reason in MongoDB.
 * @param {Object} params
 * @param {string} [params.messageId]
 * @param {string} [params.userId]
 * @param {string} params.reviewedBy
 * @param {string} params.reason
 * @returns {Promise<Object|null>}
 */
async function disapproveSubmission({ messageId, userId, reviewedBy, reason }) {
    try {
        const queryConditions = [];
        if (messageId) queryConditions.push({ reviewMessageId: messageId });
        if (userId) queryConditions.push({ userId, status: 'pending' });

        if (queryConditions.length === 0) {
            console.warn('[Database] Neither messageId nor userId was provided to disapproveSubmission.');
            return null;
        }

        const query = queryConditions.length === 1 ? queryConditions[0] : { $or: queryConditions };

        const updated = await Submission.findOneAndUpdate(
            query,
            {
                status: 'disapproved',
                reviewedBy,
                reviewReason: reason,
                reviewedAt: new Date()
            },
            { returnDocument: 'after', sort: { createdAt: -1 } }
        );

        if (updated) {
            console.log(`[Database] Submission ${updated._id} (User: ${updated.userId}) marked as DISAPPROVED by ${reviewedBy}`);
        } else {
            console.warn(`[Database] No pending submission found to disapprove for query:`, JSON.stringify(query));
        }

        return updated;
    } catch (error) {
        console.error('[Database] Failed to disapprove submission in MongoDB:', error.message);
        return null;
    }
}

/**
 * Retrieves a submission by Discord review message ID.
 * @param {string} messageId
 * @returns {Promise<Object|null>}
 */
async function getSubmissionByMessageId(messageId) {
    try {
        return await Submission.findOne({ reviewMessageId: messageId }).lean();
    } catch (error) {
        console.error('[Database] Failed to fetch submission by message ID:', error.message);
        return null;
    }
}

/**
 * Retrieves the latest submission for a given user.
 * @param {string} userId
 * @returns {Promise<Object|null>}
 */
async function getLatestSubmissionByUserId(userId) {
    try {
        return await Submission.findOne({ userId }).sort({ createdAt: -1 }).lean();
    } catch (error) {
        console.error('[Database] Failed to fetch submission by user ID:', error.message);
        return null;
    }
}

/**
 * Retrieves reviewed submissions (approved and/or disapproved) from MongoDB.
 * @param {Object} [options]
 * @param {string} [options.status] - 'approved', 'disapproved', or omit for both
 * @param {number} [options.limit] - Max results (default 50)
 * @returns {Promise<Array>}
 */
async function getReviewedSubmissions({ status, limit = 50 } = {}) {
    try {
        const query = status
            ? { status }
            : { status: { $in: ['approved', 'disapproved'] } };
        return await Submission.find(query).sort({ reviewedAt: -1, createdAt: -1 }).limit(limit).lean();
    } catch (error) {
        console.error('[Database] Failed to fetch reviewed submissions:', error.message);
        return [];
    }
}

module.exports = {
    createSubmission,
    attachReviewMessage,
    approveSubmission,
    disapproveSubmission,
    getSubmissionByMessageId,
    getLatestSubmissionByUserId,
    getReviewedSubmissions
};
