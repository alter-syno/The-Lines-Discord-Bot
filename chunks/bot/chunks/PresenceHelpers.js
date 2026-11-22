const { BOT_TIMEZONE } = require('./PresenceConstants');

function getCurrentHour() {
    try {
        const offsetMatch = BOT_TIMEZONE.match(/^(?:UTC|GMT)?\s*([+-]?\d{1,2})(?::?(\d{2}))?$/i);
        if (offsetMatch) {
            const hoursOffset = parseInt(offsetMatch[1], 10);
            const minutesOffset = parseInt(offsetMatch[2] || '0', 10);
            const totalOffsetMinutes = (hoursOffset * 60) + (hoursOffset < 0 ? -minutesOffset : minutesOffset);
            const now = new Date();
            const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
            const targetDate = new Date(utcTime + (totalOffsetMinutes * 60000));
            return targetDate.getHours();
        }

        const dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: BOT_TIMEZONE,
            hour: 'numeric',
            hourCycle: 'h23'
        }).format(new Date());
        return parseInt(dateStr, 10);
    } catch (e) {
        console.warn(`[Status] Invalid timezone "${BOT_TIMEZONE}", falling back to Asia/Manila:`, e.message);
        try {
            const fallbackStr = new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Manila',
                hour: 'numeric',
                hourCycle: 'h23'
            }).format(new Date());
            return parseInt(fallbackStr, 10);
        } catch {
            return new Date().getHours();
        }
    }
}

module.exports = {
    getCurrentHour
};
