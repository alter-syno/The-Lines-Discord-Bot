const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const path = require('path');
const {
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate
} = require('../../utils/DiscordAck');
const {
    isUserVerified,
    setVerificationStatus
} = require('../../database/controllers/VerificationController');
const { checkUserRestricted } = require('../../database/controllers/ModerationController');

const serverInfo = require(path.join(__dirname, '../../../static/ServerDecription.json'));
const {
    VERIFY_CHANNEL_ID,
    RULES_CHANNEL_ID,
    WELCOME_CHANNEL_ID
} = require('../../data/channels');
const { VERIFIED_ROLE_ID } = require('../../data/roles');

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferEphemeral,
    deferUpdate,
    safeReply,
    safeUpdate,
    isUserVerified,
    setVerificationStatus,
    checkUserRestricted,
    serverInfo,
    VERIFY_CHANNEL_ID,
    VERIFIED_ROLE_ID,
    RULES_CHANNEL_ID,
    WELCOME_CHANNEL_ID
};
