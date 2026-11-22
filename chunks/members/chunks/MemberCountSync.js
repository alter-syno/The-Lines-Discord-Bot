const { syncServerMemberCount } = require('./MemberCountConstants');

async function performInitialSync(client) {
    try {
        const guilds = client.guilds.cache;
        console.log(`[MemberCount] Bot ready — syncing ${guilds.size} guild(s)...`);
        for (const [, guild] of guilds) {
            await syncServerMemberCount(guild);
        }
        console.log(`[MemberCount] Initial sync complete for ${guilds.size} guild(s).`);
    } catch (error) {
        console.error('[MemberCount] Error during initial sync:', error);
    }
}

async function performPeriodicSync(client) {
    try {
        for (const [, guild] of client.guilds.cache) {
            await syncServerMemberCount(guild);
        }
        console.log(`[MemberCount] Periodic sync complete (${client.guilds.cache.size} guild(s)).`);
    } catch (error) {
        console.error('[MemberCount] Error during periodic sync:', error);
    }
}

module.exports = {
    performInitialSync,
    performPeriodicSync
};
