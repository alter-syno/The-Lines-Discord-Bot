const { https, HTTP_USER_AGENT } = require('./YouTubeConstants');
const { YOUTUBE_API, buildYouTubeOEmbedUrl, buildYouTubeChannelVideosUrl, buildYouTubeWatchUrl, buildYouTubeThumbnailUrl } = require('../../api/api');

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

function fetchOEmbed(videoId) {
    return new Promise((resolve) => {
        const url = buildYouTubeOEmbedUrl(videoId);
        const req = https.get(url, {
            headers: {
                'User-Agent': HTTP_USER_AGENT
            },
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
                    const json = JSON.parse(data);
                    resolve(json);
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
    } catch {
    }

    return null;
}

module.exports = {
    decodeHtmlEntities,
    fetchOEmbed,
    fetchLatestVideoId,
    getChannelLatestVideo
};
