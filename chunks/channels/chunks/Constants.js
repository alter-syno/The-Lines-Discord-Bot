const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    RoleSelectMenuBuilder,
    ChannelType,
    PermissionFlagsBits
} = require('discord.js');

const {
    initChannelConfigs,
    isChannelDisabled,
    getDisabledChannel,
    getAllDisabledChannels,
    setDisabledChannel,
    removeDisabledChannel,
    clearAllDisabledChannels
} = require('../../database/controllers/ChannelConfigController');
const { CONFIG_CHANNEL_ID } = require('../../data/channels');

const EMBED_COLOR = 0x2b2d31;

const userSessions = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    RoleSelectMenuBuilder,
    ChannelType,
    PermissionFlagsBits,
    initChannelConfigs,
    isChannelDisabled,
    getDisabledChannel,
    getAllDisabledChannels,
    setDisabledChannel,
    removeDisabledChannel,
    clearAllDisabledChannels,
    CONFIG_CHANNEL_ID,
    EMBED_COLOR,
    userSessions
};
