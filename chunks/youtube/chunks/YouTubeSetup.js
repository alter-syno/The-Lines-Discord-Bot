const {
    YOUTUBE_NOTIFICATION_CHANNEL_ID,
    MONITORED_CHANNELS,
    isTrackerInitialized,
    setTrackerInitialized,
    PermissionFlagsBits,
    startWorker,
    onNewVideo,
    storeUpload,
    markAsNotified
} = require('./YouTubeConstants');
const { buildNotificationPayload } = require('./YouTubeViewBuilders');
const { checkYouTubeUpdates, startRapidPolling } = require('./YouTubeLogic');
const { getChannelLatestVideo } = require('./YouTubeHelpers');
const { fetchChannelAvatar } = require('./YouTubeFeedService');

function setupYouTubeNotification(client) {
    const startTracker = async () => {
        if (isTrackerInitialized) return;
        setTrackerInitialized(true);

        startWorker();

        onNewVideo(async ({ channel, video }) => {
            try {
                const destChannel = client.channels.cache.get(YOUTUBE_NOTIFICATION_CHANNEL_ID) 
                    || await client.channels.fetch(YOUTUBE_NOTIFICATION_CHANNEL_ID).catch(() => null);

                if (!destChannel) {
                    console.warn(`[YouTube Notification] Notification channel ${YOUTUBE_NOTIFICATION_CHANNEL_ID} not accessible.`);
                    return;
                }

                storeUpload({ channel, video, source: 'main' }).catch(() => {});

                console.log(`[YouTube Notification] Dispatching alert to Discord for ${channel.name}: "${video.title}"`);
                const liveAvatar = await fetchChannelAvatar(channel).catch(() => channel.avatar);
                const payload = buildNotificationPayload({ ...channel, avatar: liveAvatar || channel.avatar }, video);
                await destChannel.send(payload);

                markAsNotified(video.videoId).catch(() => {});
            } catch (err) {
                console.error(`[YouTube Notification] Failed to post alert for ${channel?.name}:`, err.message);
            }
        });

        console.log(`[YouTube] Notification service registered via dedicated background worker (${MONITORED_CHANNELS.length} channels monitored off-thread).`);
    };

    if (client.isReady()) {
        startTracker();
    } else {
        client.once('clientReady', startTracker);
    }

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;

        const content = message.content.trim().toLowerCase();
        const isTestCmd = content === '/testyoutube' || content === '!testyoutube' || content.startsWith('/testyt') || content.startsWith('!testyt');

        if (!isTestCmd) return;

        if (!message.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
            return message.reply({ content: '❌ Only Administrators can test YouTube notifications.' }).catch(() => {});
        }

        const args = message.content.trim().split(/\s+/).slice(1).join(' ').toLowerCase();
        let targetChannel = MONITORED_CHANNELS.find(c => c.name.toLowerCase().includes(args) || c.handle.toLowerCase().includes(args));
        if (!targetChannel) {
            targetChannel = MONITORED_CHANNELS.find(c => c.handle.toLowerCase() === 'alltrapvacay') || MONITORED_CHANNELS[0];
        }

        const statusMsg = await message.reply(`🔍 [Worker] Fetching latest video for **${targetChannel.name}**...`).catch(() => null);

        let latest = null;
        try {
            const { testChannel } = require('./YouTubeConstants');
            latest = await testChannel(targetChannel);
        } catch (workerErr) {
            console.warn('[YouTube Test] Worker fetch fallback to direct fetch:', workerErr.message);
            latest = await getChannelLatestVideo(targetChannel);
        }

        if (!latest) {
            return statusMsg?.edit(`❌ No videos found for **${targetChannel.name}**.`).catch(() => {});
        }

        const liveAvatar = await fetchChannelAvatar(targetChannel).catch(() => targetChannel.avatar);
        const payload = buildNotificationPayload({ ...targetChannel, avatar: liveAvatar || targetChannel.avatar }, latest);
        const destChannel = client.channels.cache.get(YOUTUBE_NOTIFICATION_CHANNEL_ID) 
            || await client.channels.fetch(YOUTUBE_NOTIFICATION_CHANNEL_ID).catch(() => null);

        if (!destChannel) {
            return statusMsg?.edit(`❌ Notification channel <#${YOUTUBE_NOTIFICATION_CHANNEL_ID}> not found.`).catch(() => {});
        }

        await destChannel.send(payload);
        if (statusMsg) {
            await statusMsg.edit(`✅ Test notification for **${targetChannel.name}** sent to <#${YOUTUBE_NOTIFICATION_CHANNEL_ID}>!`).catch(() => {});
        }
    });
}

module.exports = {
    setupYouTubeNotification
};
