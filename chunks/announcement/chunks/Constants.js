const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require('discord.js');
const { createAnnouncement } = require('../../database/controllers/AnnouncementController');
const {
    ANNOUNCE_COMMAND_CHANNEL_ID,
    ADMIN_ANNOUNCE_CHANNEL_ID,
    ANNOUNCEMENT_CHANNELS
} = require('../../data/channels');
const { PING_ROLE_ID } = require('../../data/roles');

const ALLOWED_COMMAND_CHANNELS = [ANNOUNCE_COMMAND_CHANNEL_ID, ADMIN_ANNOUNCE_CHANNEL_ID];

const authorInitialAttachments = new Map();
const pendingAnnouncements = new Map();
const activeUploadCollectors = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    createAnnouncement,
    ANNOUNCE_COMMAND_CHANNEL_ID,
    ADMIN_ANNOUNCE_CHANNEL_ID,
    ALLOWED_COMMAND_CHANNELS,
    PING_ROLE_ID,
    ANNOUNCEMENT_CHANNELS,
    authorInitialAttachments,
    pendingAnnouncements,
    activeUploadCollectors
};
