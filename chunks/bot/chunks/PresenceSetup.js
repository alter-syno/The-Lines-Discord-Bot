const { RANDOM_ENTERTAINING_STATUSES, BOT_TIMEZONE } = require('./PresenceConstants');
const { getCurrentHour } = require('./PresenceHelpers');
const { updateBotPresence } = require('./PresenceLogic');

let botClient = null;
let currentStatusText = '';

function setupBotPresence(client) {
    botClient = client;

    const startPresenceSchedule = () => {
        updateBotPresence(client);
        setInterval(() => updateBotPresence(client), 60_000);
    };

    if (client.isReady()) {
        startPresenceSchedule();
    } else {
        client.once('clientReady', startPresenceSchedule);
    }

    console.log('[Status] Bot presence module initialized.');
}

function getBotPresence(client) {
    const activeClient = client || botClient;
    const isReady = Boolean(activeClient?.isReady?.());

    let status = 'idle';
    if (!isReady) {
        status = 'offline';
    } else if (activeClient?.presence?.status) {
        status = activeClient.presence.status;
    }

    let statusText = currentStatusText;
    if (!statusText && activeClient?.presence?.activities?.[0]?.state) {
        statusText = activeClient.presence.activities[0].state;
    }
    if (!statusText) {
        const hour = getCurrentHour();
        if (hour >= 0 && hour <= 5) {
            statusText = 'Get some sleep 😴💤';
        } else if (hour === 6) {
            statusText = 'Goodmorning sunshine ☀️✨';
        } else if (hour === 12) {
            statusText = 'Its lunch time baby 🍔🍕';
        } else if (hour === 18) {
            statusText = 'Its night 🌙⭐';
        } else {
            statusText = RANDOM_ENTERTAINING_STATUSES[0];
        }
    }

    return {
        status,
        statusText,
        activityType: 'Custom',
        afk: true,
        timezone: BOT_TIMEZONE,
        currentHour: getCurrentHour()
    };
}

module.exports = {
    setupBotPresence,
    getBotPresence
};
