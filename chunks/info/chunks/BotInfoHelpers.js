function formatUptime(uptimeSeconds) {
    const totalSecs = Math.floor(uptimeSeconds);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);
    return parts.join(' ');
}

function isWhoAreYouQuery(content) {
    if (!content) return false;
    const clean = content.toLowerCase();
    const patterns = [
        /\bwho\s+are\s+you\b/i,
        /\bwho\s+r\s+u\b/i,
        /\bwho\s+are\s+u\b/i,
        /\bwho\s+you\b/i,
        /\bwho\s+is\s+this\b/i,
        /\bwho\s+made\s+you\b/i,
        /\bwho\s+created\s+you\b/i,
        /\bwho\s+built\s+you\b/i,
        /\bwhat\s+are\s+you\b/i
    ];
    return patterns.some(pattern => pattern.test(clean));
}

module.exports = {
    formatUptime,
    isWhoAreYouQuery
};
