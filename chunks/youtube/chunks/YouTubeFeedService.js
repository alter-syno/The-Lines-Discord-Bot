const { HTTP_USER_AGENT } = require('./YouTubeConstants');
const { decodeHtmlEntities } = require('./YouTubeHelpers');

const FEED_CACHE_TTL_MS = 2 * 60 * 1000;
const AVATAR_CACHE_TTL_MS = 60 * 60 * 1000;
const CHANNEL_PAGE_CACHE_TTL_MS = 3 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

const feedCache = new Map();
const avatarCache = new Map();
const channelPageCache = new Map();

function extractTag(xml, tag) {
    const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
    return match ? decodeHtmlEntities(match[1].trim()) : '';
}

function getText(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof obj.simpleText === 'string') return obj.simpleText;
    if (typeof obj.content === 'string') return obj.content;
    if (Array.isArray(obj.runs)) {
        return obj.runs.map((r) => r.text || '').join('');
    }
    return '';
}

function pickBestThumbnail(thumbnails, fallback) {
    if (!Array.isArray(thumbnails) || thumbnails.length === 0) return fallback || '';
    const last = thumbnails[thumbnails.length - 1];
    return last?.url || fallback || '';
}

function extractYtInitialData(html) {
    if (!html) return null;
    const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
    for (const marker of markers) {
        const idx = html.indexOf(marker);
        if (idx === -1) continue;
        const start = html.indexOf('{', idx);
        if (start === -1) continue;

        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let i = start; i < html.length; i++) {
            const ch = html[i];
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (ch === '\\') {
                    escaped = true;
                } else if (ch === '"') {
                    inString = false;
                }
            } else {
                if (ch === '"') {
                    inString = true;
                } else if (ch === '{') {
                    depth++;
                } else if (ch === '}') {
                    depth--;
                    if (depth === 0) {
                        try {
                            return JSON.parse(html.slice(start, i + 1));
                        } catch {
                            break;
                        }
                    }
                }
            }
        }
    }
    return null;
}

function collectRenderers(node, targetKeys, results = []) {
    if (!node || typeof node !== 'object') return results;
    if (Array.isArray(node)) {
        for (const item of node) {
            collectRenderers(item, targetKeys, results);
        }
        return results;
    }
    for (const key of Object.keys(node)) {
        if (targetKeys.includes(key)) {
            results.push({ type: key, data: node[key] });
        } else {
            collectRenderers(node[key], targetKeys, results);
        }
    }
    return results;
}

async function fetchWithTimeout(url, headers = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
        const res = await fetch(url, {
            headers: {
                'User-Agent': HTTP_USER_AGENT,
                'Accept-Language': 'en-US,en;q=0.9',
                ...headers,
            },
            signal: controller.signal,
        });
        if (!res.ok) return null;
        return await res.text();
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

async function fetchChannelAvatar(channel, { forceRefresh = false } = {}) {
    const cacheKey = channel.channelId || channel.handle || channel.name;
    if (!cacheKey) return channel.avatar || '';

    const cached = avatarCache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() - cached.fetchedAt < AVATAR_CACHE_TTL_MS) {
        return cached.url;
    }

    const targetUrl = channel.channelId
        ? `https://www.youtube.com/channel/${encodeURIComponent(channel.channelId)}`
        : channel.handle
            ? `https://www.youtube.com/@${encodeURIComponent(channel.handle.replace(/^@/, ''))}`
            : channel.url;

    if (!targetUrl) return channel.avatar || '';

    const html = await fetchWithTimeout(targetUrl);
    if (html) {
        const ogMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i)
            || html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:image["']/i);
        const yt3Match = html.match(/https:\/\/yt3\.googleusercontent\.com\/[^"'\s<>]+?=s900[^"'\s<>]*/);
        const liveUrl = (ogMatch && ogMatch[1]) || (yt3Match && yt3Match[0]) || '';

        if (liveUrl) {
            avatarCache.set(cacheKey, { url: liveUrl, fetchedAt: Date.now() });
            return liveUrl;
        }
    }

    return cached?.url || channel.avatar || '';
}

async function fetchChannelRssVideos(channel, limit = 15, { forceRefresh = false } = {}) {
    if (!channel.channelId) return [];

    const cached = feedCache.get(channel.channelId);
    if (!forceRefresh && cached && Date.now() - cached.fetchedAt < FEED_CACHE_TTL_MS) {
        return cached.videos.slice(0, limit);
    }

    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channel.channelId)}`;
    const xml = await fetchWithTimeout(feedUrl, {
        Accept: 'application/atom+xml, application/xml, text/xml',
    });

    if (!xml) {
        return cached ? cached.videos.slice(0, limit) : [];
    }

    const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
    const videos = [];

    for (const entry of entries) {
        const videoId = extractTag(entry, 'yt:videoId');
        if (!videoId) continue;

        const title = extractTag(entry, 'title') || 'Untitled Video';
        const published = extractTag(entry, 'published') || null;
        const authorBlock = entry.match(/<author>([\s\S]*?)<\/author>/i);
        const authorName = authorBlock ? extractTag(authorBlock[1], 'name') : channel.name;
        const thumbMatch = entry.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
        const thumbnail = (thumbMatch && thumbMatch[1]) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        videos.push({
            videoId,
            channelId: channel.channelId,
            channelName: channel.name || authorName || '',
            channelHandle: channel.handle || '',
            channelUrl: channel.url || '',
            title,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            thumbnail,
            authorName: authorName || channel.name || '',
            detectedAt: published,
            publishedText: published ? '' : 'Recently',
            viewCountText: '',
            durationText: '',
            notifiedToDiscord: false,
            notifiedAt: null,
            source: 'youtube-rss',
        });
    }

    feedCache.set(channel.channelId, { videos, fetchedAt: Date.now() });
    return videos.slice(0, limit);
}

function parseChannelMetadata(data, html, channel) {
    let avatar = '';
    let banner = '';
    let subscriberCountText = '';
    let videoCountText = '';
    let description = '';

    if (html) {
        const ogMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
        if (ogMatch) avatar = ogMatch[1];
        const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i);
        if (descMatch) description = decodeHtmlEntities(descMatch[1]);
    }

    const header = data?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel
        || data?.header?.c4TabbedHeaderRenderer;

    if (header) {
        const bannerThumbs = header.banner?.imageBannerViewModel?.image?.sources
            || header.banner?.thumbnails;
        if (Array.isArray(bannerThumbs) && bannerThumbs.length > 0) {
            banner = bannerThumbs[bannerThumbs.length - 1].url || '';
        }

        const avatarSources = header.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources
            || header.avatar?.thumbnails;
        if (!avatar && Array.isArray(avatarSources) && avatarSources.length > 0) {
            avatar = avatarSources[avatarSources.length - 1].url || '';
        }

        const metaRows = header.metadata?.contentMetadataViewModel?.metadataRows || [];
        for (const row of metaRows) {
            for (const part of row.metadataParts || []) {
                const txt = getText(part.text);
                if (!txt) continue;
                if (txt.toLowerCase().includes('subscriber')) subscriberCountText = txt;
                else if (txt.toLowerCase().includes('video')) videoCountText = txt;
            }
        }
        if (!subscriberCountText && header.subscriberCountText) {
            subscriberCountText = getText(header.subscriberCountText);
        }
        if (!videoCountText && header.videosCountText) {
            videoCountText = getText(header.videosCountText);
        }
        if (header.description?.descriptionPreviewViewModel?.description) {
            description = getText(header.description.descriptionPreviewViewModel.description) || description;
        }
    }

    const metaDesc = data?.metadata?.channelMetadataRenderer?.description;
    if (metaDesc) description = metaDesc;
    if (!avatar) {
        avatar = pickBestThumbnail(data?.metadata?.channelMetadataRenderer?.avatar?.thumbnails, channel.avatar || '');
    }

    return {
        channelId: channel.channelId,
        name: channel.name,
        handle: channel.handle || '',
        url: channel.url || `https://www.youtube.com/channel/${channel.channelId}`,
        avatar: avatar || channel.avatar || '',
        banner,
        subscriberCountText,
        videoCountText,
        description,
    };
}

function parseVideosFromInitialData(data, channel) {
    const items = collectRenderers(data, ['videoRenderer', 'gridVideoRenderer']);
    const seen = new Set();
    const out = [];
    for (const { data: r } of items) {
        if (!r?.videoId || seen.has(r.videoId)) continue;
        seen.add(r.videoId);
        const badges = (r.badges || []).map((b) => getText(b?.metadataBadgeRenderer?.label).toLowerCase());
        const overlays = (r.thumbnailOverlays || []).map(
            (o) => o?.thumbnailOverlayTimeStatusRenderer?.style || ''
        );
        const isLive = badges.some((b) => b.includes('live')) || overlays.includes('LIVE');
        out.push({
            videoId: r.videoId,
            channelId: channel.channelId,
            channelName: channel.name,
            channelHandle: channel.handle || '',
            channelUrl: channel.url || '',
            title: getText(r.title) || 'Untitled Video',
            videoUrl: `https://www.youtube.com/watch?v=${r.videoId}`,
            thumbnail: pickBestThumbnail(
                r.thumbnail?.thumbnails,
                `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg`
            ),
            authorName: channel.name,
            detectedAt: null,
            publishedText: getText(r.publishedTimeText),
            viewCountText: getText(r.viewCountText) || getText(r.shortViewCountText),
            durationText: getText(r.lengthText),
            isLive,
        });
    }
    return out.slice(0, 30);
}

function parseShortsFromInitialData(data, channel) {
    const items = collectRenderers(data, ['shortsLockupViewModel', 'reelItemRenderer']);
    const seen = new Set();
    const out = [];
    for (const { type, data: r } of items) {
        let videoId = '';
        let title = '';
        let viewCountText = '';
        let thumbnail = '';

        if (type === 'shortsLockupViewModel') {
            const url = r.onTap?.innertubeCommand?.commandMetadata?.webCommandMetadata?.url || '';
            const m = url.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
            videoId = m ? m[1] : '';
            title = getText(r.overlayMetadata?.primaryText) || r.accessibilityText || 'Short';
            viewCountText = getText(r.overlayMetadata?.secondaryText);
            thumbnail = pickBestThumbnail(r.thumbnail?.sources, '');
        } else {
            videoId = r.videoId || '';
            title = getText(r.headline) || 'Short';
            viewCountText = getText(r.viewCountText);
            thumbnail = pickBestThumbnail(r.thumbnail?.thumbnails, '');
        }

        if (!videoId || seen.has(videoId)) continue;
        seen.add(videoId);
        out.push({
            videoId,
            title,
            thumbnail: thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            viewCountText,
            videoUrl: `https://www.youtube.com/shorts/${videoId}`,
            channelName: channel.name,
        });
    }
    return out.slice(0, 30);
}

function parsePlaylistsFromInitialData(data) {
    const items = collectRenderers(data, ['lockupViewModel', 'gridPlaylistRenderer', 'playlistRenderer']);
    const seen = new Set();
    const out = [];
    for (const { type, data: r } of items) {
        let playlistId = '';
        let title = '';
        let videoCountText = '';
        let thumbnail = '';

        if (type === 'lockupViewModel') {
            if (r.contentType !== 'LOCKUP_CONTENT_TYPE_PLAYLIST') continue;
            playlistId = r.contentId || '';
            title = getText(r.metadata?.lockupMetadataViewModel?.title) || 'Playlist';
            const badge = r.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.overlays?.find(
                (o) => o.thumbnailOverlayBadgeViewModel
            );
            videoCountText = getText(
                badge?.thumbnailOverlayBadgeViewModel?.thumbnailBadges?.[0]?.thumbnailBadgeViewModel?.text
            );
            thumbnail = pickBestThumbnail(
                r.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.image?.sources,
                ''
            );
        } else {
            playlistId = r.playlistId || '';
            title = getText(r.title) || 'Playlist';
            videoCountText = getText(r.videoCountText) || (r.videoCount ? `${r.videoCount} videos` : '');
            thumbnail = pickBestThumbnail(r.thumbnail?.thumbnails || r.thumbnails?.[0]?.thumbnails, '');
        }

        if (!playlistId || seen.has(playlistId)) continue;
        seen.add(playlistId);
        out.push({
            playlistId,
            title,
            videoCountText,
            thumbnail,
            playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
        });
    }
    return out.slice(0, 24);
}

function parsePostsFromInitialData(data, channel) {
    const items = collectRenderers(data, ['backstagePostRenderer']);
    const seen = new Set();
    const out = [];
    for (const { data: r } of items) {
        const postId = r.postId || '';
        if (!postId || seen.has(postId)) continue;
        seen.add(postId);
        const text = getText(r.contentText);
        const publishedText = getText(r.publishedTimeText);
        const likesText = getText(r.voteCount);
        const imgThumbs = r.backstageAttachment?.backstageImageRenderer?.image?.thumbnails
            || r.backstageAttachment?.postMultiImageRenderer?.images?.[0]?.backstageImageRenderer?.image?.thumbnails;
        const thumbnail = pickBestThumbnail(imgThumbs, '');
        out.push({
            postId,
            text,
            publishedText,
            likesText,
            thumbnail,
            authorName: getText(r.authorText) || channel.name,
            postUrl: `https://www.youtube.com/post/${postId}`,
        });
    }
    return out.slice(0, 20);
}

async function fetchYouTubeChannelFullData(channel, { forceRefresh = false } = {}) {
    const cacheKey = channel.channelId || channel.handle || channel.name;
    const cached = channelPageCache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CHANNEL_PAGE_CACHE_TTL_MS) {
        return cached.payload;
    }

    const base = channel.channelId
        ? `https://www.youtube.com/channel/${encodeURIComponent(channel.channelId)}`
        : `https://www.youtube.com/@${encodeURIComponent((channel.handle || '').replace(/^@/, ''))}`;

    const [videosHtml, shortsHtml, streamsHtml, playlistsHtml, postsHtml, rssVideos] = await Promise.all([
        fetchWithTimeout(`${base}/videos`),
        fetchWithTimeout(`${base}/shorts`),
        fetchWithTimeout(`${base}/streams`),
        fetchWithTimeout(`${base}/playlists`),
        fetchWithTimeout(`${base}/posts`),
        fetchChannelRssVideos(channel, 15, { forceRefresh }),
    ]);

    const videosData = extractYtInitialData(videosHtml);
    const shortsData = extractYtInitialData(shortsHtml);
    const streamsData = extractYtInitialData(streamsHtml);
    const playlistsData = extractYtInitialData(playlistsHtml);
    const postsData = extractYtInitialData(postsHtml);

    const metadata = parseChannelMetadata(videosData, videosHtml, channel);
    if (metadata.avatar) {
        avatarCache.set(cacheKey, { url: metadata.avatar, fetchedAt: Date.now() });
    }

    const scrapedVideos = videosData ? parseVideosFromInitialData(videosData, channel) : [];
    const videos = scrapedVideos.length > 0 ? scrapedVideos : rssVideos;
    const shorts = shortsData ? parseShortsFromInitialData(shortsData, channel) : [];
    const live = streamsData ? parseVideosFromInitialData(streamsData, channel) : [];
    const playlists = playlistsData ? parsePlaylistsFromInitialData(playlistsData) : [];
    const posts = postsData ? parsePostsFromInitialData(postsData, channel) : [];

    const payload = {
        channel: metadata,
        tabs: {
            videos,
            shorts,
            live,
            playlists,
            posts,
        },
    };

    channelPageCache.set(cacheKey, { payload, fetchedAt: Date.now() });
    return payload;
}

module.exports = {
    fetchChannelAvatar,
    fetchChannelRssVideos,
    fetchYouTubeChannelFullData,
};
