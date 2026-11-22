const { fs, RULES_JSON_PATH } = require('./RulesConstants');
const { postOrUpdateRules, setClientRef } = require('./RulesSync');

let updateTimeout = null;

function setupRulesChannel(client) {
    setClientRef(client);

    client.once('clientReady', async () => {
        await postOrUpdateRules();

        try {
            fs.watch(RULES_JSON_PATH, (eventType) => {
                if (eventType !== 'change') return;

                if (updateTimeout) clearTimeout(updateTimeout);
                updateTimeout = setTimeout(async () => {
                    console.log('[Rules] Rules.json changed, updating channel...');
                    await postOrUpdateRules();
                }, 1500);
            });

            console.log('[Rules] Watching Rules.json for changes');
        } catch (error) {
            console.error('[Rules] Could not watch Rules.json:', error.message);
        }
    });
}

module.exports = {
    setupRulesChannel
};
