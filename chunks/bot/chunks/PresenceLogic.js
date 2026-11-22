const { ActivityType, RANDOM_ENTERTAINING_STATUSES, BOT_TIMEZONE } = require('./PresenceConstants');
const { getCurrentHour } = require('./PresenceHelpers');

let currentStatusText = '';
let lastRandomPickTime = 0;

function updateBotPresence(client) {
    if (!client || !client.user) return;
    try {
        const hour = getCurrentHour();
        let targetText = '';

        if (hour >= 0 && hour <= 5) {
            targetText = 'Get some sleep 😴💤';
        }
        else if (hour === 6) {
            targetText = 'Goodmorning sunshine ☀️✨';
        }
        else if (hour === 12) {
            targetText = 'Its lunch time baby 🍔🍕';
        }
        else if (hour === 18) {
            targetText = 'Its night 🌙⭐';
        }
        else {
            const now = Date.now();
            const isRandomActive = RANDOM_ENTERTAINING_STATUSES.includes(currentStatusText);
            if (!isRandomActive || now - lastRandomPickTime >= 10 * 60 * 1000) {
                const available = RANDOM_ENTERTAINING_STATUSES.filter(s => s !== currentStatusText);
                targetText = available[Math.floor(Math.random() * available.length)] || RANDOM_ENTERTAINING_STATUSES[0];
                lastRandomPickTime = now;
            } else {
                targetText = currentStatusText;
            }
        }

        const currentActivity = client.presence?.activities?.[0];
        if (targetText !== currentStatusText || client.presence?.status !== 'idle' || currentActivity?.state !== targetText) {
            currentStatusText = targetText;
            client.user.setPresence({
                status: 'idle',
                afk: true,
                activities: [
                    {
                        name: 'Custom Status',
                        type: ActivityType.Custom,
                        state: targetText
                    }
                ]
            });
            console.log(`[Status] Bot presence updated to idle | Hour: ${hour} (${BOT_TIMEZONE}) | Note: "${targetText}"`);
        }
    } catch (err) {
        console.error('[Status] Error updating bot presence:', err);
    }
}

module.exports = {
    updateBotPresence
};
