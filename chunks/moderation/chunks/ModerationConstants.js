const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits,
    MessageFlags
} = require('discord.js');

const {
    initModerationCache,
    createModerationCase,
    isUserBanned,
    isUserMuted,
    isUserRestricted,
    checkUserRestricted,
    getActiveRestrictedUsers,
    deactivateActiveBans,
    deactivateActiveMutes,
    deactivateActiveRestrictions,
    getExpiredCases,
    upsertModerationSession,
    getModerationSession,
    deleteModerationSession
} = require('../../database/controllers/ModerationController');

const { triggerBanOrKickNotice } = require('../../welcome/Ban');
const { AUDIT_LOG_CHANNEL_ID } = require('../../data/channels');
const { ADMIN_ROLE_ID, MODERATOR_ROLE_IDS, PROTECTED_ROLE_IDS } = require('../../data/roles');

const PRESET_REASONS = [
    { label: '🚨 Spamming / Message Flooding', value: 'Spamming and message flooding' },
    { label: '🤬 Harassment / Toxicity / Hate Speech', value: 'Harassment, toxicity, or hate speech' },
    { label: '🔞 Inappropriate Content / NSFW', value: 'Posting inappropriate or NSFW content' },
    { label: '📢 Unauthorized Advertising / Promotion', value: 'Unauthorized advertising or promotion' },
    { label: '⚠️ Violation of Server Rules', value: 'Violation of server rules and guidelines' },
    { label: '🚫 Disruptive Behavior / Trolling', value: 'Disruptive behavior or trolling' },
    { label: '⚖️ Failure to Comply with Staff Warnings', value: 'Failure to comply with staff warnings' }
];

const modSessions = new Map();
const SESSION_TTL_MS = 30 * 60 * 1000;
const SESSION_EXPIRED_TEXT = '⚠️ This moderation session has expired or is no longer active. Run `/ban`, `/mute`, or `/kick` again.';
const userWarningCooldowns = new Map();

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
    MessageFlags,
    initModerationCache,
    createModerationCase,
    isUserBanned,
    isUserMuted,
    isUserRestricted,
    checkUserRestricted,
    getActiveRestrictedUsers,
    deactivateActiveBans,
    deactivateActiveMutes,
    deactivateActiveRestrictions,
    getExpiredCases,
    upsertModerationSession,
    getModerationSession,
    deleteModerationSession,
    triggerBanOrKickNotice,
    ADMIN_ROLE_ID,
    AUDIT_LOG_CHANNEL_ID,
    MODERATOR_ROLE_IDS,
    PROTECTED_ROLE_IDS,
    PRESET_REASONS,
    modSessions,
    SESSION_TTL_MS,
    SESSION_EXPIRED_TEXT,
    userWarningCooldowns
};
