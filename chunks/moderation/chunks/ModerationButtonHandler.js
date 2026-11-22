const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    modSessions,
    SESSION_TTL_MS
} = require('./ModerationConstants');
const {
    fastDeferEphemeral,
    ackComponent,
    replyExpired
} = require('./ModerationInteractionHelpers');
const {
    extractSessionId,
    loadSession,
    persistSession,
    forgetSession
} = require('./ModerationSession');
const {
    isAuthorizedAdmin,
    formatDurationMs
} = require('./ModerationHelpers');
const {
    renderSessionView,
    buildUnrestrictPicker
} = require('./ModerationViewBuilders');
const {
    getActiveRestrictedUsers,
    executeUnrestrict
} = require('./ModerationConstants');
const { resolveUser } = require('./ModerationHelpers');

function setupButtonHandler(client) {
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;

        const { customId, user, guild } = interaction;

        try {
            if (customId.startsWith('unrestrict_cancel_')) {
                return interaction.update({
                    content: '✖️ Unrestrict action cancelled.',
                    embeds: [],
                    components: []
                });
            }

            if (customId.startsWith('open_mod_ephemeral_')) {
                const acked = await fastDeferEphemeral(interaction);
                if (!acked) return;

                const sessId = extractSessionId(customId);
                const session = await loadSession(client, sessId);
                if (!session) {
                    return interaction.editReply({ content: '⚠️ This moderation session has expired or is no longer active. Run `/ban`, `/mute`, or `/kick` again.' });
                }
                if (session.moderatorId !== user.id) {
                    return interaction.editReply({ content: '❌ Only the administrator who initiated this command can open this setup.' });
                }

                await persistSession(session);
                await interaction.editReply(renderSessionView(session));

                session.bridgeMessage = interaction.message;
                await interaction.message.edit({
                    content: `🔒 <@${user.id}> is configuring moderation privately in their ephemeral dialog...`,
                    components: []
                }).catch(() => {});

                return;
            }

            if (customId.startsWith('open_unrestrict_ephemeral_')) {
                const modId = customId.replace('open_unrestrict_ephemeral_', '');
                if (user.id !== modId) {
                    return interaction.reply({
                        content: '❌ Only the administrator who initiated this command can view this picker.',
                        flags: MessageFlags.Ephemeral
                    });
                }

                const acked = await fastDeferEphemeral(interaction);
                if (!acked) return;

                const restrictedList = await getActiveRestrictedUsers(guild.id);
                if (!restrictedList || restrictedList.length === 0) {
                    return interaction.editReply({
                        content: 'ℹ️ There are currently **no restricted users** in the database for this server.'
                    });
                }

                const picker = buildUnrestrictPicker(restrictedList, user.id);
                await interaction.editReply(picker);

                await interaction.message.edit({
                    content: `🔒 <@${user.id}> is viewing the unrestrict picker privately...`,
                    components: []
                }).catch(() => {});

                return;
            }

            if (!customId.startsWith('step_')) return;

            const parts = customId.split('_');
            const sessionId = extractSessionId(customId);
            const opensModal = customId.startsWith('step_custom_reason_btn_');

            if (!opensModal) {
                await ackComponent(interaction);
            }

            const session = await loadSession(client, sessionId);

            if (!session) {
                if (opensModal) return replyExpired(interaction);
                return replyExpired(interaction);
            }

            if (session.moderatorId !== user.id) {
                return interaction.reply({
                    content: '❌ Only the administrator who started this wizard can interact with it.',
                    flags: MessageFlags.Ephemeral
                });
            }

            if (customId.startsWith('step_cancel_')) {
                if (session.bridgeMessage) {
                    session.bridgeMessage.delete().catch(() => {});
                }
                await forgetSession(sessionId);
                return interaction.update({
                    content: '✖️ Moderation wizard cancelled.',
                    embeds: [],
                    components: []
                });
            }

            if (customId.startsWith('step_nav_scope_')) {
                session.step = 'scope';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }
            if (customId.startsWith('step_nav_dur_')) {
                session.step = 'duration';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }
            if (customId.startsWith('step_nav_reason_')) {
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }
            if (customId.startsWith('step_nav_kick_policy_')) {
                session.step = 'policy';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }
            if (customId.startsWith('step_nav_kick_reason_')) {
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }

            if (customId.startsWith('step_scope_ch_')) {
                session.scope = 'channel';
                session.step = 'duration';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }
            if (customId.startsWith('step_scope_srv_')) {
                session.scope = 'server';
                session.step = 'duration';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }

            if (customId.startsWith('step_dur_perm_')) {
                session.isPermanent = true;
                session.expiresAt = null;
                session.durationMs = null;
                session.durationFormatted = 'Permanent';
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }

            if (customId.startsWith('step_dur_quick_')) {
                const presetType = parts[3];
                let ms = 3600 * 1000;
                if (presetType === '1h') ms = 3600 * 1000;
                else if (presetType === '1d') ms = 24 * 3600 * 1000;
                else if (presetType === '7d') ms = 7 * 24 * 3600 * 1000;
                else if (presetType === '30d') ms = 30 * 24 * 3600 * 1000;

                session.isPermanent = false;
                session.durationMs = ms;
                session.expiresAt = new Date(Date.now() + ms);
                session.durationFormatted = formatDurationMs(ms);
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }

            if (customId.startsWith('step_custom_reason_btn_')) {
                const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('./ModerationConstants');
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

            if (customId.startsWith('step_kick_policy_restrict_') || customId.startsWith('step_kick_policy_only_')) {
                session.restrictedRejoin = customId.startsWith('step_kick_policy_restrict_');
                session.step = 'reason';
                persistSession(session);
                return interaction.update(renderSessionView(session));
            }

            if (customId.startsWith('step_execute_')) {
                try {
                    await interaction.deferUpdate();
                } catch (deferErr) {
                    console.warn('[Moderation] deferUpdate notice on execute:', deferErr.message);
                }

                const { executeBan, executeMute, executeKick } = require('./ModerationExecution');

                if (session.action === 'ban') {
                    const res = await executeBan({
                        client,
                        guild: session.guild || guild,
                        channel: session.channel || interaction.channel,
                        targetUser: session.targetUser,
                        moderator: user,
                        scope: session.scope,
                        isPermanent: session.isPermanent,
                        expiresAt: session.expiresAt,
                        durationMs: session.durationMs,
                        durationFormatted: session.durationFormatted,
                        reason: session.reason || 'No reason provided'
                    });

                    if (session.bridgeMessage) {
                        session.bridgeMessage.delete().catch(() => {});
                    }
                    await forgetSession(sessionId);
                    try {
                        if (!res) {
                            await interaction.editReply({
                                content: `❌ Could not ban **${session.targetUser.tag}**: this user is protected.`,
                                embeds: [],
                                components: []
                            });
                            return;
                        }
                        await interaction.editReply({
                            content: `✅ **${session.targetUser.tag}** has been **banned** ${session.scope === 'channel' ? 'in this channel' : 'server-wide'}.\n• **Duration:** ${session.durationFormatted}\n• **Reason:** ${session.reason}`,
                            embeds: [],
                            components: []
                        });
                    } catch {}
                    return;
                } else if (session.action === 'mute') {
                    const res = await executeMute({
                        client,
                        guild: session.guild || guild,
                        channel: session.channel || interaction.channel,
                        targetUser: session.targetUser,
                        moderator: user,
                        scope: session.scope,
                        isPermanent: session.isPermanent,
                        expiresAt: session.expiresAt,
                        durationMs: session.durationMs,
                        durationFormatted: session.durationFormatted,
                        reason: session.reason || 'No reason provided'
                    });

                    if (session.bridgeMessage) {
                        session.bridgeMessage.delete().catch(() => {});
                    }
                    await forgetSession(sessionId);
                    try {
                        if (!res) {
                            await interaction.editReply({
                                content: `❌ Could not mute **${session.targetUser.tag}**: this user is protected.`,
                                embeds: [],
                                components: []
                            });
                            return;
                        }
                        await interaction.editReply({
                            content: `✅ **${session.targetUser.tag}** has been **muted** ${session.scope === 'channel' ? 'in this channel' : 'server-wide'}.\n• **Duration:** ${session.durationFormatted}\n• **Reason:** ${session.reason}`,
                            embeds: [],
                            components: []
                        });
                    } catch {}
                    return;
                } else if (session.action === 'kick') {
                    const res = await executeKick({
                        client,
                        guild: session.guild || guild,
                        targetUser: session.targetUser,
                        moderator: user,
                        reason: session.reason || 'No reason provided',
                        restrictedRejoin: session.restrictedRejoin
                    });

                    if (session.bridgeMessage) {
                        session.bridgeMessage.delete().catch(() => {});
                    }
                    await forgetSession(sessionId);
                    try {
                        if (!res) {
                            await interaction.editReply({
                                content: `❌ Could not kick **${session.targetUser.tag}**: this user is protected.`,
                                embeds: [],
                                components: []
                            });
                            return;
                        }
                        await interaction.editReply({
                            content: `✅ **${session.targetUser.tag}** has been **kicked** from the server.\n• **Restricted Rejoin:** ${session.restrictedRejoin ? '🚫 Yes (Blocked)' : '👟 No (Allowed)'}\n• **Reason:** ${session.reason}`,
                            embeds: [],
                            components: []
                        });
                    } catch {}
                    return;
                }
            }
        } catch (err) {
            console.error('[Moderation] Button handler error:', err);
            if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: '❌ Something went wrong with this moderation action. Please run the command again.',
                    flags: MessageFlags.Ephemeral
                }).catch(() => { });
            }
        }
    });
}

module.exports = {
    setupButtonHandler
};
