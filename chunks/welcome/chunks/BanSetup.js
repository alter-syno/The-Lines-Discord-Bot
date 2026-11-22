const { triggerBanOrKickNotice } = require('./BanActions');

function setupBan(client) {
    client.on('guildBanAdd', async (ban) => {
        await triggerBanOrKickNotice({
            client,
            guild: ban.guild,
            user: ban.user,
            reason: ban.reason || 'No reason provided',
            isKick: false
        });
    });
}

module.exports = {
    setupBan,
    triggerBanOrKickNotice
};
