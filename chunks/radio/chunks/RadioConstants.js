const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} = require('discord.js');
const {
    joinVoiceChannel,
    getVoiceConnection,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    NoSubscriberBehavior,
    entersState,
    VoiceConnectionStatus,
    StreamType
} = require('@discordjs/voice');
const ffmpeg = require('ffmpeg-static');
if (ffmpeg) process.env.FFMPEG_PATH = ffmpeg;
const https = require('https');
const http = require('http');
const { createReadStream } = require('fs');
const { isChannelDisabled } = require('../../channels/ChannelConfig');
const { safeReply, safeUpdate } = require('../../utils/DiscordAck');
const {
    RADIO_CHANNEL_ID,
    VOICE_CHANNEL_ID
} = require('../../data/channels');
const { RADIO_API } = require('../../api/api');

const RADIO_URL = process.env.RADIO_URL || RADIO_API.DEFAULT_URL;

const radioData = {
    isPlaying: false,
    isLooping: true,
    activeChannelSlug: 'live',
    activeChannelName: 'The Lines Radio (24/7)',
    currentTrack: null,
    currentPositionSeconds: 0,
    ffmpegProcess: null,
    lastAction: null,
    lastUser: null,
    connection: null,
    player: null,
    isConnecting: false,
    connectionTimeout: null
};

let botClient = null;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    joinVoiceChannel,
    getVoiceConnection,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    NoSubscriberBehavior,
    entersState,
    VoiceConnectionStatus,
    StreamType,
    ffmpeg,
    https,
    http,
    createReadStream,
    isChannelDisabled,
    safeReply,
    safeUpdate,
    RADIO_CHANNEL_ID,
    VOICE_CHANNEL_ID,
    RADIO_URL,
    radioData,
    botClient
};
