const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    isUserBanned,
    isUserMuted,
    getActiveRestrictedUsers,
    SESSION_TTL_MS,
    userWarningCooldowns
} = require('./ModerationConstants');
const { isAuthorizedAdmin, resolveUser } = require('./ModerationHelpers');
const { checkModerationProtection } = require('./ModerationProtection');
const { persistSession, forgetSession } = require('./ModerationSession');
const { renderSessionView, buildUnrestrictPicker } = require('./ModerationViewBuilders');
const { executeUnban, executeUnmute, executeUnrestrict } = require('./ModerationExecution');

function setupMessageHandler(client) {
    client.on('messageCreate', async (message) => {
        if (!message.guild || message.author.bot) return;

        const { guild, channel, author, member } = message;

        const activeBan = isUserBanned(guild.id, author.id, channel.id);
        if (activeBan) {
            await message.delete().catch(() => { });

            const cdKey = `${author.id}:ban`;
            const lastWarn = userWarningCooldowns.get(cdKey) || 0;
            const now = Date.now();

            if (now - lastWarn > 10_000) {
                userWarningCooldowns.set(cdKey, now);

                const scopeText = activeBan.scope === 'channel' ? `in <#${channel.id}>` : 'server-wide';
                const expiryText = activeBan.expiresAt
                    ? `\n• **Expires:** <t:${Math.floor(new Date(activeBan.expiresAt).getTime() / 1000)}:R>`
                    : '';

                const ephemeralAlert = await channel.send({
                    content: `🚫 <@${author.id}>, you are currently **banned** ${scopeText}.\n• **Reason:** \`${activeBan.reason}\`${expiryText}\n*Your messages and reactions are not permitted.*`
                }).catch(() => null);

                if (ephemeralAlert) {
                    setTimeout(() => ephemeralAlert.delete().catch(() => { }), 5000);
                }

                await author.send({
                    content: `⚠️ Your message in **#${channel.name}** was deleted because you are currently banned ${scopeText}.\n• **Reason:** ${activeBan.reason}${expiryText}`
                }).catch(() => { });
            }
            return;
        }

        const activeMute = isUserMuted(guild.id, author.id, channel.id);
        if (activeMute) {
            await message.delete().catch(() => { });

            const cdKey = `${author.id}:mute`;
            const lastWarn = userWarningCooldowns.get(cdKey) || 0;
            const now = Date.now();

            if (now - lastWarn > 10_000) {
                userWarningCooldowns.set(cdKey, now);

                const scopeText = activeMute.scope === 'channel' ? `in <#${channel.id}>` : 'server-wide';
                const expiryText = activeMute.expiresAt
                    ? `\n• **Expires:** <t:${Math.floor(new Date(activeMute.expiresAt).getTime() / 1000)}:R>`
                    : '';

                const ephemeralAlert = await channel.send({
                    content: `🔇 <@${author.id}>, you are currently **muted** ${scopeText}.\n• **Reason:** \`${activeMute.reason}\`${expiryText}\n*Sending messages and attachments is restricted.*`
                }).catch(() => null);

                if (ephemeralAlert) {
                    setTimeout(() => ephemeralAlert.delete().catch(() => { }), 5000);
                }

                await author.send({
                    content: `⚠️ Your message in **#${channel.name}** was deleted because you are currently muted ${scopeText}.\n• **Reason:** ${activeMute.reason}${expiryText}`
                }).catch(() => { });
            }
            return;
        }

        const content = message.content.trim();
        const lower = content.toLowerCase();

        const isBanCmd = lower.startsWith('/ban ') || lower === '/ban' || lower.startsWith('!ban ') || lower === '!ban';
        const isMuteCmd = lower.startsWith('/mute ') || lower === '/mute' || lower.startsWith('!mute ') || lower === '!mute';
        const isKickCmd = lower.startsWith('/kick ') || lower === '/kick' || lower.startsWith('!kick ') || lower === '!kick';
        const isUnbanCmd = lower.startsWith('/unban ') || lower.startsWith('/unbanned ') || lower.startsWith('!unban ') || lower.startsWith('!unbanned ');
        const isUnmuteCmd = lower.startsWith('/unmute ') || lower === '/unmute' || lower.startsWith('!unmute ') || lower === '!unmute';
        const isUnrestrictCmd = lower.startsWith('/unrestrict ') || lower === '/unrestrict' || lower.startsWith('!unrestrict ') || lower === '!unrestrict';

        if (!isBanCmd && !isMuteCmd && !isKickCmd && !isUnbanCmd && !isUnmuteCmd && !isUnrestrictCmd) {
            return;
        }

        if (!isAuthorizedAdmin(member)) {
            await message.delete().catch(() => { });

            await author.send({
                content: `❌ You do not have permission to use moderation commands in **${guild.name}**.`
            }).catch(() => { });
            return;
        }

        await message.delete().catch(() => { });

        const parts = content.split(/\s+/);
        const rawTarget = parts[1];
        const rawReason = parts.slice(2).join(' ').trim();

        if (isUnrestrictCmd && !rawTarget) {
            const restrictedList = await getActiveRestrictedUsers(guild.id);
            if (!restrictedList || restrictedList.length === 0) {
                const noRestricted = await channel.send({
                    content: `ℹ️ <@${author.id}>, there are currently **no restricted users** in the database for this server.`
                }).catch(() => null);
                if (noRestricted) setTimeout(() => noRestricted.delete().catch(() => { }), 6000);
                return;
            }

            const bridgeRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`open_unrestrict_ephemeral_${author.id}`)
                    .setLabel('🔒 View Restricted Members (Only You Can See This)')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🔓')
            );

            const promptMsg = await channel.send({
                content: `🔒 <@${author.id}>, click below to open your private unrestrict picker:`,
                components: [bridgeRow]
            }).catch(() => null);

            if (promptMsg) {
                setTimeout(() => promptMsg.delete().catch(() => { }), SESSION_TTL_MS);
            }
            return;
        }

        if (!rawTarget) {
            const helper = await channel.send({
                content: `ℹ️ **Usage:** \`${parts[0]} @user [reason]\`\nExample: \`${parts[0]} @Member Rule violation\``
            }).catch(() => null);
            if (helper) setTimeout(() => helper.delete().catch(() => { }), 6000);
            return;
        }

        const targetUser = await resolveUser(client, guild, rawTarget);
        if (!targetUser) {
            const warn = await channel.send({
                content: `❌ Could not find user \`${rawTarget}\`. Please mention a valid user or provide their ID.`
            }).catch(() => null);
            if (warn) setTimeout(() => warn.delete().catch(() => { }), 5000);
            return;
        }

        if (targetUser.id === author.id) {
            const warn = await channel.send({
                content: '❌ You cannot moderate yourself.'
            }).catch(() => null);
            if (warn) setTimeout(() => warn.delete().catch(() => { }), 5000);
            return;
        }

        if (isBanCmd || isMuteCmd || isKickCmd) {
            const protection = await checkModerationProtection(guild, targetUser);
            if (protection.protected) {
                const warn = await channel.send({
                    content: `❌ **Cannot moderate this user:**\n${protection.reason}`
                }).catch(() => null);
                if (warn) setTimeout(() => warn.delete().catch(() => { }), 6000);
                return;
            }
        }

        if (isUnbanCmd) {
            await executeUnban({ client, guild, targetUser, moderator: author, reason: rawReason || 'Unbanned via command' });
            const conf = await channel.send({ content: `✅ <@${author.id}> unbanned **${targetUser.tag}**.` }).catch(() => null);
            if (conf) setTimeout(() => conf.delete().catch(() => { }), 6000);
            return;
        }

        if (isUnmuteCmd) {
            await executeUnmute({ client, guild, targetUser, moderator: author, reason: rawReason || 'Unmuted via command' });
            const conf = await channel.send({ content: `✅ <@${author.id}> unmuted **${targetUser.tag}**.` }).catch(() => null);
            if (conf) setTimeout(() => conf.delete().catch(() => { }), 6000);
            return;
        }

        if (isUnrestrictCmd) {
            await executeUnrestrict({ client, guild, targetUser, moderator: author, reason: rawReason || 'Rejoin restriction lifted via command' });
            const conf = await channel.send({ content: `✅ <@${author.id}> lifted rejoin restriction for **${targetUser.tag}**.` }).catch(() => null);
            if (conf) setTimeout(() => conf.delete().catch(() => { }), 6000);
            return;
        }

        const sessionId = `${author.id}_${Date.now()}`;
        const session = {
            sessionId,
            moderatorId: author.id,
            moderator: author,
            targetUser,
            targetUserId: targetUser.id,
            channelId: channel.id,
            channel,
            guildId: guild.id,
            guild,
            action: isBanCmd ? 'ban' : isMuteCmd ? 'mute' : 'kick',
            step: isKickCmd ? 'policy' : 'scope',
            scope: 'server',
            isPermanent: true,
            durationMs: null,
            durationFormatted: 'Permanent',
            expiresAt: null,
            reason: rawReason || '',
            restrictedRejoin: false
        };

        await persistSession(session);

        const actionLabel = session.action === 'ban' ? 'Ban' : session.action === 'mute' ? 'Mute' : 'Kick';
        const bridgeRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`open_mod_ephemeral_${sessionId}`)
                .setLabel(`🔒 Open Private ${actionLabel} Setup (Only You Can See This)`)
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🔒')
        );

        const promptMsg = await channel.send({
            content: `🔒 <@${author.id}>, click below to open the private moderation wizard for **${targetUser.tag}**:`,
            components: [bridgeRow]
        }).catch(() => null);

        if (promptMsg) {
            setTimeout(() => {
                promptMsg.delete().catch(() => { });
            }, SESSION_TTL_MS);
        }
    });
}

module.exports = {
    setupMessageHandler
};
