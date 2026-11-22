const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    version: discordJsVersion
} = require('discord.js');
const { ALLOWED_INFO_CHANNELS } = require('../../data/channels');

const EMBED_COLOR = 0x5865f2;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    discordJsVersion,
    ALLOWED_INFO_CHANNELS,
    EMBED_COLOR
};
