const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const RULES_CHANNEL_ID = '1571734698760216586';
const RULES_JSON_PATH = path.join(__dirname, '../../static/Rules.json');

let rulesMessageId = null;
let clientRef = null;
let updateTimeout = null;

module.exports = {
    EmbedBuilder,
    fs,
    path,
    RULES_CHANNEL_ID,
    RULES_JSON_PATH,
    rulesMessageId,
    clientRef,
    updateTimeout
};
