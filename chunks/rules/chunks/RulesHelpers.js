const { EmbedBuilder, fs, RULES_JSON_PATH } = require('./RulesConstants');

function loadRules() {
    try {
        const raw = fs.readFileSync(RULES_JSON_PATH, 'utf-8');
        return JSON.parse(raw);
    } catch (error) {
        console.error('[Rules] Failed to read Rules.json:', error.message);
        return null;
    }
}

function buildRulesEmbed(data) {
    const rulesText = data.rules
        .map(r => `**${r.number}.** __${r.heading}__\n${r.description}`)
        .join('\n\n');

    return new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle(data.title)
        .setDescription(rulesText)
        .setFooter({ text: data.footer })
        .setTimestamp();
}

module.exports = {
    loadRules,
    buildRulesEmbed
};
