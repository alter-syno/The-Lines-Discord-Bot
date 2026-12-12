const {
    joinVoiceChannel,
    getVoiceConnection,
    VoiceConnectionStatus,
    entersState,
    radioData,
    VOICE_CHANNEL_ID,
    botClient
} = require('./RadioConstants');
const { startPlaying, cleanupFfmpeg } = require('./RadioPlayer');

function playRadio(client = botClient) {
    console.log('[Radio] playRadio called');

    if (radioData.isConnecting) {
        console.log('[Radio] Already connecting, ignoring duplicate call');
        return;
    }

    if (!radioData.connection) {
        radioData.isConnecting = true;

        if (!client) {
            console.error('[Radio] Discord client not provided to playRadio');
            radioData.isConnecting = false;
            return;
        }

        client.channels.fetch(VOICE_CHANNEL_ID).then(async (voiceChannel) => {
            if (!voiceChannel) {
                console.error('[Radio] Voice channel not found:', VOICE_CHANNEL_ID);
                radioData.isConnecting = false;
                return;
            }

            console.log('[Radio] Voice channel found:', voiceChannel.name);
            console.log('[Radio] Joining voice channel:', VOICE_CHANNEL_ID);

            try {
                const existingConnection = getVoiceConnection(voiceChannel.guild.id);
                if (existingConnection) {
                    console.log('[Radio] Destroying orphaned voice connection');
                    existingConnection.destroy();
                }

                const originalAdapterCreator = voiceChannel.guild.voiceAdapterCreator;
                const adapterCreator = (methods) => {
                    const adapter = originalAdapterCreator(methods);
                    return adapter;
                };

                radioData.connection = joinVoiceChannel({
                    channelId: VOICE_CHANNEL_ID,
                    guildId: voiceChannel.guild.id,
                    adapterCreator: adapterCreator,
                    selfDeaf: true,
                    selfMute: false,
                    debug: true
                });

                console.log('[Radio] Voice connection object created, initial state:', radioData.connection.state.status);

                radioData.connection.on('stateChange', (oldState, newState) => {
                    console.log(`[Radio] Voice connection state: ${oldState.status} -> ${newState.status}`);
                });

                radioData.connection.on('error', (error) => {
                    console.error('[Radio] Voice connection error:', error);
                    radioData.isConnecting = false;
                });

                radioData.connection.on(VoiceConnectionStatus.Disconnected, async () => {
                    console.log('[Radio] Voice connection disconnected, attempting recovery...');
                    try {
                        await Promise.race([
                            entersState(radioData.connection, VoiceConnectionStatus.Signalling, 5_000),
                            entersState(radioData.connection, VoiceConnectionStatus.Connecting, 5_000),
                        ]);
                        console.log('[Radio] Voice connection reconnecting...');
                    } catch (error) {
                        console.log('[Radio] Voice connection destroyed after failed reconnect');
                        if (radioData.connection) {
                            radioData.connection.destroy();
                            radioData.connection = null;
                        }
                        radioData.isConnecting = false;
                        radioData.isPlaying = false;
                    }
                });

                try {
                    await entersState(radioData.connection, VoiceConnectionStatus.Ready, 30_000);
                    console.log('[Radio] Voice connection is READY - subscribing player');
                    radioData.connection.subscribe(radioData.player);
                    radioData.isConnecting = false;
                    startPlaying();
                } catch (error) {
                    console.error('[Radio] Voice connection failed to become ready within 30s:', error);
                    if (radioData.connection) {
                        radioData.connection.destroy();
                        radioData.connection = null;
                    }
                    radioData.isConnecting = false;
                }
            } catch (error) {
                console.error('[Radio] Error creating voice connection:', error);
                radioData.isConnecting = false;
            }
        }).catch((error) => {
            console.error('[Radio] Error fetching voice channel:', error);
            radioData.isConnecting = false;
        });
    } else if (radioData.connection.state.status === VoiceConnectionStatus.Ready) {
        console.log('[Radio] Connection already ready, starting to play');
        startPlaying();
    } else {
        console.log('[Radio] Connection not ready yet, current status:', radioData.connection.state.status);
    }
}

function stopRadio() {
    cleanupFfmpeg();
    if (radioData.player) {
        radioData.player.stop();
    }
    radioData.isPlaying = false;
    radioData.currentTrack = null;
    radioData.currentPositionSeconds = 0;
    if (radioData.connection) {
        radioData.connection.destroy();
        radioData.connection = null;
    }
}

module.exports = {
    playRadio,
    stopRadio
};
