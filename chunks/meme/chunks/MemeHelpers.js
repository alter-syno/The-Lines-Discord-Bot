const { https, apiFailures, FAILURE_COOLDOWN_MS, MAX_FAILURES_BEFORE_COOLDOWN, MEME_APIS } = require('./MemeConstants');
const { MEME_API, HTTP_USER_AGENTS } = require('../../api/api');

function fetchJSON(url, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
        let settled = false;
        const done = (err, data) => {
            if (settled) return;
            settled = true;
            if (err) reject(err);
            else resolve(data);
        };

        try {
            const req = https.get(url, {
                headers: {
                    'User-Agent': HTTP_USER_AGENTS.DISCORD_BOT,
                    'Accept': 'application/json'
                },
                timeout: timeoutMs
            }, (res) => {
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                    res.resume();
                    try {
                        const nextUrl = res.headers.location.startsWith('http')
                            ? res.headers.location
                            : new URL(res.headers.location, url).toString();
                        return fetchJSON(nextUrl, timeoutMs).then(data => done(null, data)).catch(err => done(err));
                    } catch (urlErr) {
                        return done(urlErr);
                    }
                }
                if (res.statusCode === 429) {
                    res.resume();
                    return done(new Error('RATE_LIMITED'));
                }
                if (res.statusCode !== 200) {
                    res.resume();
                    return done(new Error(`HTTP_${res.statusCode}`));
                }

                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        done(null, JSON.parse(data));
                    } catch (e) {
                        done(new Error('PARSE_ERROR'));
                    }
                });
                res.on('error', (err) => done(err));
            });

            req.on('error', (err) => done(err));
            req.on('timeout', () => {
                req.destroy();
                done(new Error('TIMEOUT'));
            });
        } catch (err) {
            done(err);
        }
    });
}

function isApiInCooldown(apiName) {
    const failure = apiFailures.get(apiName);
    if (!failure) return false;
    if (failure.count >= MAX_FAILURES_BEFORE_COOLDOWN) {
        if (Date.now() - failure.lastFailure < FAILURE_COOLDOWN_MS) return true;
        apiFailures.delete(apiName);
    }
    return false;
}

function recordApiFailure(apiName) {
    const existing = apiFailures.get(apiName) || { count: 0, lastFailure: 0 };
    existing.count++;
    existing.lastFailure = Date.now();
    apiFailures.set(apiName, existing);
}

function recordApiSuccess(apiName) {
    apiFailures.delete(apiName);
}

async function fetchMemeWithFailover(preferredSubreddit = null) {
    if (preferredSubreddit) {
        try {
            const customUrl = `${MEME_API.BASE}/${encodeURIComponent(preferredSubreddit)}`;
            const json = await fetchJSON(customUrl);
            if (json && json.url && !json.nsfw) {
                return {
                    meme: {
                        title: json.title || `${preferredSubreddit} Meme`,
                        imageUrl: json.url,
                        source: json.postLink || 'https://reddit.com',
                        subreddit: json.subreddit || preferredSubreddit,
                        author: json.author || 'Unknown',
                        upvotes: json.ups || 0,
                        nsfw: false
                    },
                    apiName: `Meme API (${preferredSubreddit})`,
                    allExhausted: false
                };
            }
        } catch (err) {
            console.warn(`[Meme] Custom subreddit "${preferredSubreddit}" failed (${err.message}), falling back to API pool...`);
        }
    }

    for (const api of MEME_APIS) {
        if (isApiInCooldown(api.name)) {
            continue;
        }

        try {
            const meme = await api.fetch();
            if (meme && meme.imageUrl && !meme.nsfw) {
                recordApiSuccess(api.name);
                return { meme, apiName: api.name, allExhausted: false };
            }
            recordApiFailure(api.name);
        } catch (err) {
            recordApiFailure(api.name);
            console.warn(`[Meme] API "${api.name}" reached limit or encountered an error (${err.message}). Shifting to next free API...`);
        }
    }

    return { meme: null, apiName: null, allExhausted: true };
}

module.exports = {
    fetchJSON,
    isApiInCooldown,
    recordApiFailure,
    recordApiSuccess,
    fetchMemeWithFailover
};
