const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType
} = require('discord.js');
const DMConvinceRecord = require('../../database/models/DMConvinceRecord');

const userCooldowns = new Map();
const COOLDOWN_MS = 4000;

const convincedUserIds = new Set();
let isCacheLoaded = false;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    DMConvinceRecord,
    userCooldowns,
    COOLDOWN_MS,
    convincedUserIds,
    isCacheLoaded
};
