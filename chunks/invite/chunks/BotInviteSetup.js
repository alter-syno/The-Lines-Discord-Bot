const { handleMessage } = require('./BotInviteMessageHandler');
const { handleInteraction } = require('./BotInviteInteractionHandler');

function setupBotInvite(client) {
    const registerSlashCommand = async () => {
        try {
            const commandData = {
                name: 'invite',
                description: 'Generate an authorized server invite link (Staff only)',
                options: [
                    {
                        name: 'password',
                        description: 'Authorization password',
                        type: 3,
                        required: true
                    }
                ]
            };

            await client.application?.commands.create(commandData);

            client.guilds.cache.forEach(async (guild) => {
                await guild.commands.create(commandData).catch(() => {});
            });

            console.log('[BotInvite] Registered native /invite slash command.');
        } catch (err) {
            console.error('[BotInvite] Error registering slash command:', err.message);
        }
    };

    if (client.isReady()) {
        registerSlashCommand();
    } else {
        client.once('clientReady', registerSlashCommand);
        client.once('ready', registerSlashCommand);
    }

    const processedMessages = new Set();
    client.on('messageCreate', async (message) => {
        if (processedMessages.has(message.id)) return;
        processedMessages.add(message.id);
        setTimeout(() => processedMessages.delete(message.id), 15_000);
        await handleMessage(message);
    });

    client.on('interactionCreate', async (interaction) => {
        await handleInteraction(interaction, client);
    });
}

module.exports = {
    setupBotInvite
};
