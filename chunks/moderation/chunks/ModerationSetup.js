const {
    initModerationCache,
    getExpiredCases
} = require('./ModerationConstants');
const { registerModerationSlashCommands } = require('./ModerationSlashCommands');
const { setupMessageHandler } = require('./ModerationMessageHandler');
const { setupReactionHandler } = require('./ModerationReactionHandler');
const { setupRejoinHandler } = require('./ModerationRejoinHandler');
const { setupButtonHandler } = require('./ModerationButtonHandler');
const { setupSelectHandler } = require('./ModerationSelectHandler');
const { setupModalHandler } = require('./ModerationModalHandler');
const { setupSlashHandler } = require('./ModerationSlashHandler');
const { executeUnban, executeUnmute } = require('./ModerationExecution');

function setupModeration(client) {
    const onReady = async () => {
        await initModerationCache();

        setTimeout(() => {
            registerModerationSlashCommands(client).catch((err) => {
                console.error('[Moderation] Delayed slash registration failed:', err.message);
            });
        }, 120_000);

        setInterval(async () => {
            try {
                const expiredList = await getExpiredCases();
                for (const expCase of expiredList) {
                    const guild = client.guilds.cache.get(expCase.guildId);
                    if (!guild) continue;
                    const user = await client.users.fetch(expCase.userId).catch(() => null);
                    if (!user) continue;

                    const systemMod = { id: client.user.id, tag: client.user.tag, username: client.user.username };

                    if (expCase.action === 'ban') {
                        await executeUnban({
                            client,
                            guild,
                            targetUser: user,
                            moderator: systemMod,
                            reason: 'Automatic temporary ban expiration'
                        });
                        console.log(`[Moderation] Auto-expired ban for ${user.tag} in ${guild.name}`);
                    } else if (expCase.action === 'mute') {
                        await executeUnmute({
                            client,
                            guild,
                            targetUser: user,
                            moderator: systemMod,
                            reason: 'Automatic temporary mute expiration'
                        });
                        console.log(`[Moderation] Auto-expired mute for ${user.tag} in ${guild.name}`);
                    }
                }
            } catch (sweepErr) {
                console.error('[Moderation] Error in expiration sweep:', sweepErr.message);
            }
        }, 30_000);
    };

    let readyStarted = false;
    const startReady = () => {
        if (readyStarted) return;
        readyStarted = true;
        onReady();
    };
    if (client.isReady?.()) {
        startReady();
    } else {
        client.once('ready', startReady);
        client.once('clientReady', startReady);
    }

    setupMessageHandler(client);
    setupReactionHandler(client);
    setupRejoinHandler(client);
    setupButtonHandler(client);
    setupSelectHandler(client);
    setupModalHandler(client);
    setupSlashHandler(client);
}

module.exports = {
    setupModeration
};
