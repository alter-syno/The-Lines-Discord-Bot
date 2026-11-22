const { RULES_CHANNEL_ID } = require('./RulesConstants');
const { loadRules, buildRulesEmbed } = require('./RulesHelpers');

let rulesMessageId = null;
let clientRef = null;

function setClientRef(client) {
    clientRef = client;
}

function getRulesMessageId() {
    return rulesMessageId;
}

async function postOrUpdateRules() {
    if (!clientRef) return;

    const data = loadRules();
    if (!data) return;

    try {
        const channel = await clientRef.channels.fetch(RULES_CHANNEL_ID).catch(() => null);
        if (!channel) {
            console.warn('[Rules] Rules channel not found:', RULES_CHANNEL_ID);
            return;
        }

        const embed = buildRulesEmbed(data);

        if (rulesMessageId) {
            try {
                const existing = await channel.messages.fetch(rulesMessageId);
                await existing.edit({ embeds: [embed] });
                console.log('[Rules] Updated existing rules message');
                return;
            } catch {
                rulesMessageId = null;
            }
        }

        const messages = await channel.messages.fetch({ limit: 20 });
        const botMsg = messages.find(
            m => m.author.id === clientRef.user.id && m.embeds.some(e => e.data?.title === data.title)
        );

        if (botMsg) {
            const existingEmbed = botMsg.embeds?.[0];
            const needsUpdate = !existingEmbed || existingEmbed.description !== embed.data?.description;
            if (needsUpdate) {
                await botMsg.edit({ embeds: [embed] });
                console.log('[Rules] Updated found rules message');
            } else {
                console.log('[Rules] Rules message already up to date');
            }
            rulesMessageId = botMsg.id;
        } else {
            const sent = await channel.send({ embeds: [embed] });
            rulesMessageId = sent.id;
            console.log('[Rules] Posted new rules message');
        }
    } catch (error) {
        console.error('[Rules] Error posting/updating rules:', error);
    }
}

module.exports = {
    postOrUpdateRules,
    setClientRef,
    getRulesMessageId
};
