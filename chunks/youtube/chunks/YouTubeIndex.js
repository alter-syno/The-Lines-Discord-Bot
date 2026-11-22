const { setupYouTubeNotification } = require('./YouTubeSetup');
const { checkYouTubeUpdates, startRapidPolling } = require('./YouTubeLogic');
const { getChannelLatestVideo } = require('./YouTubeHelpers');
const { buildNotificationPayload } = require('./YouTubeViewBuilders');
const { MONITORED_CHANNELS, YOUTUBE_NOTIFICATION_CHANNEL_ID, VIEWER_ROLE_ID } = require('./YouTubeConstants');

module.exports = {
    setupYouTubeNotification,
    checkYouTubeUpdates,
    getChannelLatestVideo,
    buildNotificationPayload,
    MONITORED_CHANNELS,
    YOUTUBE_NOTIFICATION_CHANNEL_ID,
    VIEWER_ROLE_ID
};
