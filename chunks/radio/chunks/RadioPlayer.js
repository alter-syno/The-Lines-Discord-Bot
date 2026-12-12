const { spawn } = require('child_process');
const {
    AudioPlayerStatus,
    createAudioResource,
    StreamType,
    ffmpeg,
    radioData,
    RADIO_URL,
    RADIO_CHANNEL_ID,
    https,
    http
} = require('./RadioConstants');
const {
    computeRadioState,
    getChannelRadioCatalog,
    resolveYouTubeAudioStreamUrl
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
            console.log('[Radio] Advancing to next live synced track...');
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

function playFallbackStream() {
    if (!RADIO_URL) {
        radioData.isPlaying = false;
        return;
    }
    if (RADIO_URL.startsWith('http://') || RADIO_URL.startsWith('https://')) {
        const fetchModule = RADIO_URL.startsWith('https://') ? https : http;
        fetchModule.get(RADIO_URL, (response) => {
            if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                const redirectModule = response.headers.location.startsWith('https://') ? https : http;
                redirectModule.get(response.headers.location, (redirectedResponse) => {
                    const resource = createAudioResource(redirectedResponse);
                    radioData.player.play(resource);
                    radioData.isPlaying = true;
                }).on('error', () => {
                    radioData.isPlaying = false;
                });
                return;
            }
            if (response.statusCode !== 200) {
                radioData.isPlaying = false;
                return;
            }
            const resource = createAudioResource(response);
            radioData.player.play(resource);
            radioData.isPlaying = true;
        }).on('error', () => {
            radioData.isPlaying = false;
        });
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

        const slug = radioData.activeChannelSlug || 'linenation';
        const catalog = await getChannelRadioCatalog(slug);

        if (catalog.channel) {
            radioData.activeChannelSlug = catalog.channel.slug;
            radioData.activeChannelName = catalog.channel.name;
        }

        if (catalog.tracks && catalog.tracks.length > 0) {
            const state = computeRadioState(
                catalog.tracks,
                Date.now() + (catalog.serverClockOffsetMs || 0)
            );
            radioData.currentTrack = state.track;
            radioData.currentPositionSeconds = state.positionSeconds;

            if (state.track && state.track.videoId && ffmpeg) {
                let targetTrack = state.track;
                let seekSec = Math.max(0, Math.floor(state.positionSeconds));
                let audioUrl = await resolveYouTubeAudioStreamUrl(targetTrack.videoId);

                // If current synced track failed to resolve, try up to 2 next tracks before falling back
                if (!audioUrl && catalog.tracks.length > 1) {
                    for (let offset = 1; offset <= Math.min(2, catalog.tracks.length - 1); offset++) {
                        const altTrack = catalog.tracks[(state.trackIndex + offset) % catalog.tracks.length];
                        if (!altTrack || !altTrack.videoId) continue;
                        const altUrl = await resolveYouTubeAudioStreamUrl(altTrack.videoId);
                        if (altUrl) {
                            targetTrack = altTrack;
                            seekSec = 0;
                            audioUrl = altUrl;
                            radioData.currentTrack = altTrack;
                            radioData.currentPositionSeconds = 0;
                            break;
                        }
                    }
                }

                if (audioUrl) {
                    console.log(
                        `[Radio] Playing audio-only: [${radioData.activeChannelName}] "${targetTrack.title}" @ ${seekSec}s`
                    );

                    const ffArgs = [
                        '-reconnect',
                        '1',
                        '-reconnect_streamed',
                        '1',
                        '-reconnect_delay_max',
                        '5'
                    ];
                    if (seekSec > 0) {
                        ffArgs.push('-ss', String(seekSec));
                    }
                    ffArgs.push(
                        '-i',
                        audioUrl,
                        '-vn',
                        '-acodec',
                        'pcm_s16le',
                        '-f',
                        's16le',
                        '-ar',
                        '48000',
                        '-ac',
                        '2',
                        'pipe:1'
                    );

                    const proc = spawn(ffmpeg, ffArgs, {
                        stdio: ['ignore', 'pipe', 'pipe']
                    });

                    radioData.ffmpegProcess = proc;
                    proc.stderr?.on('data', (chunk) => {
                        const line = chunk.toString('utf8').trim();
                        if (line.toLowerCase().includes('error')) {
                            console.warn('[Radio FFmpeg]', line);
                        }
                    });
                    proc.on('error', (err) => {
                        console.error('[Radio] FFmpeg spawn error:', err);
                    });

                    const resource = createAudioResource(proc.stdout, {
                        inputType: StreamType.Raw
                    });
                    radioData.player.play(resource);
                    radioData.isPlaying = true;
                    refreshDiscordPanel();
                    return;
                }
            }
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
