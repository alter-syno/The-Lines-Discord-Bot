const { Layout, getGlobalCSS } = require('../views/src/layout');
const { HomePage } = require('../views/src/pages/home');
const { getHealthData } = require('./HealthController');
const { getBotPresence } = require('../../bot/presence');

function formatUptime(seconds) {
    if (!seconds || seconds < 0) return '0s';
    
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
    
    return parts.join(' ');
}

async function getHome(req, res) {
    const healthData = getHealthData(req);
    const css = getGlobalCSS();
    
    const pageData = {
        status: healthData.discord === 'ready' ? 'online' : 'connecting',
        statusText: healthData.discord === 'ready' ? 'Connected' : 'Connecting',
        botName: healthData.bot.name,
        presenceStatus: healthData.presence?.status || 'Idle',
        presenceNote: healthData.presence?.activities?.[0]?.name || 'Vibing to the beats 🎧🎶',
        description: 'Multi-purpose automation, 24/7 radio streaming & music submission portal for The Lines network.',
        discordStatus: healthData.discord === 'ready' ? 'Online' : 'Starting',
        stats: {
            members: healthData.community.totalMembers || '--',
            guilds: healthData.community.guildName || 'Community Guild',
            ping: healthData.ping ? Math.round(healthData.ping) : null,
            pingStatus: healthData.ping ? (healthData.ping < 100 ? 'Good' : healthData.ping < 200 ? 'Fair' : 'High') : 'Measuring...',
            uptime: formatUptime(healthData.uptime),
            memory: `${healthData.bot.memory.heapUsed} MB`
        },
        worker: {
            status: healthData.worker?.status || 'stopped',
            uptime: formatUptime(healthData.worker?.workerUptime),
            channels: healthData.worker?.channels || '--',
            checks: healthData.worker?.checks || '--',
            drops: healthData.worker?.drops || '--',
            statusText: healthData.worker?.statusText || '--',
            db: healthData.worker?.db || '--',
            pollInterval: healthData.worker?.pollInterval || '--',
            memory: healthData.worker?.memory ? `${healthData.worker.memory.heapUsedMB || '--'} MB / ${healthData.worker.memory.rssMB || '--'} MB` : '--',
            restarts: healthData.worker?.restarts || '--',
            lastHeartbeat: healthData.worker?.lastHeartbeat || '--',
            lastCheck: healthData.worker?.lastCheck || '--'
        },
        architecture: {
            developer: healthData.bot.developer,
            ide: healthData.bot.ide,
            nodeVersion: healthData.bot.nodeVersion,
            discordjsVersion: `v${healthData.bot.discordJsVersion}`
        },
        lastUpdated: 'Just now'
    };

    const pageContent = await HomePage(pageData);
    const scripts = `
        <script src="/js/skeleton.js"></script>
        <script src="/js/script.js" defer></script>
    `;
    
    const html = Layout({
        title: 'The Lines — Bot & Community Status',
        children: `<!-- all of this code is generated and maintained by Jhon from SYT -->${pageContent}`,
        css: css,
        scripts: scripts,
        googleVerificationCode: process.env.GOOGLE_VERIFICATION_CODE || ''
    });

    res.send(html);
}

module.exports = { getHome };
