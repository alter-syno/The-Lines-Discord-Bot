require('dotenv').config();
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { startServer } = require('./chunks/server/server');
const { setupReactionRoles } = require('./chunks/roles/roles');
const { setupChannelRoutes } = require('./chunks/routes/ChannelRoutes');
const { setupChannelConfig } = require('./chunks/channels/ChannelConfig');
const { setupWelcome } = require('./chunks/welcome/Welcome');
const { setupGoodbye } = require('./chunks/welcome/Goodbye');
const { setupBan } = require('./chunks/welcome/Ban');
const { setupVerify } = require('./chunks/verify/Verify');
const { setupRulesChannel } = require('./chunks/rules/Rules');
const { setupInvites } = require('./chunks/invite/Invite');
const { setupBotInvite } = require('./chunks/invite/botinvite');
const { setupAnnouncement } = require('./chunks/announcement/announcement');
const { setupClearMessage } = require('./chunks/messages/ClearMessage');
const { setupAdminCommands } = require('./chunks/admin/AdminCommands');
const { setupGeneralChat } = require('./chunks/messages/GeneralChat');
const { setupSubmissions } = require('./chunks/submissions/Submissions');
const { setupDMSubmissions } = require('./chunks/submissions/DMSubmissions');
const { setupSubmissionLog } = require('./chunks/submissions/SubmissionLog');
const { setupYouTubeNotification } = require('./chunks/youtube/youtube');
const { setupRadio } = require('./chunks/radio/radio');
const { setupBotPresence } = require('./chunks/bot/presence');
const { setupDMWelcome } = require('./chunks/dm/Welcome');
const { setupMeme } = require('./chunks/meme/meme');
const { setupBotInfo } = require('./chunks/info/bot');
const { setupMemberCount } = require('./chunks/members/count');
const { setupModeration } = require('./chunks/moderation/moderation');
const { connectDB } = require('./chunks/database/config/database');

let client;
startServer(() => client);

connectDB();

const isRender = Boolean(process.env.RENDER || process.env.RENDER_EXTERNAL_URL);
try {
    const { Agent, setGlobalDispatcher } = require('undici');
    const customAgent = new Agent({
        connect: {
            timeout: 30_000
        },
        keepAliveTimeout: 30_000,
        keepAliveMaxTimeout: 60_000,
        connections: 32,
        pipelining: 1
    });
    setGlobalDispatcher(customAgent);
    if (isRender) {
        console.log('[HTTP] Using keep-alive Discord REST pool for Render.');
    }
} catch (err) {
    console.warn('[HTTP] Undici dispatcher skipped:', err.message);
}

client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildBans,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.DirectMessages
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.GuildMember
    ],
    presence: {
        status: 'idle'
    },
    rest: {
        timeout: 30_000,
        retries: 3
    },
    failIfNotExists: false
});

setupModeration(client);
setupReactionRoles(client);
setupChannelRoutes(client);
setupChannelConfig(client);
setupInvites(client);
setupBotInvite(client);
setupWelcome(client);
setupGoodbye(client);
setupBan(client);
setupVerify(client);
setupRulesChannel(client);
setupAnnouncement(client);
setupClearMessage(client);
setupAdminCommands(client);
setupGeneralChat(client);
setupSubmissions(client);
setupDMSubmissions(client);
setupSubmissionLog(client);
setupYouTubeNotification(client);
setupRadio(client);
setupBotPresence(client);
setupDMWelcome(client);
setupMeme(client);
setupBotInfo(client);
setupMemberCount(client);

client.on('error', error => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
    console.error('Uncaught exception:', error);
});

async function handleClientReady() {
    if (handleClientReady.ran) return;
    handleClientReady.ran = true;
    console.log(`Logged in as ${client.user.tag} | WS ping: ${client.ws.ping}ms`);
}

client.once('clientReady', handleClientReady);
client.once('ready', handleClientReady);

async function loginBot() {
    if (!process.env.TOKEN) {
        console.error('TOKEN is not set. Add it in Render Environment.');
        return;
    }
    try {
        await client.login(process.env.TOKEN);
    } catch (err) {
        console.error('Discord login failed:', err.message);
        setTimeout(loginBot, 8_000);
    }
}

client.on('shardDisconnect', (event, id) => {
    console.warn(`[Gateway] Shard ${id} disconnected (${event?.code || 'unknown'}). Reconnecting...`);
});
client.on('shardReconnecting', (id) => {
    console.log(`[Gateway] Shard ${id} reconnecting...`);
});
client.on('shardResume', (id) => {
    console.log(`[Gateway] Shard ${id} resumed.`);
});

process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down Discord client...');
    client.destroy();
    process.exit(0);
});

loginBot();
