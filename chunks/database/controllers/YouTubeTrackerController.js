const fs = require('fs');
const path = require('path');
const YouTubeNotification = require('../models/YouTubeNotification');

const channelLastVideos = new Map();
const seenVideoIds = new Set();
let isInitialized = false;

const LEGACY_JSON_PATH = path.join(__dirname, '../../../static/YouTubeTracker.json');

async function initYouTubeTracker() {
    try {
        const count = await YouTubeNotification.countDocuments();

        if (count === 0 && fs.existsSync(LEGACY_JSON_PATH)) {
            try {
                const raw = fs.readFileSync(LEGACY_JSON_PATH, 'utf-8');
                const data = JSON.parse(raw);
                if (data && typeof data === 'object') {
                    console.log('[YouTube Tracker] Migrating data from YouTubeTracker.json to MongoDB...');

                    const lastVideos = data.lastVideos || {};
                    const seenList = Array.isArray(data.seenVideos) ? data.seenVideos : [];

                    for (const [chId, vidId] of Object.entries(lastVideos)) {
                        await YouTubeNotification.findOneAndUpdate(
                            { channelId: chId },
                            {
                                channelId: chId,
                                lastVideoId: vidId,
                                seenVideoIds: seenList.length > 0 ? seenList : [vidId]
                            },
                            { upsert: true, returnDocument: 'after' }
                        );
                    }

                    for (const [key, val] of Object.entries(data)) {
                        if (key !== 'lastVideos' && key !== 'seenVideos' && typeof val === 'string') {
                            await YouTubeNotification.findOneAndUpdate(
                                { channelId: key },
                                {
                                    channelId: key,
                                    lastVideoId: val,
                                    $addToSet: { seenVideoIds: val }
                                },
                                { upsert: true, returnDocument: 'after' }
                            );
                        }
                    }

                    try {
                        fs.unlinkSync(LEGACY_JSON_PATH);
                        console.log('[YouTube Tracker] Cleaned up legacy YouTubeTracker.json after MongoDB migration.');
                    } catch {}
                }
            } catch (jsonErr) {
                console.warn('[YouTube Tracker] Could not parse legacy YouTubeTracker.json:', jsonErr.message);
            }
        }

        const allDocs = await YouTubeNotification.find({}).lean();
        channelLastVideos.clear();
        seenVideoIds.clear();

        for (const doc of allDocs) {
            if (doc.lastVideoId) {
                channelLastVideos.set(doc.channelId, doc.lastVideoId);
            }
            if (Array.isArray(doc.seenVideoIds)) {
                for (const vId of doc.seenVideoIds) {
                    seenVideoIds.add(vId);
                }
            }
        }

        isInitialized = true;
        console.log(`[YouTube Tracker] Loaded ${channelLastVideos.size} channels & ${seenVideoIds.size} seen video IDs from MongoDB into memory.`);
    } catch (error) {
        console.error('[YouTube Tracker] Error initializing from MongoDB:', error.message);
    }
}

function hasSeenVideo(videoId) {
    return seenVideoIds.has(videoId);
}

function getLastVideoId(channelId) {
    return channelLastVideos.get(channelId);
}

async function markVideoAsSeen(channelId, videoId, channelName = '') {
    if (!channelId || !videoId) return;

    seenVideoIds.add(videoId);
    channelLastVideos.set(channelId, videoId);

    try {
        await YouTubeNotification.findOneAndUpdate(
            { channelId },
            {
                channelId,
                channelName: channelName || '',
                lastVideoId: videoId,
                $addToSet: { seenVideoIds: videoId }
            },
            { upsert: true, returnDocument: 'after' }
        );
    } catch (err) {
        console.error(`[YouTube Tracker] Failed to save video ${videoId} to MongoDB:`, err.message);
    }
}

module.exports = {
    initYouTubeTracker,
    hasSeenVideo,
    getLastVideoId,
    markVideoAsSeen,
    channelLastVideos,
    seenVideoIds
};
