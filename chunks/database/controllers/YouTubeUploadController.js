const YouTubeUpload = require('../models/YouTubeUpload');

async function storeUpload({ channel, video, source = 'worker' }) {
    if (!video || !video.videoId || !channel || !channel.channelId) return null;

    try {
        const result = await YouTubeUpload.updateOne(
            { videoId: video.videoId },
            {
                $setOnInsert: {
                    videoId: video.videoId,
                    channelId: channel.channelId,
                    channelName: channel.name || '',
                    channelHandle: channel.handle || '',
                    channelUrl: channel.url || '',
                    title: video.title || '',
                    videoUrl: video.videoUrl || '',
                    thumbnail: video.thumbnail || '',
                    authorName: video.authorName || '',
                    detectedAt: new Date(),
                    source
                }
            },
            { upsert: true }
        );

        if (result.upsertedCount > 0) {
            return { inserted: true, videoId: video.videoId };
        }

        return { inserted: false, videoId: video.videoId };
    } catch (err) {
        if (err.code === 11000) {
            return { inserted: false, videoId: video.videoId };
        }
        console.error(`[YouTubeUploadController] Failed to store upload ${video.videoId}:`, err.message);
        return null;
    }
}

async function markAsNotified(videoId) {
    if (!videoId) return;
    try {
        await YouTubeUpload.updateOne(
            { videoId },
            { $set: { notifiedToDiscord: true, notifiedAt: new Date() } }
        );
    } catch (err) {
        console.error(`[YouTubeUploadController] Failed to mark ${videoId} as notified:`, err.message);
    }
}

async function getRecentUploads(channelId, limit = 20) {
    try {
        return await YouTubeUpload.find({ channelId })
            .sort({ detectedAt: -1 })
            .limit(limit)
            .lean();
    } catch (err) {
        console.error(`[YouTubeUploadController] Failed to get recent uploads:`, err.message);
        return [];
    }
}

async function getAllRecentUploads(limit = 50) {
    try {
        return await YouTubeUpload.find({})
            .sort({ detectedAt: -1 })
            .limit(limit)
            .lean();
    } catch (err) {
        console.error(`[YouTubeUploadController] Failed to get all recent uploads:`, err.message);
        return [];
    }
}

async function hasUpload(videoId) {
    if (!videoId) return false;
    try {
        const doc = await YouTubeUpload.exists({ videoId });
        return Boolean(doc);
    } catch (err) {
        return false;
    }
}

async function getUploadStats() {
    try {
        return await YouTubeUpload.aggregate([
            {
                $group: {
                    _id: '$channelId',
                    channelName: { $first: '$channelName' },
                    totalUploads: { $sum: 1 },
                    lastUploadAt: { $max: '$detectedAt' },
                    notifiedCount: {
                        $sum: { $cond: ['$notifiedToDiscord', 1, 0] }
                    }
                }
            },
            { $sort: { lastUploadAt: -1 } }
        ]);
    } catch (err) {
        console.error(`[YouTubeUploadController] Failed to get upload stats:`, err.message);
        return [];
    }
}

module.exports = {
    storeUpload,
    markAsNotified,
    getRecentUploads,
    getAllRecentUploads,
    hasUpload,
    getUploadStats
};
