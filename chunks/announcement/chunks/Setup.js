const { handleMessage } = require('./MessageHandler');
const { handleInteraction } = require('./InteractionHandler');

function setupAnnouncement(client) {
    client.on('messageCreate', async (message) => {
        await handleMessage(message);
    });

    client.on('interactionCreate', async (interaction) => {
        await handleInteraction(interaction);
    });
}

module.exports = {
    setupAnnouncement
};
