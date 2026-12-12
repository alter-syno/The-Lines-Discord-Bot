const { request } = require('undici');

const LIVE_SERVER_URL = (
    process.env.LIVE_SERVER_URL || 'https://the-liens-youtube-live-24-7.onrender.com'
).replace(/\/$/, '');

const FALLBACK_MIXES = [
    { id: '4q2RH5-HBRE', title: 'Velvet Drift | Late Night Chillwave Mix' },
    { id: 'h2cFe60ZYcE', title: 'Caliber Echoes | Heavy Sub Finale Mix' },
    { id: '01SR6phvOsM', title: 'Voltage Pulse | Midnight Bass Flips' },
    { id: 'C5YDa8N2EFk', title: 'Neon Horizon | Sunset Party Remixes' },
    { id: 'eaM9tST8Xuc', title: 'Frostwave Sessions | Deep Chill House' },
    { id: 'ZM77Q7gZscg', title: 'Midnight Coco | Electronic Groove' },
    { id: 'Z80Z_PHJbYg', title: 'Line Nation & Lownly. : Best Lo-Fi Mix' },
    { id: 'f3k1ubMjaMQ', title: 'Line Nation: 2019 Best Trap Music' },
    { id: 'FQUH81MqfX8', title: 'Line Nation: Hardwave mix 2020' },
    { id: 'S_DARxz63_k', title: 'Line Nation: Quarantine Mix' },
    { id: 'lmt-yVdgpzo', title: 'Starlight Countdown | New Year Electronic Mix' },
    { id: 'WFL__hxlfWw', title: 'Ironclad Clash | Heavyweight Trap & Bass' },
    { id: 'ABK8vXDeimY', title: 'Skyline Rave | Festival Bounce Mix' },
    { id: 'ObIdQa8waAU', title: 'Pixel Overdrive | Late Night Gaming EDM' },
    { id: 'dWY1x_6VLrw', title: 'Thundervault | Legacy Sub-Bass Mix' }
];

let cachedMixes = [...FALLBACK_MIXES];
let lastFetchAt = 0;

async function fetchLiveServerMixes(force = false) {
    if (!force && Date.now() - lastFetchAt < 60_000 && cachedMixes.length > 0) {
        return { mixes: cachedMixes, currentTrack: null, nextTrack: null };
    }

    try {
        const res = await request(`${LIVE_SERVER_URL}/api/radio/mixes`, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            headersTimeout: 10000,
            bodyTimeout: 10000
        });
        if (res.statusCode === 200) {
            const data = await res.body.json();
            if (data && data.status === 'ok' && Array.isArray(data.mixes) && data.mixes.length > 0) {
                cachedMixes = data.mixes;
                lastFetchAt = Date.now();
                return {
                    mixes: data.mixes,
                    currentTrack: data.currentTrack || null,
                    nextTrack: data.nextTrack || null
                };
            }
        }
    } catch (err) {
        console.warn('[RadioCatalog] Could not reach live-server, using cached mix list:', err.message);
    }

    return { mixes: cachedMixes, currentTrack: null, nextTrack: null };
}

function getCachedMixes() {
    return cachedMixes;
}

function getMixStreamUrl(mixId) {
    return `${LIVE_SERVER_URL}/api/radio/mix/${encodeURIComponent(mixId)}`;
}

async function pickNextMix(selectedId = 'live', lastPlayedId = null) {
    const { mixes, currentTrack } = await fetchLiveServerMixes(selectedId === 'live');
    if (selectedId && selectedId !== 'live') {
        const chosen = mixes.find((m) => m.id === selectedId);
        if (chosen) return chosen;
    }

    if (selectedId === 'live' && currentTrack && currentTrack.id && currentTrack.id !== lastPlayedId) {
        return currentTrack;
    }

    const pool = mixes.filter((m) => m.id !== lastPlayedId);
    const list = pool.length > 0 ? pool : mixes;
    return list[Math.floor(Math.random() * list.length)] || FALLBACK_MIXES[0];
}

module.exports = {
    LIVE_SERVER_URL,
    fetchLiveServerMixes,
    getCachedMixes,
    getMixStreamUrl,
    pickNextMix
};
