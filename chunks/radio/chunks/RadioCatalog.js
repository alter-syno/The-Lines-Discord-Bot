const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { request } = require('undici');
const { MONITORED_CHANNELS } = require('../../data/youtube');
const { HTTP_USER_AGENTS } = require('../../api/api');

const RADIO_EPOCH_MS = Date.UTC(2025, 0, 1, 0, 0, 0);
const DEFAULT_TRACK_DURATION_SECONDS = 180;
const CATALOG_CACHE_TTL_MS = 10 * 60 * 1000;
const USER_AGENT =
    (HTTP_USER_AGENTS && HTTP_USER_AGENTS.DEFAULT) ||
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function toChannelSlug(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

// Music channels available on the Discord radio (exclude personal non-music channel if present)
const RADIO_CHANNELS = MONITORED_CHANNELS.filter(
    (ch) => ch && ch.name && toChannelSlug(ch.name) !== 'jhon'
).map((ch) => ({
    slug: toChannelSlug(ch.name),
    name: ch.name,
    handle: (ch.handle || '').replace(/^@/, '').replace(/\.+$/, ''),
    url: ch.url || '',
    avatar: ch.avatar || ''
}));

const catalogCache = new Map();

function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function createSeededRng(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffleTracksDeterministically(tracks, seedKey) {
    if (!Array.isArray(tracks) || tracks.length <= 1) return [...(tracks || [])];
    const sorted = [...tracks].sort((a, b) =>
        String(a.videoId || '').localeCompare(String(b.videoId || ''))
    );
    const rng = createSeededRng(hashSeed(`${seedKey}:radio-v1`));
    for (let i = sorted.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = sorted[i];
        sorted[i] = sorted[j];
        sorted[j] = tmp;
    }
    return sorted;
}

function parseDurationToSeconds(durationText) {
    if (!durationText) return DEFAULT_TRACK_DURATION_SECONDS;
    const cleaned = String(durationText).trim();
    if (!cleaned || cleaned.toLowerCase() === 'live') {
        return DEFAULT_TRACK_DURATION_SECONDS;
    }
    const parts = cleaned.split(':').map((p) => Number.parseInt(p, 10));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) {
        return DEFAULT_TRACK_DURATION_SECONDS;
    }
    let seconds = 0;
    if (parts.length === 3) {
        seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
        seconds = parts[0] * 60 + parts[1];
    } else if (parts.length === 1) {
        seconds = parts[0];
    }
    return seconds > 0 ? seconds : DEFAULT_TRACK_DURATION_SECONDS;
}

function computeRadioState(tracks, nowMs = Date.now()) {
    if (!tracks || tracks.length === 0) {
        return {
            trackIndex: 0,
            track: null,
            positionSeconds: 0,
            durationSeconds: 0,
            remainingSeconds: 0,
            totalDurationSeconds: 0
        };
    }

    let totalDurationSeconds = 0;
    for (const t of tracks) {
        totalDurationSeconds +=
            t.durationSeconds > 0 ? t.durationSeconds : DEFAULT_TRACK_DURATION_SECONDS;
    }

    if (totalDurationSeconds <= 0) {
        return {
            trackIndex: 0,
            track: tracks[0],
            positionSeconds: 0,
            durationSeconds: tracks[0].durationSeconds || DEFAULT_TRACK_DURATION_SECONDS,
            remainingSeconds: tracks[0].durationSeconds || DEFAULT_TRACK_DURATION_SECONDS,
            totalDurationSeconds: 0
        };
    }

    const elapsedTotal = Math.max(0, (nowMs - RADIO_EPOCH_MS) / 1000);
    const loopOffset = elapsedTotal % totalDurationSeconds;

    let accumulated = 0;
    for (let i = 0; i < tracks.length; i++) {
        const dur =
            tracks[i].durationSeconds > 0
                ? tracks[i].durationSeconds
                : DEFAULT_TRACK_DURATION_SECONDS;
        if (loopOffset < accumulated + dur) {
            const positionSeconds = Math.max(0, loopOffset - accumulated);
            return {
                trackIndex: i,
                track: tracks[i],
                positionSeconds,
                durationSeconds: dur,
                remainingSeconds: Math.max(0, dur - positionSeconds),
                totalDurationSeconds
            };
        }
        accumulated += dur;
    }

    const lastIdx = tracks.length - 1;
    const lastDur = tracks[lastIdx].durationSeconds || DEFAULT_TRACK_DURATION_SECONDS;
    return {
        trackIndex: lastIdx,
        track: tracks[lastIdx],
        positionSeconds: 0,
        durationSeconds: lastDur,
        remainingSeconds: lastDur,
        totalDurationSeconds
    };
}

function getText(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof obj.simpleText === 'string') return obj.simpleText;
    if (typeof obj.content === 'string') return obj.content;
    if (Array.isArray(obj.runs)) {
        return obj.runs.map((r) => (r && r.text) || '').join('');
    }
    return '';
}

function extractBalancedJson(html, markers) {
    for (const marker of markers) {
        const idx = html.indexOf(marker);
        if (idx === -1) continue;
        const start = html.indexOf('{', idx);
        if (start === -1) continue;

        let depth = 0;
        let inString = false;
        let escape = false;

        for (let i = start; i < html.length; i++) {
            const ch = html[i];
            if (escape) {
                escape = false;
                continue;
            }
            if (ch === '\\') {
                escape = true;
                continue;
            }
            if (ch === '"') {
                inString = !inString;
                continue;
            }
            if (inString) continue;
            if (ch === '{') depth++;
            else if (ch === '}') {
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
    return null;
}

function collectRenderers(node, targetKeys, results = []) {
    if (!node || typeof node !== 'object') return results;
    if (Array.isArray(node)) {
        for (const item of node) collectRenderers(item, targetKeys, results);
        return results;
    }
    for (const key of Object.keys(node)) {
        if (targetKeys.includes(key) && node[key] && typeof node[key] === 'object') {
            results.push({ type: key, data: node[key] });
        } else {
            collectRenderers(node[key], targetKeys, results);
        }
    }
    return results;
}

function parseVideosFromData(data, channel) {
    if (!data) return [];
    const items = collectRenderers(data, ['videoRenderer', 'gridVideoRenderer']);
    const seen = new Set();
    const videos = [];

    for (const { data: v } of items) {
        const videoId = v.videoId;
        if (!videoId || seen.has(videoId)) continue;
        seen.add(videoId);

        const title = getText(v.title) || 'Untitled Track';
        const durationText =
            getText(v.lengthText) ||
            (v.thumbnailOverlays &&
                v.thumbnailOverlays[0] &&
                v.thumbnailOverlays[0].thumbnailOverlayTimeStatusRenderer &&
                getText(v.thumbnailOverlays[0].thumbnailOverlayTimeStatusRenderer.text)) ||
            '';

        if (durationText.toUpperCase() === 'LIVE') continue;

        videos.push({
            videoId,
            title,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            durationText: durationText || '3:00',
            durationSeconds: parseDurationToSeconds(durationText),
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            channelName: channel.name,
            channelSlug: channel.slug
        });
    }

    return videos;
}

function extractContinuationToken(data) {
    if (!data) return null;
    const items = collectRenderers(data, ['continuationItemRenderer']);
    for (const { data: c } of items) {
        const token =
            c &&
            c.continuationEndpoint &&
            c.continuationEndpoint.continuationCommand &&
            c.continuationEndpoint.continuationCommand.token;
        if (token) return token;
    }
    return null;
}

async function fetchFromSiteApi(slug) {
    const baseUrl = (process.env.RADIO_SITE_API_URL || 'https://thelines.top').replace(/\/$/, '');
    const reqStart = Date.now();
    const res = await request(`${baseUrl}/api/radio/channel/${encodeURIComponent(slug)}`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        headersTimeout: 6000,
        bodyTimeout: 8000
    });
    if (res.statusCode !== 200) return null;
    const data = await res.body.json();
    const reqEnd = Date.now();
    if (!data || data.status !== 'ok' || !Array.isArray(data.tracks) || data.tracks.length === 0) {
        return null;
    }
    const serverClockOffsetMs =
        typeof data.serverTimeMs === 'number'
            ? data.serverTimeMs - (reqStart + reqEnd) / 2
            : 0;
    return {
        tracks: data.tracks,
        serverClockOffsetMs
    };
}

async function fetchDirectFromYouTube(channel) {
    const base = channel.url
        ? `${channel.url.replace(/\/$/, '')}/videos`
        : `https://www.youtube.com/@${encodeURIComponent(channel.handle)}/videos`;

    const res = await request(base, {
        method: 'GET',
        headers: {
            'User-Agent': USER_AGENT,
            'Accept-Language': 'en-US,en;q=0.9'
        },
        headersTimeout: 8000,
        bodyTimeout: 10000
    });
    if (res.statusCode !== 200) return [];
    const html = await res.body.text();

    const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    const verMatch =
        html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) ||
        html.match(/"clientVersion":"([^"]+)"/);
    const apiKey = keyMatch ? keyMatch[1] : '';
    const clientVersion = verMatch ? verMatch[1] : '2.20250101.00.00';

    const data = extractBalancedJson(html, [
        'var ytInitialData = ',
        'window["ytInitialData"] = ',
        'ytInitialData = '
    ]);

    const allVideos = parseVideosFromData(data, channel);
    const seen = new Set(allVideos.map((v) => v.videoId));
    let token = extractContinuationToken(data);
    let pages = 0;

    while (token && apiKey && pages < 15) {
        pages++;
        try {
            const contRes = await request(
                `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(apiKey)}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'User-Agent': USER_AGENT
                    },
                    body: JSON.stringify({
                        context: {
                            client: { clientName: 'WEB', clientVersion }
                        },
                        continuation: token
                    }),
                    headersTimeout: 8000,
                    bodyTimeout: 8000
                }
            );
            if (contRes.statusCode !== 200) break;
            const json = await contRes.body.json();
            const batch = parseVideosFromData(json, channel);
            let added = 0;
            for (const v of batch) {
                if (!seen.has(v.videoId)) {
                    seen.add(v.videoId);
                    allVideos.push(v);
                    added++;
                }
            }
            token = extractContinuationToken(json);
            if (added === 0) break;
        } catch {
            break;
        }
    }

    return shuffleTracksDeterministically(allVideos, channel.slug);
}

async function getChannelRadioCatalog(slug) {
    const channel =
        RADIO_CHANNELS.find((c) => c.slug === slug) || RADIO_CHANNELS[0];
    if (!channel) return { channel: null, tracks: [], serverClockOffsetMs: 0 };

    const cached = catalogCache.get(channel.slug);
    if (cached && Date.now() - cached.fetchedAt < CATALOG_CACHE_TTL_MS) {
        return {
            channel,
            tracks: cached.tracks,
            serverClockOffsetMs: cached.serverClockOffsetMs
        };
    }

    try {
        const fromSite = await fetchFromSiteApi(channel.slug);
        if (fromSite && fromSite.tracks.length > 0) {
            catalogCache.set(channel.slug, {
                fetchedAt: Date.now(),
                tracks: fromSite.tracks,
                serverClockOffsetMs: fromSite.serverClockOffsetMs
            });
            return {
                channel,
                tracks: fromSite.tracks,
                serverClockOffsetMs: fromSite.serverClockOffsetMs
            };
        }
    } catch {
        // Fallback to direct YouTube scrape below
    }

    try {
        const tracks = await fetchDirectFromYouTube(channel);
        if (tracks.length > 0) {
            catalogCache.set(channel.slug, {
                fetchedAt: Date.now(),
                tracks,
                serverClockOffsetMs: 0
            });
        }
        return { channel, tracks, serverClockOffsetMs: 0 };
    } catch (err) {
        console.error('[RadioCatalog] Failed to fetch channel catalog:', err);
        return { channel, tracks: [], serverClockOffsetMs: 0 };
    }
}

/**
 * Resolves an audio-only stream URL for a YouTube videoId using yt-dlp
 * (auto-downloading the official binary into ./bin if missing), with InnerTube fallback.
 */
let cachedYtDlpPath = null;
let ytDlpDownloadPromise = null;

async function ensureYtDlpBinary() {
    if (cachedYtDlpPath && fs.existsSync(cachedYtDlpPath)) {
        return cachedYtDlpPath;
    }
    if (ytDlpDownloadPromise) {
        return ytDlpDownloadPromise;
    }

    ytDlpDownloadPromise = (async () => {
        if (process.env.YT_DLP_PATH && fs.existsSync(process.env.YT_DLP_PATH)) {
            cachedYtDlpPath = process.env.YT_DLP_PATH;
            return cachedYtDlpPath;
        }

        const isWin = process.platform === 'win32';
        const binName = isWin ? 'yt-dlp.exe' : 'yt-dlp';
        const binDir = path.resolve(__dirname, '../../../bin');
        const localBin = path.join(binDir, binName);

        if (fs.existsSync(localBin)) {
            cachedYtDlpPath = localBin;
            return localBin;
        }

        // Check if yt-dlp is already installed globally on PATH
        const onPath = await new Promise((resolve) => {
            execFile(isWin ? 'yt-dlp.exe' : 'yt-dlp', ['--version'], { timeout: 3000 }, (err) => {
                resolve(!err);
            });
        });
        if (onPath) {
            cachedYtDlpPath = isWin ? 'yt-dlp.exe' : 'yt-dlp';
            return cachedYtDlpPath;
        }

        // Auto-download official standalone yt-dlp binary for current OS (yt-dlp_linux needs no python3)
        try {
            fs.mkdirSync(binDir, { recursive: true });
            const downloadUrl = isWin
                ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
                : process.platform === 'darwin'
                ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos'
                : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';

            const tmpBin = `${localBin}.tmp`;
            const res = await request(downloadUrl, { maxRedirections: 5, headersTimeout: 15000, bodyTimeout: 60000 });
            if (res.statusCode === 200) {
                const buf = Buffer.from(await res.body.arrayBuffer());
                fs.writeFileSync(tmpBin, buf);
                if (!isWin) fs.chmodSync(tmpBin, 0o755);
                fs.renameSync(tmpBin, localBin);
                cachedYtDlpPath = localBin;
                console.log('[RadioCatalog] Downloaded yt-dlp binary to', localBin);
                return localBin;
            }
        } catch (err) {
            console.error('[RadioCatalog] Failed to download yt-dlp:', err.message);
        }

        return null;
    })();

    try {
        return await ytDlpDownloadPromise;
    } finally {
        ytDlpDownloadPromise = null;
    }
}

async function resolveYouTubeAudioStreamUrl(videoId) {
    if (!videoId) return null;

    const ytDlp = await ensureYtDlpBinary();
    if (ytDlp) {
        const args = [
            '-g',
            '-f',
            'bestaudio/best',
            '--no-warnings',
            '--no-playlist',
            '--js-runtimes',
            'node'
        ];

        const cookiesB64 = (process.env.YT_DLP_COOKIES_B64 || '').trim();
        if (cookiesB64) {
            try {
                const cookiesPath = path.resolve(__dirname, '../../../bin/cookies.txt');
                fs.mkdirSync(path.dirname(cookiesPath), { recursive: true });
                fs.writeFileSync(
                    cookiesPath,
                    Buffer.from(cookiesB64, 'base64').toString('utf8'),
                    'utf8'
                );
                args.push('--cookies', cookiesPath);
            } catch {
                // ignore cookie write errors
            }
        }

        args.push(`https://www.youtube.com/watch?v=${videoId}`);

        const directUrl = await new Promise((resolve) => {
            execFile(ytDlp, args, { timeout: 25000 }, (err, stdout, stderr) => {
                if (err || !stdout) {
                    const errMsg = (stderr && String(stderr).trim()) || (err && err.message) || '';
                    if (errMsg) {
                        console.warn(`[RadioCatalog] yt-dlp failed for ${videoId}: ${errMsg}`);
                    }
                    resolve(null);
                    return;
                }
                const firstLine = String(stdout).trim().split(/\r?\n/)[0];
                resolve(firstLine && firstLine.startsWith('http') ? firstLine : null);
            });
        });
        if (directUrl) return directUrl;
    }

    const clients = [
        {
            clientName: 'ANDROID',
            clientVersion: '19.09.37',
            androidSdkVersion: 30,
            userAgent: 'com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip'
        },
        {
            clientName: 'IOS',
            clientVersion: '19.09.3',
            deviceModel: 'iPhone14,3',
            userAgent: 'com.google.ios.youtube/19.09.3 (iPhone14,3; U; CPU iOS 15_6 like Mac OS X)'
        }
    ];

    for (const clientCfg of clients) {
        try {
            const res = await request('https://www.youtube.com/youtubei/v1/player', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': clientCfg.userAgent
                },
                body: JSON.stringify({
                    videoId,
                    context: {
                        client: {
                            clientName: clientCfg.clientName,
                            clientVersion: clientCfg.clientVersion,
                            androidSdkVersion: clientCfg.androidSdkVersion,
                            deviceModel: clientCfg.deviceModel,
                            hl: 'en',
                            gl: 'US'
                        }
                    },
                    contentCheckOk: true,
                    racyCheckOk: true
                }),
                headersTimeout: 8000,
                bodyTimeout: 8000
            });

            if (res.statusCode !== 200) continue;
            const json = await res.body.json();
            const adaptive =
                (json &&
                    json.streamingData &&
                    Array.isArray(json.streamingData.adaptiveFormats) &&
                    json.streamingData.adaptiveFormats) ||
                [];

            const audioFormats = adaptive
                .filter(
                    (f) =>
                        f &&
                        typeof f.url === 'string' &&
                        typeof f.mimeType === 'string' &&
                        f.mimeType.startsWith('audio/')
                )
                .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

            if (audioFormats.length > 0) {
                return audioFormats[0].url;
            }
        } catch {
            // Try next client
        }
    }

    return null;
}

module.exports = {
    RADIO_EPOCH_MS,
    RADIO_CHANNELS,
    toChannelSlug,
    parseDurationToSeconds,
    shuffleTracksDeterministically,
    computeRadioState,
    getChannelRadioCatalog,
    resolveYouTubeAudioStreamUrl
};
