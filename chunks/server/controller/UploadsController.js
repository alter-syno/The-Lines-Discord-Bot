const { MONITORED_CHANNELS } = require('../../data/youtube');
const {
    fetchChannelAvatar,
    fetchChannelRssVideos,
    fetchYouTubeChannelFullData,
    fetchYouTubeChannelTabItems,
    fetchYouTubeVideoDetails,
} = require('../../youtube/chunks/YouTubeFeedService');

function clampLimit(raw, fallback = 12, max = 50) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed <= 0) return fallback;
    return Math.min(parsed, max);
}

function toChannelSlug(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

function toTimestamp(value) {
    if (!value) return 0;
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? 0 : ms;
}

async function getApiUploads(req, res) {
    try {
        const limitPerChannel = clampLimit(req.query.limit, 12, 50);
        const channelFilter = typeof req.query.channelId === 'string'
            ? req.query.channelId.trim()
            : '';
        const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

        const targetChannels = MONITORED_CHANNELS.filter((ch) => {
            if (!ch.channelId) return false;
            if (channelFilter && ch.channelId !== channelFilter) return false;
            return true;
        });

        const liveResults = await Promise.allSettled(
            targetChannels.map(async (ch) => {
                const [rssVideos, liveAvatar] = await Promise.all([
                    fetchChannelRssVideos(ch, limitPerChannel, { forceRefresh }),
                    fetchChannelAvatar(ch, { forceRefresh }),
                ]);
                return { ch, rssVideos, liveAvatar };
            })
        );

        const channels = [];
        for (const result of liveResults) {
            if (result.status !== 'fulfilled') continue;
            const { ch, rssVideos, liveAvatar } = result.value;
            const videos = rssVideos
                .slice()
                .sort((a, b) => toTimestamp(b.detectedAt) - toTimestamp(a.detectedAt))
                .slice(0, limitPerChannel);

            channels.push({
                channelId: ch.channelId,
                slug: toChannelSlug(ch.name),
                name: ch.name,
                handle: ch.handle || '',
                url: ch.url || '',
                avatar: liveAvatar || ch.avatar || '',
                totalUploads: videos.length,
                lastUploadAt: videos[0]?.detectedAt || null,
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

async function getApiChannelPage(req, res) {
    try {
        const raw = decodeURIComponent(String(req.params.slugOrId || '')).trim();
        const normalized = toChannelSlug(raw.replace(/^@/, ''));
        const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

        const matched = MONITORED_CHANNELS.find((ch) => {
            if (!ch.channelId) return false;
            if (ch.channelId === raw) return true;
            if (toChannelSlug(ch.name) === normalized) return true;
            if (ch.handle && toChannelSlug(ch.handle) === normalized) return true;
            return false;
        });

        if (!matched) {
            return res.status(404).json({
                status: 'error',
                message: 'Channel not found.',
            });
        }

        const initialLimit = clampLimit(req.query.limit, 12, 30);
        const data = await fetchYouTubeChannelFullData(matched, { forceRefresh, initialLimit });

        return res.status(200).json({
            status: 'ok',
            fetchedAt: new Date().toISOString(),
            channel: {
                ...data.channel,
                slug: toChannelSlug(matched.name),
            },
            totalCounts: data.totalCounts,
            cursors: data.cursors,
            tabs: data.tabs,
        });
    } catch (err) {
        console.error('[UploadsController] Failed to fetch channel page:', err.message);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to load YouTube channel data from server.',
        });
    }
}

async function getApiChannelItems(req, res) {
    try {
        const raw = decodeURIComponent(String(req.params.slugOrId || '')).trim();
        const normalized = toChannelSlug(raw.replace(/^@/, ''));
        const tab = ['videos', 'shorts', 'live', 'playlists', 'posts'].includes(String(req.query.tab))
            ? String(req.query.tab)
            : 'videos';
        const sort = ['latest', 'popular', 'oldest'].includes(String(req.query.sort))
            ? String(req.query.sort)
            : 'latest';
        const cursor = typeof req.query.cursor === 'string' ? req.query.cursor.trim() : '';
        const limit = clampLimit(req.query.limit, 12, 30);

        const matched = MONITORED_CHANNELS.find((ch) => {
            if (!ch.channelId) return false;
            if (ch.channelId === raw) return true;
            if (toChannelSlug(ch.name) === normalized) return true;
            if (ch.handle && toChannelSlug(ch.handle) === normalized) return true;
            return false;
        });

        if (!matched) {
            return res.status(404).json({ status: 'error', message: 'Channel not found.' });
        }

        const result = await fetchYouTubeChannelTabItems(matched, { tab, sort, cursor, limit });
        return res.status(200).json({
            status: 'ok',
            tab,
            sort,
            items: result.items,
            nextCursor: result.nextCursor,
            hasMore: result.hasMore,
        });
    } catch (err) {
        console.error('[UploadsController] Failed to fetch channel items:', err.message);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to load more channel items.',
        });
    }
}

async function getApiVideoDetails(req, res) {
    try {
        const videoId = String(req.params.videoId || '').trim();
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
            return res.status(400).json({ status: 'error', message: 'Invalid video ID.' });
        }
        const details = await fetchYouTubeVideoDetails(videoId);
        if (!details) {
            return res.status(404).json({ status: 'error', message: 'Video details not found.' });
        }
        return res.status(200).json({ status: 'ok', video: details });
    } catch (err) {
        console.error('[UploadsController] Failed to fetch video details:', err.message);
        return res.status(500).json({ status: 'error', message: 'Failed to load video details.' });
    }
}

module.exports = { getApiUploads, getApiChannelPage, getApiChannelItems, getApiVideoDetails };
