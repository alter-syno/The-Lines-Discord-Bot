const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const https = require('https');
const {
    deferPublic,
    deferEphemeral,
    safeReply,
    safeUpdate,
    safeFollowUp,
    isUnknownInteraction
} = require('../../utils/DiscordAck');
const { MEME_API, HTTP_USER_AGENTS } = require('../../api/api');

const MEME_CHANNEL_ID = '1573657290840477841';

const MEME_PREFIXES = [
    'pls meme',
    'pls memes',
    'pls dank',
    'pls',
    'dank meme',
    '!meme',
    '!memes',
    '!dank',
    '!dankmeme',
    '!randommeme',
    '/meme',
    'meme'
];

const MEME_APIS = [
    {
        name: 'Meme API (Random)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.BASE);
            return {
                title: json.title || 'Random Meme',
                imageUrl: json.url,
                source: json.postLink || MEME_API.REDDIT_BASE,
                subreddit: json.subreddit || 'memes',
                author: json.author || 'Unknown',
                upvotes: json.ups || 0,
                nsfw: Boolean(json.nsfw)
            };
        }
    },
    {
        name: 'Meme API (Dank Memes)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.DANKMEMES);
            return {
                title: json.title || 'Dank Meme',
                imageUrl: json.url,
                source: json.postLink || MEME_API.REDDIT_BASE,
                subreddit: json.subreddit || 'dankmemes',
                author: json.author || 'Unknown',
                upvotes: json.ups || 0,
                nsfw: Boolean(json.nsfw)
            };
        }
    },
    {
        name: 'Meme API (Wholesome)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.WHOLESOME);
            return {
                title: json.title || 'Wholesome Meme',
                imageUrl: json.url,
                source: json.postLink || MEME_API.REDDIT_BASE,
                subreddit: json.subreddit || 'wholesomememes',
                author: json.author || 'Unknown',
                upvotes: json.ups || 0,
                nsfw: Boolean(json.nsfw)
            };
        }
    },
    {
        name: 'Meme API (Me IRL)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.ME_IRL);
            return {
                title: json.title || 'Me IRL',
                imageUrl: json.url,
                source: json.postLink || MEME_API.REDDIT_BASE,
                subreddit: json.subreddit || 'me_irl',
                author: json.author || 'Unknown',
                upvotes: json.ups || 0,
                nsfw: Boolean(json.nsfw)
            };
        }
    },
    {
        name: 'Reddit Direct (r/dankmemes)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.REDDIT_DANKMEMES);
            const posts = json?.data?.children || [];
            const validPosts = posts
                .map(p => p.data)
                .filter(p => !p.over_18 && !p.is_video && p.url && (p.url.endsWith('.jpg') || p.url.endsWith('.png') || p.url.endsWith('.gif') || p.url.includes('i.redd.it')));
            if (!validPosts.length) throw new Error('NO_IMAGES_FOUND');
            const randomPost = validPosts[Math.floor(Math.random() * validPosts.length)];
            return {
                title: randomPost.title || 'Dank Meme',
                imageUrl: randomPost.url,
                source: `${MEME_API.REDDIT_BASE}${randomPost.permalink}`,
                subreddit: randomPost.subreddit || 'dankmemes',
                author: randomPost.author || 'Unknown',
                upvotes: randomPost.ups || 0,
                nsfw: Boolean(randomPost.over_18)
            };
        }
    },
    {
        name: 'Reddit Direct (r/memes)',
        fetch: async () => {
            const json = await fetchJSON(MEME_API.REDDIT_MEMES);
            const posts = json?.data?.children || [];
            const validPosts = posts
                .map(p => p.data)
                .filter(p => !p.over_18 && !p.is_video && p.url && (p.url.endsWith('.jpg') || p.url.endsWith('.png') || p.url.endsWith('.gif') || p.url.includes('i.redd.it')));
            if (!validPosts.length) throw new Error('NO_IMAGES_FOUND');
            const randomPost = validPosts[Math.floor(Math.random() * validPosts.length)];
            return {
                title: randomPost.title || 'Community Meme',
                imageUrl: randomPost.url,
                source: `${MEME_API.REDDIT_BASE}${randomPost.permalink}`,
                subreddit: randomPost.subreddit || 'memes',
                author: randomPost.author || 'Unknown',
                upvotes: randomPost.ups || 0,
                nsfw: Boolean(randomPost.over_18)
            };
        }
    },
    {
        name: 'Memegen Open Library',
        fetch: async () => {
            const templates = await fetchJSON(MEME_API.MEMEGEN_TEMPLATES);
            if (!Array.isArray(templates) || !templates.length) throw new Error('NO_TEMPLATES');
            const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
            const imageUrl = randomTemplate.example?.url || `${MEME_API.MEMEGEN_IMAGES}/${randomTemplate.id}.png`;
            return {
                title: randomTemplate.name || 'Meme Template',
                imageUrl: imageUrl,
                source: randomTemplate.source || 'https://memegen.link',
                subreddit: 'memegen',
                author: 'Memegen',
                upvotes: 420,
                nsfw: false
            };
        }
    }
];

const apiFailures = new Map();
const FAILURE_COOLDOWN_MS = 30 * 60 * 1000;
const MAX_FAILURES_BEFORE_COOLDOWN = 3;

const userCooldowns = new Map();
const USER_COOLDOWN_MS = 3000;

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    https,
    deferPublic,
    deferEphemeral,
    safeReply,
    safeUpdate,
    safeFollowUp,
    isUnknownInteraction,
    MEME_CHANNEL_ID,
    MEME_PREFIXES,
    MEME_APIS,
    apiFailures,
    FAILURE_COOLDOWN_MS,
    MAX_FAILURES_BEFORE_COOLDOWN,
    userCooldowns,
    USER_COOLDOWN_MS
};
