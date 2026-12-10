const {
    YOUTUBE_NOTIFICATION_CHANNEL_ID,
    MONITORED_CHANNELS,
    hasSeenVideo,
    getLastVideoId,
    markVideoAsSeen,
    isCheckRunning
} = require('./YouTubeConstants');
const { getChannelLatestVideo } = require('./YouTubeHelpers');
const { buildNotificationPayload } = require('./YouTubeViewBuilders');

async function checkYouTubeUpdates(client, options = { forcePostFirst: false }) {
    if (isCheckRunning) return;
    isCheckRunning = true;

    try {
        const destChannel = client.channels.cache.get(YOUTUBE_NOTIFICATION_CHANNEL_ID) 
            || await client.channels.fetch(YOUTUBE_NOTIFICATION_CHANNEL_ID).catch(() => null);
        if (!destChannel) return;

        await Promise.allSettled(
            MONITORED_CHANNELS.map(async (channel) => {
                if (!channel.channelId || !channel.handle) return;
                try {
                    const latestVideo = await getChannelLatestVideo(channel);
                    if (!latestVideo || !latestVideo.videoId) return;

                    const videoId = latestVideo.videoId;

                    if (hasSeenVideo(videoId)) {
                        return;
                    }

                    const lastKnownVideoId = getLastVideoId(channel.channelId);

                    if (!lastKnownVideoId) {
                        await markVideoAsSeen(channel.channelId, videoId, channel.name);

                        if (!options.forcePostFirst) {
                            return;
                        }
                    }

                    console.log(`[YouTube] Instant drop detected from ${channel.name}: "${latestVideo.title}" (${videoId})`);

                    await markVideoAsSeen(channel.channelId, videoId, channel.name);

                    const payload = buildNotificationPayload(channel, latestVideo);
                    await destChannel.send(payload);
                } catch (err) {
                    console.error(`[YouTube] Error checking ${channel.name}:`, err.message);
                }
            })
        );
    } catch (err) {
        console.error('[YouTube] Error in checkYouTubeUpdates cycle:', err);
    } finally {
        isCheckRunning = false;
    }
}

function startRapidPolling(client) {
    const { POLL_INTERVAL_MS } = require('./YouTubeConstants');
    async function loop() {
        try {
            await checkYouTubeUpdates(client);
        } catch (err) {
            console.error('[YouTube] Poll loop error:', err);
        } finally {
            setTimeout(loop, POLL_INTERVAL_MS);
        }
    }

    loop();
}

module.exports = {
    checkYouTubeUpdates,
    startRapidPolling
};
