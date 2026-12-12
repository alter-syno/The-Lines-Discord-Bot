const {
    AudioPlayerStatus,
    createAudioResource,
    radioData,
    RADIO_URL,
    RADIO_CHANNEL_ID,
    https,
    http
} = require('./RadioConstants');
const {
    getMixStreamUrl,
    pickNextMix
} = require('./RadioCatalog');

let panelRefreshCallback = null;

function setPanelRefreshCallback(cb) {
    panelRefreshCallback = cb;
}

function cleanupFfmpeg() {
    if (radioData.ffmpegProcess) {
        try {
            radioData.ffmpegProcess.kill('SIGKILL');
        } catch {
            // ignore
        }
        radioData.ffmpegProcess = null;
    }
}

async function refreshDiscordPanel() {
    if (typeof panelRefreshCallback === 'function') {
        try {
            await panelRefreshCallback();
            return;
        } catch {
            // ignore
        }
    }
    const client = require('./RadioConstants').botClient;
    if (!client || !RADIO_CHANNEL_ID) return;
    try {
        const {
            createRadioEmbed,
            createChannelSelectRow,
            createRadioRow
        } = require('./RadioViewBuilders');
        const radioChannel = await client.channels.fetch(RADIO_CHANNEL_ID).catch(() => null);
        if (!radioChannel) return;
        const messages = await radioChannel.messages.fetch({ limit: 10 }).catch(() => null);
        const radioMessage = messages?.find(
            (m) => m.author.id === client.user.id && m.embeds[0]?.data.title === '🎵 Radio Player'
        );
        if (radioMessage) {
            await radioMessage.edit({
                embeds: [createRadioEmbed()],
                components: [createChannelSelectRow(), createRadioRow()]
            });
        }
    } catch {
        // ignore panel refresh errors
    }
}

function setupPlayerListeners() {
    if (!radioData.player) return;

    radioData.player.on(AudioPlayerStatus.Playing, () => {
        console.log('[Radio] Audio player is now playing');
    });

    radioData.player.on(AudioPlayerStatus.Idle, () => {
        console.log('[Radio] Audio player is idle');
        cleanupFfmpeg();
        if (radioData.isLooping && radioData.isPlaying) {
            console.log('[Radio] Advancing to next mix...');
            setTimeout(() => startPlaying(), 500);
        } else {
            radioData.isPlaying = false;
            refreshDiscordPanel();
        }
    });

    radioData.player.on(AudioPlayerStatus.Buffering, () => {
        console.log('[Radio] Audio player is buffering');
    });

    radioData.player.on('error', (error) => {
        console.error('[Radio] Audio player error:', error);
        cleanupFfmpeg();
        if (radioData.isLooping && radioData.isPlaying) {
            setTimeout(() => startPlaying(), 1500);
        }
    });
}

function playHttpAudioUrl(url, onFailure) {
    const fetchModule = url.startsWith('https://') ? https : http;
    fetchModule
        .get(url, (response) => {
            if (
                response.statusCode >= 300 &&
                response.statusCode < 400 &&
                response.headers.location
            ) {
                playHttpAudioUrl(response.headers.location, onFailure);
                return;
            }
            if (response.statusCode !== 200 && response.statusCode !== 206) {
                console.error('[Radio] Stream returned status:', response.statusCode, url);
                if (onFailure) onFailure();
                else radioData.isPlaying = false;
                return;
            }
            const resource = createAudioResource(response);
            radioData.player.play(resource);
            radioData.isPlaying = true;
            refreshDiscordPanel();
        })
        .on('error', (err) => {
            console.error('[Radio] Error fetching audio stream:', err.message);
            if (onFailure) onFailure();
            else radioData.isPlaying = false;
        });
}

function playFallbackStream() {
    if (!RADIO_URL) {
        radioData.isPlaying = false;
        return;
    }
    if (RADIO_URL.startsWith('http://') || RADIO_URL.startsWith('https://')) {
        playHttpAudioUrl(RADIO_URL);
    } else {
        const { createReadStream } = require('fs');
        const resource = createAudioResource(createReadStream(RADIO_URL));
        radioData.player.play(resource);
        radioData.isPlaying = true;
    }
}

async function startPlaying() {
    try {
        cleanupFfmpeg();

        const selectedSlug = radioData.activeChannelSlug || 'live';
        const lastId = radioData.currentTrack ? radioData.currentTrack.id : null;
        const mix = await pickNextMix(selectedSlug, lastId);

        if (mix && mix.id) {
            radioData.currentTrack = mix;
            radioData.currentPositionSeconds = 0;
            const streamUrl = getMixStreamUrl(mix.id);
            console.log(`[Radio] Streaming audio-only mix: "${mix.title}" -> ${streamUrl}`);

            playHttpAudioUrl(streamUrl, () => {
                console.log('[Radio] Falling back to default RADIO_URL audio stream');
                playFallbackStream();
                refreshDiscordPanel();
            });
            return;
        }

        console.log('[Radio] Falling back to default RADIO_URL audio stream');
        playFallbackStream();
        refreshDiscordPanel();
    } catch (error) {
        console.error('[Radio] Error playing radio:', error);
        radioData.isPlaying = false;
        refreshDiscordPanel();
    }
}

module.exports = {
    setupPlayerListeners,
    startPlaying,
    cleanupFfmpeg,
    setPanelRefreshCallback
};
