const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const {
    deferEphemeral,
    safeReply
} = require('../../utils/DiscordAck');
const {
    initInviteOwners,
    saveInviteOwner,
    deleteInviteOwner,
    getInviteOwnersMap,
    recordMemberJoinInvite
} = require('../../database/controllers/InviteController');
const { repairMissingInviterIds } = require('../../database/controllers/MemberRecordController');

const INVITE_CHANNEL_ID = '1573384681427177536';

const inviteCache = new Map();
const inviteOwners = getInviteOwnersMap();
const memberInviters = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferEphemeral,
    safeReply,
    initInviteOwners,
    saveInviteOwner,
    deleteInviteOwner,
    getInviteOwnersMap,
    recordMemberJoinInvite,
    repairMissingInviterIds,
    INVITE_CHANNEL_ID,
    inviteCache,
    inviteOwners,
    memberInviters
};
