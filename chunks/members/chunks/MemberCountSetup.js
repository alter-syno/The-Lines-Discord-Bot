const { performInitialSync, performPeriodicSync } = require('./MemberCountSync');
const { handleGuildMemberAdd, handleGuildMemberRemove, handleGuildBanAdd } = require('./MemberCountEvents');

function setupMemberCount(client) {
    const onReady = async () => {
        await performInitialSync(client);
    };

    if (client.isReady()) {
        onReady();
    } else {
        client.once('ready', onReady);
    }

    setInterval(async () => {
        await performPeriodicSync(client);
    }, 30 * 60 * 1000);

    client.on('guildMemberAdd', async (member) => {
        await handleGuildMemberAdd(member);
    });

    client.on('guildMemberRemove', async (member) => {
        await handleGuildMemberRemove(member);
    });

    client.on('guildBanAdd', async (ban) => {
        await handleGuildBanAdd(ban);
    });

    console.log('[MemberCount] Member count tracking listeners registered.');
}

module.exports = {
    setupMemberCount
};
