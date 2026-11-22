const {
    AudioPlayerStatus,
    createAudioResource,
    radioData,
    RADIO_URL,
    https,
    http
} = require('./RadioConstants');

function setupPlayerListeners() {
    if (!radioData.player) return;

    radioData.player.on(AudioPlayerStatus.Playing, () => {
        console.log('[Radio] Audio player is now playing');
    });

    radioData.player.on(AudioPlayerStatus.Idle, () => {
        console.log('[Radio] Audio player is idle');
        if (radioData.isLooping && radioData.isPlaying) {
            console.log('[Radio] Looping track...');
            setTimeout(() => startPlaying(), 1000);
        }
    });

    radioData.player.on(AudioPlayerStatus.Buffering, () => {
        console.log('[Radio] Audio player is buffering');
    });

    radioData.player.on('error', (error) => {
        console.error('[Radio] Audio player error:', error);
    });
}

function startPlaying() {
    try {
        console.log('[Radio] Creating audio resource from:', RADIO_URL);
        console.log('[Radio] FFmpeg path:', require('ffmpeg-static'));

        if (RADIO_URL.startsWith('http://') || RADIO_URL.startsWith('https://')) {
            const fetchModule = RADIO_URL.startsWith('https://') ? https : http;

            fetchModule.get(RADIO_URL, (response) => {
                if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                    console.log('[Radio] Following redirect to:', response.headers.location);
                    const redirectModule = response.headers.location.startsWith('https://') ? https : http;
                    redirectModule.get(response.headers.location, (redirectedResponse) => {
                        console.log('[Radio] Stream response status:', redirectedResponse.statusCode);
                        console.log('[Radio] Content-Type:', redirectedResponse.headers['content-type']);
                        console.log('[Radio] Content-Length:', redirectedResponse.headers['content-length']);
                        const resource = createAudioResource(redirectedResponse);
                        radioData.player.play(resource);
                        radioData.isPlaying = true;
                        console.log('[Radio] Playing radio stream (redirected)');
                    }).on('error', (error) => {
                        console.error('[Radio] Error fetching redirected audio stream:', error);
                        radioData.isPlaying = false;
                    });
                    return;
                }

                console.log('[Radio] Stream response status:', response.statusCode);
                console.log('[Radio] Content-Type:', response.headers['content-type']);
                console.log('[Radio] Content-Length:', response.headers['content-length']);

                if (response.statusCode !== 200) {
                    console.error('[Radio] Failed to fetch audio, status:', response.statusCode);
                    radioData.isPlaying = false;
                    return;
                }

                const resource = createAudioResource(response);
                radioData.player.play(resource);
                radioData.isPlaying = true;
                console.log('[Radio] Playing radio stream');
            }).on('error', (error) => {
                console.error('[Radio] Error fetching audio stream:', error);
                radioData.isPlaying = false;
            });
        } else {
            const { createReadStream } = require('fs');
            const resource = createAudioResource(createReadStream(RADIO_URL));
            radioData.player.play(resource);
            radioData.isPlaying = true;
            console.log('[Radio] Playing radio from local file:', RADIO_URL);
        }
    } catch (error) {
        console.error('[Radio] Error playing radio:', error);
        radioData.isPlaying = false;
    }
}

module.exports = {
    setupPlayerListeners,
    startPlaying
};
