const {
    PermissionFlagsBits,
    getActiveRestrictedUsers,
    MODERATOR_ROLE_IDS
} = require('./ModerationConstants');
const {
    fastDeferEphemeral
} = require('./ModerationInteractionHelpers');
const {
    isAuthorizedAdmin,
    resolveUser
} = require('./ModerationHelpers');
const { checkModerationProtection } = require('./ModerationProtection');
const { modSessions, persistSession } = require('./ModerationSession');
const { renderSessionView, buildUnrestrictPicker } = require('./ModerationViewBuilders');
const { executeUnban, executeUnmute } = require('./ModerationExecution');

function setupSlashHandler(client) {
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isChatInputCommand()) return;

        const { commandName, guild, member, user, channel } = interaction;
        if (!['ban', 'mute', 'kick', 'unban', 'unbanned', 'unmute', 'unrestrict'].includes(commandName)) return;

        try {
            const acked = await fastDeferEphemeral(interaction);
            if (!acked) return;

            if (!isAuthorizedAdmin(member)) {
                return interaction.editReply({
                    content: `❌ You must have an authorized moderation role (<@&${MODERATOR_ROLE_IDS[0]}>, <@&${MODERATOR_ROLE_IDS[1]}>, or <@&${MODERATOR_ROLE_IDS[2]}>) or Administrator permissions to use moderation commands.`
                });
            }

            if (commandName === 'unrestrict') {
                const restrictedList = await getActiveRestrictedUsers(guild.id);
                if (!restrictedList || restrictedList.length === 0) {
                    return interaction.editReply({
                        content: 'ℹ️ There are currently **no restricted users** in the database for this server.'
                    });
                }

                const picker = buildUnrestrictPicker(restrictedList, user.id);
                return interaction.editReply(picker);
            }

            const userOption = interaction.options.get('user');
            let targetUser = userOption?.user || null;
            if (!targetUser && userOption?.value) {
                targetUser = await resolveUser(client, guild, userOption.value);
            }

            const reasonOption = interaction.options.getString('reason');

            if (!targetUser) {
                return interaction.editReply({ content: '❌ Invalid user provided.' });
            }

            if (targetUser.id === user.id) {
                return interaction.editReply({ content: '❌ You cannot moderate yourself.' });
            }

            if (['ban', 'mute', 'kick'].includes(commandName)) {
                const protection = await checkModerationProtection(guild, targetUser);
                if (protection.protected) {
                    return interaction.editReply({
                        content: `❌ **Cannot moderate this user:**\n${protection.reason}`
                    });
                }
            }

            if (commandName === 'unban' || commandName === 'unbanned') {
                await executeUnban({ client, guild, targetUser, moderator: user, reason: reasonOption || 'Unbanned via slash command' });
                return interaction.editReply({ content: `✅ Successfully unbanned **${targetUser.tag}**.` });
            }

            if (commandName === 'unmute') {
                await executeUnmute({ client, guild, targetUser, moderator: user, reason: reasonOption || 'Unmuted via slash command' });
                return interaction.editReply({ content: `✅ Successfully unmuted **${targetUser.tag}**.` });
            }

            const sessionId = `${user.id}_${Date.now()}`;
            const session = {
                sessionId,
                moderatorId: user.id,
                moderator: user,
                targetUser,
                targetUserId: targetUser.id,
                channelId: channel.id,
                channel,
                guildId: guild.id,
                guild,
                action: commandName,
                step: commandName === 'kick' ? 'policy' : 'scope',
                scope: 'server',
                isPermanent: true,
                durationMs: null,
                durationFormatted: 'Permanent',
                expiresAt: null,
                reason: reasonOption || '',
                restrictedRejoin: false
            };

            modSessions.set(sessionId, session);
            persistSession(session).catch(() => { });
            const view = renderSessionView(session);

            await interaction.editReply(view);
        } catch (slashErr) {
            if (slashErr.code === 10062 || slashErr.status === 404) {
                console.warn('[Moderation] Slash interaction expired (10062).');
                return;
            }
            console.error('[Moderation] Slash command error:', slashErr);
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({
                    content: '❌ Something went wrong starting the moderation wizard. Please try again.'
                }).catch(() => { });
            }
        }
    });
}

module.exports = {
    setupSlashHandler
};
