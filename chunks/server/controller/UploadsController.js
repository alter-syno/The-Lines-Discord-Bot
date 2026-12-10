const { MONITORED_CHANNELS } = require('../../data/youtube');
const YouTubeUpload = require('../../database/models/YouTubeUpload');

function clampLimit(raw, fallback = 12, max = 50) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed <= 0) return fallback;
    return Math.min(parsed, max);
}

async function getApiUploads(req, res) {
    try {
        const limitPerChannel = clampLimit(req.query.limit, 12, 50);
        const channelFilter = typeof req.query.channelId === 'string'
            ? req.query.channelId.trim()
            : '';

        const query = channelFilter ? { channelId: channelFilter } : {};
        const allDocs = await YouTubeUpload.find(query)
            .sort({ detectedAt: -1 })
            .limit(500)
            .lean();

        const groupedByChannel = new Map();

        for (const doc of allDocs) {
            if (!doc.channelId) continue;
            if (!groupedByChannel.has(doc.channelId)) {
                groupedByChannel.set(doc.channelId, []);
            }
            const list = groupedByChannel.get(doc.channelId);
            if (list.length < limitPerChannel) {
                list.push({
                    videoId: doc.videoId,
                    channelId: doc.channelId,
                    channelName: doc.channelName || '',
                    channelHandle: doc.channelHandle || '',
                    channelUrl: doc.channelUrl || '',
                    title: doc.title || 'Untitled Video',
                    videoUrl: doc.videoUrl || `https://www.youtube.com/watch?v=${doc.videoId}`,
                    thumbnail: doc.thumbnail || `https://i.ytimg.com/vi/${doc.videoId}/hqdefault.jpg`,
                    authorName: doc.authorName || doc.channelName || '',
                    detectedAt: doc.detectedAt || doc.createdAt || null,
                    notifiedToDiscord: Boolean(doc.notifiedToDiscord),
                    notifiedAt: doc.notifiedAt || null,
                    source: doc.source || 'worker',
                });
            }
        }

        const channels = [];
        const seenChannelIds = new Set();

        for (const ch of MONITORED_CHANNELS) {
            if (!ch.channelId) continue;
            if (channelFilter && ch.channelId !== channelFilter) continue;

            seenChannelIds.add(ch.channelId);
            const videos = groupedByChannel.get(ch.channelId) || [];
            channels.push({
                channelId: ch.channelId,
                name: ch.name,
                handle: ch.handle || '',
                url: ch.url || '',
                avatar: ch.avatar || '',
                totalUploads: videos.length,
                lastUploadAt: videos[0]?.detectedAt || null,
                videos,
            });
        }

        for (const [channelId, videos] of groupedByChannel.entries()) {
            if (seenChannelIds.has(channelId)) continue;
            const first = videos[0];
            channels.push({
                channelId,
                name: first?.channelName || 'Unknown Channel',
                handle: first?.channelHandle || '',
                url: first?.channelUrl || '',
                avatar: '',
                totalUploads: videos.length,
                lastUploadAt: first?.detectedAt || null,
                videos,
            });
        }

        const totalVideos = channels.reduce((sum, ch) => sum + ch.videos.length, 0);

        return res.status(200).json({
            status: 'ok',
            fetchedAt: new Date().toISOString(),
            totalChannels: channels.length,
            totalVideos,
            channels,
        });
    } catch (err) {
        console.error('[UploadsController] Failed to fetch uploads:', err.message);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to load YouTube uploads from server.',
        });
    }
}

module.exports = { getApiUploads };
