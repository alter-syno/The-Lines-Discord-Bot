const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} = require('discord.js');
const {
    safeReply,
    safeUpdate,
    safeFollowUp
} = require('../../utils/DiscordAck');

const AUDIT_LOG_CHANNEL_ID = '1573390497379123362';

const processedMessages = new Set();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    safeReply,
    safeUpdate,
    safeFollowUp,
    AUDIT_LOG_CHANNEL_ID,
    processedMessages
};
