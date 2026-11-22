const {
    MessageFlags,
    PRESET_REASONS,
    getActiveRestrictedUsers
} = require('./ModerationConstants');
const {
    ackComponent,
    replyExpired
} = require('./ModerationInteractionHelpers');
const {
    extractSessionId,
    loadSession,
    persistSession
} = require('./ModerationSession');
const {
    formatDurationMs
} = require('./ModerationHelpers');
const {
    buildUnrestrictPicker,
    renderSessionView
} = require('./ModerationViewBuilders');
const { executeUnrestrict } = require('./ModerationExecution');
const { resolveUser } = require('./ModerationHelpers');

function setupSelectHandler(client) {
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isStringSelectMenu()) return;

        const { customId, values, user, guild } = interaction;

        if (customId.startsWith('unrestrict_select_')) {
            const modId = customId.replace('unrestrict_select_', '');
            if (user.id !== modId) {
                return interaction.reply({
                    content: '❌ Only the administrator who invoked /unrestrict can choose.',
                    flags: MessageFlags.Ephemeral
                });
            }

            const targetUserId = values[0].replace('unrestrict_target_', '');
            await interaction.deferUpdate();

            const targetUser = (await resolveUser(client, guild, targetUserId)) || {
                id: targetUserId,
                tag: `User ${targetUserId}`,
                username: `User ${targetUserId}`
            };

            await executeUnrestrict({
                client,
                guild,
                targetUser,
                moderator: user,
                reason: 'Restriction lifted via database picker'
            });

            return interaction.editReply({
                content: `✅ Successfully lifted rejoin restriction for <@${targetUserId}> (**${targetUser.tag || targetUserId}**).\nThe user is now permitted to rejoin the server.`,
                embeds: [],
                components: []
            });
        }

        if (!customId.startsWith('step_')) return;

        const sessionId = extractSessionId(customId);
        const selected = values[0];
        const opensModal = (customId.startsWith('step_reason_select_') || customId.startsWith('step_kick_reason_select_'))
            && selected === 'preset_custom';

        if (!opensModal) {
            await ackComponent(interaction);
        }

        const session = await loadSession(client, sessionId);

        if (!session) {
            return replyExpired(interaction);
        }

        if (session.moderatorId !== user.id) {
            const denied = {
                content: '❌ Only the administrator who started this wizard can interact with it.',
                embeds: [],
                components: []
            };
            if (interaction.deferred || interaction.replied) {
                return interaction.editReply(denied).catch(() => { });
            }
            return interaction.reply({ ...denied, flags: MessageFlags.Ephemeral }).catch(() => { });
        }

        if (customId.startsWith('step_dur_cal_')) {
            if (selected.startsWith('dur_')) {
                const code = selected.replace('dur_', '');
                let ms = 3600 * 1000;
                if (code === '30m') ms = 30 * 60 * 1000;
                else if (code === '1h') ms = 3600 * 1000;
                else if (code === '2h') ms = 2 * 3600 * 1000;
                else if (code === '6h') ms = 6 * 3600 * 1000;
                else if (code === '12h') ms = 12 * 3600 * 1000;
                else if (code === '1d') ms = 24 * 3600 * 1000;
                else if (code === '3d') ms = 3 * 24 * 3600 * 1000;
                else if (code === '7d') ms = 7 * 24 * 3600 * 1000;
                else if (code === '14d') ms = 14 * 24 * 3600 * 1000;
                else if (code === '30d') ms = 30 * 24 * 3600 * 1000;

                session.isPermanent = false;
                session.durationMs = ms;
                session.expiresAt = new Date(Date.now() + ms);
                session.durationFormatted = formatDurationMs(ms);
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            } else if (selected.startsWith('date_')) {
                const dateStr = selected.replace('date_', '');
                const targetDate = new Date(`${dateStr}T23:59:59`);
                const diffMs = targetDate.getTime() - Date.now();
                if (diffMs > 0) {
                    session.isPermanent = false;
                    session.durationMs = diffMs;
                    session.expiresAt = targetDate;
                    session.durationFormatted = formatDurationMs(diffMs);
                    session.step = 'reason';
                    persistSession(session);
                    return interaction.update(renderSessionView(session));
                }
            }
        }

        if (customId.startsWith('step_reason_select_') || customId.startsWith('step_kick_reason_select_')) {
            if (selected === 'preset_custom') {
                const { ModalBuilder, ModalBuilder: Modal, TextInputBuilder, TextInputStyle } = require('./ModerationConstants');
                const modal = new ModalBuilder()
                    .setCustomId(`modal_reason_${sessionId}`)
                    .setTitle('Enter Custom Reason');

                const reasonInput = new TextInputBuilder()
                    .setCustomId('input_reason')
                    .setLabel('Reason')
                    .setPlaceholder('Type custom moderation reason here...')
                    .setValue(session.reason || '')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
                return interaction.showModal(modal);
            }

            if (selected.startsWith('preset_')) {
                const idx = parseInt(selected.replace('preset_', ''), 10);
                const presetObj = PRESET_REASONS[idx];
                if (presetObj) {
                    session.reason = presetObj.value;
                    session.step = 'confirm';
                    persistSession(session);
                    return interaction.update(renderSessionView(session));
                }
            }
        }
    });
}

module.exports = {
    setupSelectHandler
};
