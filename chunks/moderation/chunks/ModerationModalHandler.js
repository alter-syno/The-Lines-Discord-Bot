const { replyExpired } = require('./ModerationInteractionHelpers');
const { extractSessionId, loadSession, persistSession } = require('./ModerationSession');
const { renderSessionView } = require('./ModerationViewBuilders');

function setupModalHandler(client) {
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isModalSubmit()) return;

        const { customId, fields } = interaction;
        if (!customId.startsWith('modal_reason_')) return;

        try {
            await interaction.deferUpdate();
        } catch (deferErr) {
            console.warn('[Moderation] Modal defer notice:', deferErr.message);
        }

        const sessionId = extractSessionId(customId);
        const session = await loadSession(client, sessionId);
        if (!session) {
            return replyExpired(interaction);
        }

        const customReason = fields.getTextInputValue('input_reason').trim();
        session.reason = customReason || 'No reason provided';
        session.step = 'confirm';

        persistSession(session);
        const view = renderSessionView(session);

        try {
            await interaction.editReply(view);
        } catch (editErr) {
            console.warn('[Moderation] Modal editReply failed:', editErr.message);
            if (session.message) {
                await session.message.edit(view).catch(() => { });
            }
        }
    });
}

module.exports = {
    setupModalHandler
};
