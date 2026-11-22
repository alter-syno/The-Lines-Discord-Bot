const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} = require('discord.js');
const https = require('https');
const {
    initYouTubeTracker,
    hasSeenVideo,
    getLastVideoId,
    markVideoAsSeen
} = require('../../database/controllers/YouTubeTrackerController');
const {
    storeUpload,
    markAsNotified
} = require('../../database/controllers/YouTubeUploadController');
const {
    startWorker,
    onNewVideo,
    testChannel
} = require('../../worker');
const { YOUTUBE_NOTIFICATION_CHANNEL_ID } = require('../../data/channels');
const { PING_ROLE_ID } = require('../../data/roles');
const { MONITORED_CHANNELS } = require('../../data/youtube');

const VIEWER_ROLE_ID = PING_ROLE_ID;
const POLL_INTERVAL_MS = 30 * 1000;
const YOUTUBE_EMBED_COLOR = 0xFF0000;
const HTTP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let isTrackerInitialized = false;
let isCheckRunning = false;

const setTrackerInitialized = (value) => {
    isTrackerInitialized = value;
};

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    https,
    initYouTubeTracker,
    hasSeenVideo,
    getLastVideoId,
    markVideoAsSeen,
    storeUpload,
    markAsNotified,
    startWorker,
    onNewVideo,
    testChannel,
    YOUTUBE_NOTIFICATION_CHANNEL_ID,
    VIEWER_ROLE_ID,
    POLL_INTERVAL_MS,
    YOUTUBE_EMBED_COLOR,
    HTTP_USER_AGENT,
    MONITORED_CHANNELS,
    isTrackerInitialized,
    isCheckRunning,
    setTrackerInitialized
};
