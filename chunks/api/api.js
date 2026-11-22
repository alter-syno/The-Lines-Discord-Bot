const DISCORD_BASE_URL = process.env.DISCORD_BASE_URL;
const DISCORD_INVITE_BASE_URL = process.env.DISCORD_INVITE_BASE_URL;

const YOUTUBE_API = {
    OEMBED_BASE: process.env.YOUTUBE_OEMBED_BASE,
    WATCH_BASE: process.env.YOUTUBE_WATCH_BASE,
    CHANNEL_BASE: process.env.YOUTUBE_CHANNEL_BASE,
    VIDEOS_PATH: process.env.YOUTUBE_VIDEOS_PATH,
    THUMBNAIL_BASE: process.env.YOUTUBE_THUMBNAIL_BASE,
    THUMBNAIL_SIZE: process.env.YOUTUBE_THUMBNAIL_SIZE
};

const MEME_API = {
    BASE: process.env.MEME_API_BASE,
    DANKMEMES: process.env.MEME_API_DANKMEMES,
    WHOLESOME: process.env.MEME_API_WHOLESOME,
    ME_IRL: process.env.MEME_API_ME_IRL,
    REDDIT_DANKMEMES: process.env.MEME_API_REDDIT_DANKMEMES,
    REDDIT_MEMES: process.env.MEME_API_REDDIT_MEMES,
    MEMEGEN_TEMPLATES: process.env.MEME_API_MEMEGEN_TEMPLATES,
    MEMEGEN_IMAGES: process.env.MEME_API_MEMEGEN_IMAGES,
    REDDIT_BASE: process.env.MEME_API_REDDIT_BASE
};

const CHAT_API = {
    DAD_JOKE: process.env.CHAT_API_DAD_JOKE,
    RANDOM_FACT: process.env.CHAT_API_RANDOM_FACT,
    TRIVIA: process.env.CHAT_API_TRIVIA
};

const EMAIL_API = {
    BREVO_BASE: process.env.EMAIL_API_BREVO_BASE,
    BREVO_API_KEY: process.env.BREVO_API_KEY,
    DEFAULT_SENDER_NAME: process.env.EMAIL_API_DEFAULT_SENDER_NAME,
    DEFAULT_SENDER_EMAIL: process.env.EMAIL_API_DEFAULT_SENDER_EMAIL
};

const RADIO_API = {
    DEFAULT_URL: process.env.RADIO_API_DEFAULT_URL
};

const FILE_SHARING = {
    GOOGLE_DRIVE: process.env.FILE_SHARING_GOOGLE_DRIVE,
    SOUNDCLOUD: process.env.FILE_SHARING_SOUNDCLOUD
};

const DEFAULT_SERVER_INVITE = process.env.DEFAULT_SERVER_INVITE;

const HTTP_USER_AGENTS = {
    DEFAULT: process.env.HTTP_USER_AGENT_DEFAULT,
    DISCORD_BOT: process.env.HTTP_USER_AGENT_DISCORD_BOT,
    THE_LINES_BOT: process.env.HTTP_USER_AGENT_THE_LINES_BOT
};

function buildYouTubeOEmbedUrl(videoId) {
    return `${YOUTUBE_API.OEMBED_BASE}?url=${YOUTUBE_API.WATCH_BASE}?v=${videoId}&format=json`;
}

function buildYouTubeChannelVideosUrl(handle) {
    const cleanHandle = handle.replace(/\.+$/, '');
    return `${YOUTUBE_API.CHANNEL_BASE}${cleanHandle}${YOUTUBE_API.VIDEOS_PATH}`;
}

function buildYouTubeWatchUrl(videoId) {
    return `${YOUTUBE_API.WATCH_BASE}?v=${videoId}`;
}

function buildYouTubeThumbnailUrl(videoId) {
    return `${YOUTUBE_API.THUMBNAIL_BASE}/${videoId}/${YOUTUBE_API.THUMBNAIL_SIZE}`;
}

function buildDiscordInviteUrl(code) {
    return `${DISCORD_INVITE_BASE_URL}/${code}`;
}

function buildDiscordChannelUrl(guildId, channelId) {
    return `${DISCORD_BASE_URL}/channels/${guildId}/${channelId}`;
}

function buildMemeApiUrl(subreddit = null) {
    if (subreddit) {
        return `${MEME_API.BASE}/${encodeURIComponent(subreddit)}`;
    }
    return MEME_API.BASE;
}

function buildMemegenImageUrl(templateId) {
    return `${MEME_API.MEMEGEN_IMAGES}/${templateId}.png`;
}

module.exports = {
    DISCORD_BASE_URL,
    DISCORD_INVITE_BASE_URL,
    DEFAULT_SERVER_INVITE,
    YOUTUBE_API,
    buildYouTubeOEmbedUrl,
    buildYouTubeChannelVideosUrl,
    buildYouTubeWatchUrl,
    buildYouTubeThumbnailUrl,
    MEME_API,
    buildMemeApiUrl,
    CHAT_API,
    EMAIL_API,
    RADIO_API,
    FILE_SHARING,
    HTTP_USER_AGENTS,
    buildDiscordInviteUrl,
    buildDiscordChannelUrl,
    buildMemegenImageUrl
};
