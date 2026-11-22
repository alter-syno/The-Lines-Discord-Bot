const { version: discordJsVersion } = require('discord.js');
const { getWorkerStats } = require('../../worker');
const { getBotPresence } = require('../../bot/presence');

let getClient;

function setGetClient(fn) {
    getClient = fn;
}

function getHealthData(req) {
    const client = typeof getClient === 'function' ? getClient() : getClient;
    const isReady = Boolean(client?.isReady?.());

    let totalMembers = 0;
    let guildCount = 0;
    let primaryGuildName = 'The Lines Community';

    if (isReady && client?.guilds?.cache) {
        guildCount = client.guilds.cache.size;
        for (const [, guild] of client.guilds.cache) {
            totalMembers += guild.memberCount || 0;
            if (guild.name) primaryGuildName = guild.name;
        }
    }

    const memory = process.memoryUsage();
    const presence = getBotPresence(client);

    return {
        status: 'ok',
        discord: isReady ? 'ready' : 'starting',
        ping: client?.ws?.ping ?? null,
        uptime: process.uptime(),
        worker: getWorkerStats(),
        presence: presence,
        bot: {
            name: client?.user?.username || 'The Lines Bot',
            tag: client?.user?.tag || 'The Lines Bot',
            avatar: client?.user?.displayAvatarURL?.({ dynamic: true }) || '/TL-Logo-YT.jpg',
            developer: 'Jhon',
            ide: 'Visual Studio Code',
            nodeVersion: process.version,
            discordJsVersion: discordJsVersion,
            presence: presence,
            memory: {
                heapUsed: (memory.heapUsed / 1024 / 1024).toFixed(1),
                heapTotal: (memory.heapTotal / 1024 / 1024).toFixed(1),
                rss: (memory.rss / 1024 / 1024).toFixed(1)
            }
        },
        community: {
            totalMembers: totalMembers,
            guildCount: guildCount,
            guildName: primaryGuildName
        }
    };
}

function getHealth(req, res) {
    const wantsJson = req.query.format === 'json' || (req.headers.accept && req.headers.accept.includes('application/json')) || req.xhr;
    if (!wantsJson && req.headers.accept && req.headers.accept.includes('text/html')) {
        return res.redirect('/');
    }

    res.status(200).json(getHealthData(req));
}

function getApiHealth(req, res) {
    res.status(200).json(getHealthData(req));
}

module.exports = { getHealthData, getHealth, getApiHealth, setGetClient };
