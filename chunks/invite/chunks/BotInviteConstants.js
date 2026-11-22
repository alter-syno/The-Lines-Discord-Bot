const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits
} = require('discord.js');
const {
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate,
    safeFollowUp
} = require('../../utils/DiscordAck');
const { saveInviteOwner } = require('../../database/controllers/InviteController');
const { registerInviteInCache } = require('../../invite/Invite');
const {
    ADMIN_CHANNEL_ID,
    AUDIT_LOG_CHANNEL_ID,
    WELCOME_LANDING_CHANNEL_ID
} = require('../../data/channels');
const { ALLOWED_STAFF_ROLES } = require('../../data/roles');

const ADMIN_COMMAND_CHANNEL_ID = ADMIN_CHANNEL_ID;

const inviteSessions = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits,
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate,
    safeFollowUp,
    saveInviteOwner,
    registerInviteInCache,
    ADMIN_COMMAND_CHANNEL_ID,
    AUDIT_LOG_CHANNEL_ID,
    WELCOME_LANDING_CHANNEL_ID,
    ALLOWED_STAFF_ROLES,
    inviteSessions
};
