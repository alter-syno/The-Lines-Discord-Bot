const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} = require('discord.js');
const Submission = require('../../database/models/Submission');
const { getReviewedSubmissions } = require('../../database/controllers/SubmissionController');

const SUBMISSION_LOG_CHANNEL_ID = '1573418008502870117';
const COLOR_APPROVED = 0x57f287;
const COLOR_DISAPPROVED = 0xed4245;
const COLOR_HUB = 0x5865f2;

let isRefreshing = false;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    Submission,
    getReviewedSubmissions,
    SUBMISSION_LOG_CHANNEL_ID,
    COLOR_APPROVED,
    COLOR_DISAPPROVED,
    COLOR_HUB,
    isRefreshing
};
