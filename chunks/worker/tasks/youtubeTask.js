const https = require('https');
const YouTubeNotification = require('../../database/models/YouTubeNotification');
const YouTubeUpload = require('../../database/models/YouTubeUpload');
const { MONITORED_CHANNELS } = require('../../data/youtube');
const { YOUTUBE_API, HTTP_USER_AGENTS, buildYouTubeOEmbedUrl, buildYouTubeChannelVideosUrl, buildYouTubeWatchUrl, buildYouTubeThumbnailUrl } = require('../../api/api');

const HTTP_USER_AGENT = HTTP_USER_AGENTS.DEFAULT;

const channelLastVideos = new Map();
const seenVideoIds = new Set();
let isTrackerReady = false;

function decodeHtmlEntities(str) {
    if (!str) return '';
    return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(dec));
}

async function initTracker() {
    try {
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
        isTrackerReady = true;
        console.log(`[Worker:YouTube] Loaded ${channelLastVideos.size} channels & ${seenVideoIds.size} seen video IDs into memory.`);
    } catch (err) {
        console.error('[Worker:YouTube] Failed to init tracker from MongoDB:', err.message);
    }
}

function fetchOEmbed(videoId) {
    return new Promise((resolve) => {
        const url = buildYouTubeOEmbedUrl(videoId);
        const req = https.get(url, {
            headers: { 'User-Agent': HTTP_USER_AGENT },
            timeout: 6000
        }, (res) => {
            if (res.statusCode !== 200) {
                res.resume();
                return resolve(null);
            }
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch {
                    resolve(null);
                }
            });
        });

        req.on('error', () => resolve(null));
        req.on('timeout', () => {
            req.destroy();
            resolve(null);
        });
    });
}

function fetchLatestVideoId(handle) {
    return new Promise((resolve) => {
        const url = buildYouTubeChannelVideosUrl(handle);
        let found = false;

        const req = https.get(url, {
            headers: {
                'User-Agent': HTTP_USER_AGENT,
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache'
            },
            timeout: 6000
        }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                return fetchLatestVideoId(res.headers.location).then(resolve);
            }
            if (res.statusCode !== 200) {
                res.resume();
                return resolve(null);
            }

            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
                const m = data.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
                if (m && !found) {
                    found = true;
                    req.destroy();
                    resolve(m[1]);
                }
            });

            res.on('end', () => {
                if (!found) {
                    const m = data.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
                    resolve(m ? m[1] : null);
                }
            });
        });

        req.on('error', () => {
            if (!found) resolve(null);
        });

        req.on('timeout', () => {
            req.destroy();
            if (!found) resolve(null);
        });
    });
}

async function getChannelLatestVideo(channel) {
    try {
        const videoId = await fetchLatestVideoId(channel.handle);
        if (videoId) {
            const oembed = await fetchOEmbed(videoId);
            return {
                videoId,
                title: oembed?.title ? decodeHtmlEntities(oembed.title) : channel.name,
                authorName: oembed?.author_name ? decodeHtmlEntities(oembed.author_name) : channel.name,
                thumbnail: buildYouTubeThumbnailUrl(videoId),
                videoUrl: buildYouTubeWatchUrl(videoId)
            };
        }
    } catch (err) {
    }
    return null;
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
        console.error(`[Worker:YouTube] Failed to save video ${videoId} to DB:`, err.message);
    }
}

async function runYouTubeCheck(options = { forcePostFirst: false }) {
    if (!isTrackerReady) {
        await initTracker();
    }

    const newDrops = [];

    for (const channel of MONITORED_CHANNELS) {
        if (!channel.channelId || !channel.handle) continue;
        try {
            const latestVideo = await getChannelLatestVideo(channel);
            if (!latestVideo || !latestVideo.videoId) continue;

            const videoId = latestVideo.videoId;

            if (seenVideoIds.has(videoId)) {
                continue;
            }

            const lastKnownVideoId = channelLastVideos.get(channel.channelId);

            if (!lastKnownVideoId) {
                await markVideoAsSeen(channel.channelId, videoId, channel.name);
                if (!options.forcePostFirst) {
                    continue;
                }
            }

            console.log(`[Worker:YouTube] New video detected from ${channel.name}: "${latestVideo.title}" (${videoId})`);

            const storePromise = YouTubeUpload.updateOne(
                { videoId },
                {
                    $setOnInsert: {
                        videoId,
                        channelId: channel.channelId,
                        channelName: channel.name || '',
                        channelHandle: channel.handle || '',
                        channelUrl: channel.url || '',
                        title: latestVideo.title || '',
                        videoUrl: latestVideo.videoUrl || '',
                        thumbnail: latestVideo.thumbnail || '',
                        authorName: latestVideo.authorName || '',
                        detectedAt: new Date(),
                        source: 'worker'
                    }
                },
                { upsert: true }
            ).catch(err => {
                if (err.code !== 11000) {
                    console.error(`[Worker:YouTube] Failed to store upload ${videoId} to DB:`, err.message);
                }
            });

            await Promise.all([
                markVideoAsSeen(channel.channelId, videoId, channel.name),
                storePromise
            ]);

            newDrops.push({
                channel: {
                    name: channel.name,
                    handle: channel.handle,
                    channelId: channel.channelId,
                    url: channel.url,
                    avatar: channel.avatar
                },
                video: latestVideo
            });
        } catch (err) {
            console.error(`[Worker:YouTube] Error checking channel ${channel.name}:`, err.message);
        }

        await new Promise(r => setTimeout(r, 100));
    }

    return newDrops;
}

module.exports = {
    MONITORED_CHANNELS,
    initTracker,
    runYouTubeCheck,
    getChannelLatestVideo,
    fetchLatestVideoId,
    fetchOEmbed
};
