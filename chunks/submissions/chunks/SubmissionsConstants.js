const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    StringSelectMenuBuilder
} = require('discord.js');
const { sendSubmissionEmail } = require('../../email/EmailFunction');
const {
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate
} = require('../../utils/DiscordAck');
const {
    createSubmission,
    attachReviewMessage,
    approveSubmission,
    disapproveSubmission
} = require('../../database/controllers/SubmissionController');
const { checkUserInServer, convinceUserToJoinServer } = require('../DMSubmissions');
const {
    TICKET_CHANNEL_ID,
    REVIEW_CHANNEL_ID,
    ADMIN_NOTIFICATION_CHANNEL_ID
} = require('../../data/channels');
const { CHANNEL_OWNER_MAP } = require('../../data/users');
const { MONITORED_CHANNELS } = require('../../data/youtube');

const submissionData = new Map();

const UPLOAD_CHANNELS = MONITORED_CHANNELS;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    StringSelectMenuBuilder,
    sendSubmissionEmail,
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate,
    createSubmission,
    attachReviewMessage,
    approveSubmission,
    disapproveSubmission,
    checkUserInServer,
    convinceUserToJoinServer,
    TICKET_CHANNEL_ID,
    REVIEW_CHANNEL_ID,
    ADMIN_NOTIFICATION_CHANNEL_ID,
    submissionData,
    UPLOAD_CHANNELS,
    CHANNEL_OWNER_MAP
};
