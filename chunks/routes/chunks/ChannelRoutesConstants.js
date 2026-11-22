const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ChannelType,
    PermissionFlagsBits
} = require('discord.js');
const {
    deferEphemeral,
    deferUpdate,
    safeReply
} = require('../../utils/DiscordAck');
const {
    setUserPreferences,
    getUserPreferences,
    removeUserPreferences,
    resetAllUserPreferences,
    saveChannelRoutesConfig,
    getChannelRoutesConfig
} = require('../../database/controllers/ChannelRoutesController');
const {
    CHANNEL_CONFIG_ID,
    PROTECTED_CATEGORY_IDS,
    PROTECTED_CHANNEL_IDS
} = require('../../data/channels');

const EMBED_COLOR = 0x2b2d31;

const PROTECTED_CATEGORY_IDS_SET = new Set(PROTECTED_CATEGORY_IDS);
const PROTECTED_CHANNEL_IDS_SET = new Set([...PROTECTED_CHANNEL_IDS, CHANNEL_CONFIG_ID]);

const userSelectionState = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ChannelType,
    PermissionFlagsBits,
    deferEphemeral,
    deferUpdate,
    safeReply,
    setUserPreferences,
    getUserPreferences,
    removeUserPreferences,
    resetAllUserPreferences,
    saveChannelRoutesConfig,
    getChannelRoutesConfig,
    CHANNEL_CONFIG_ID,
    EMBED_COLOR,
    PROTECTED_CATEGORY_IDS: PROTECTED_CATEGORY_IDS_SET,
    PROTECTED_CHANNEL_IDS: PROTECTED_CHANNEL_IDS_SET,
    userSelectionState
};