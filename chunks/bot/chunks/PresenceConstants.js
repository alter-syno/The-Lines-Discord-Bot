const { ActivityType } = require('discord.js');

const RANDOM_ENTERTAINING_STATUSES = [
    'Vibing to the beats 🎧🎶',
    'Cooking up musical bangers 🍳🔥',
    'Searching for fresh tracks 🔍🎵',
    'Pretending to look busy 💻👀',
    'Living rent-free in your server 🏠✨',
    'Charging my social battery 🔋⚡',
    'Plotting world peace and good music 🕊️🎵',
    'Counting beats, not sheep 🎵🐑',
    'Waiting for the bass to drop 🎚️🔊',
    'Running on caffeine and code ⚡☕',
    'Jamming in the background 🎸🎤',
    'Tuning the radio frequencies 📻✨',
    'DJ-ing inside the matrix 🕶️🎧',
    'Shuffling through playlist gems 💎🎶'
];

const BOT_TIMEZONE = process.env.TIMEZONE || process.env.TZ || 'Asia/Manila';

let currentStatusText = '';
let lastRandomPickTime = 0;
let botClient = null;

module.exports = {
    ActivityType,
    RANDOM_ENTERTAINING_STATUSES,
    BOT_TIMEZONE,
    currentStatusText,
    lastRandomPickTime,
    botClient
};
