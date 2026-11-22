const { syncChannelRoutesMessage } = require('./ChannelRoutesSync');
const { handleChannelInteraction } = require('./ChannelRoutesInteractionHandler');

function setupChannelRoutes(client) {
    if (client.isReady()) {
        syncChannelRoutesMessage(client);
    } else {
        client.once('clientReady', () => {
            syncChannelRoutesMessage(client);
        });
    }

    client.on('interactionCreate', async interaction => {
        await handleChannelInteraction(interaction);
    });
}

module.exports = {
    setupChannelRoutes
};
