const { syncRoleMessages } = require('./RolesSync');
const {
    setupReactionAddListener,
    setupReactionRemoveListener,
    setupMemberUpdateListener,
    setupMessageDeleteListener
} = require('./RolesListeners');

function setupReactionRoles(client) {
    const scheduleSync = () => {
        setTimeout(() => {
            syncRoleMessages(client).catch(err => console.error('[Roles] Background sync error:', err));
        }, 3000);
    };

    if (client.isReady()) {
        scheduleSync();
    } else {
        client.once('clientReady', scheduleSync);
    }

    setupReactionAddListener(client);
    setupReactionRemoveListener(client);
    setupMemberUpdateListener(client);
    setupMessageDeleteListener(client);
}

module.exports = {
    setupReactionRoles
};
