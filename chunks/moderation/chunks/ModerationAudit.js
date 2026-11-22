const {
    EmbedBuilder,
    AUDIT_LOG_CHANNEL_ID
} = require('./ModerationConstants');
const { extractModeratorDetails } = require('./ModerationHelpers');

async function sendModerationAuditLog({
    client,
    guild,
    action,
    targetUser,
    moderator,
    scope = 'server',
    channel = null,
    isPermanent = true,
    expiresAt = null,
    durationFormatted = 'Permanent',
    reason = 'No reason provided',
    restrictedRejoin = false,
    extraInfo = null,
    caseId = null
}) {
    try {
        const auditChannel = await client.channels.fetch(AUDIT_LOG_CHANNEL_ID).catch(() => null);
        if (!auditChannel) {
            console.warn(`[Moderation] Audit log channel ${AUDIT_LOG_CHANNEL_ID} not found.`);
            return;
        }

        const modDetails = await extractModeratorDetails(guild, moderator);

        let color = 0x2b2d31;
        let actionTitle = 'Moderation Action';
        let restrictionDetails = 'Standard enforcement';

        switch (action.toLowerCase()) {
            case 'ban':
                color = 0xed4245;
                actionTitle = '🚫 Member Banned';
                restrictionDetails = scope === 'channel'
                    ? '• Cannot read channel message history\n• Cannot send messages\n• Cannot attach files/media\n• Cannot add reactions'
                    : '• Server-wide communication isolation\n• Cannot view/read channels\n• Cannot send messages or attachments\n• Cannot add reactions';
                break;
            case 'mute':
                color = 0xe67e22;
                actionTitle = '🔇 Member Muted';
                restrictionDetails = '• Cannot send messages\n• Cannot attach files or media\n• Read & reaction history remains intact';
                break;
            case 'kick':
                color = 0xf1c40f;
                actionTitle = '👟 Member Kicked';
                restrictionDetails = restrictedRejoin
                    ? '• Kicked from server\n• 🚫 **Restricted from rejoining** (future join attempts automatically rejected)'
                    : '• Kicked from server\n• Rejoining allowed via invite';
                break;
            case 'unban':
                color = 0x2ecc71;
                actionTitle = '✅ Member Unbanned';
                restrictionDetails = '• Ban restrictions removed\n• Permissions restored';
                break;
            case 'unmute':
                color = 0x2ecc71;
                actionTitle = '🔊 Member Unmuted';
                restrictionDetails = '• Mute removed\n• Message & attachment sending restored';
                break;
            case 'unrestrict':
                color = 0x2ecc71;
                actionTitle = '🔓 Member Restriction Lifted';
                restrictionDetails = '• Rejoin restriction removed\n• User is allowed to rejoin the server';
                break;
            case 'rejoin_blocked':
                color = 0x9b59b6;
                actionTitle = '🚫 Restricted Rejoin Blocked';
                restrictionDetails = '• Blacklisted user attempted to join\n• Bot automatically kicked user and sent DM alert';
                break;
        }

        const scopeLabel = scope === 'channel' && channel
            ? `📍 Channel: <#${channel.id}> (\`#${channel.name}\`)`
            : '🌐 Entire Server (All Channels)';

        const durationText = isPermanent
            ? '♾️ **Permanent**'
            : `⏱️ **Temporary** (${durationFormatted})\n• **Expires:** <t:${Math.floor(new Date(expiresAt).getTime() / 1000)}:F> (<t:${Math.floor(new Date(expiresAt).getTime() / 1000)}:R>)`;

        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(actionTitle)
            .setThumbnail(targetUser?.displayAvatarURL?.({ dynamic: true, size: 256 }) || null);

        if (moderator && modDetails.moderatorAvatar) {
            embed.setAuthor({
                name: `Moderator: ${modDetails.moderatorDisplayName} (@${modDetails.moderatorUsername})`,
                iconURL: modDetails.moderatorAvatar
            });
        }

        const modRolesFormatted = modDetails.moderatorRoles.length > 0
            ? modDetails.moderatorRoles.slice(0, 4).map(r => `<@&${r.id}>`).join(' ')
            : '`Administrator`';

        const moderatorFieldValue = moderator ? (
            `• **Mention:** <@${moderator.id}>\n` +
            `• **Username:** \`${modDetails.moderatorTag}\` (\`${moderator.id}\`)\n` +
            `• **Display Name:** **${modDetails.moderatorDisplayName}**\n` +
            `• **Highest Role:** ${modDetails.moderatorHighestRole ? `<@&${modDetails.moderatorHighestRole.id}> (\`${modDetails.moderatorHighestRole.name}\`)` : '`None`'}\n` +
            `• **Staff Roles:** ${modRolesFormatted}`
        ) : '🤖 **System Automated Guard**';

        const targetUserFieldValue = targetUser ? (
            `• **Mention:** <@${targetUser.id}>\n` +
            `• **Username:** \`${targetUser.tag || targetUser.username}\` (\`${targetUser.id}\`)\n` +
            `• **Account Created:** <t:${Math.floor((targetUser.createdTimestamp || Date.now()) / 1000)}:R>`
        ) : 'Unknown User';

        embed.addFields(
            {
                name: '👤 Target User',
                value: targetUserFieldValue,
                inline: false
            },
            {
                name: '🛡️ Admin / Moderator In Charge',
                value: moderatorFieldValue,
                inline: false
            },
            {
                name: '📍 Scope',
                value: scopeLabel,
                inline: true
            },
            {
                name: '⏱️ Duration',
                value: durationText,
                inline: true
            },
            {
                name: '📋 Enforced Restrictions',
                value: restrictionDetails,
                inline: false
            },
            {
                name: '📝 Reason',
                value: `\`\`\`${reason || 'No reason provided'}\`\`\``,
                inline: false
            }
        );

        embed.setFooter({
            text: `The Lines · Moderation Audit Log${caseId ? ` · Case #${caseId}` : ''}`,
            iconURL: modDetails.moderatorAvatar || guild?.iconURL?.({ dynamic: true }) || null
        }).setTimestamp();

        if (extraInfo) {
            embed.addFields({ name: 'ℹ️ Additional Details', value: extraInfo, inline: false });
        }

        const auditMsg = await auditChannel.send({ embeds: [embed] });
        return auditMsg?.id || null;
    } catch (err) {
        console.error('[Moderation] Error sending audit log:', err);
        return null;
    }
}

async function sendUserModerationDM({
    targetUser,
    guild,
    action,
    reason,
    scope = 'server',
    isPermanent = true,
    expiresAt = null,
    durationFormatted = 'Permanent',
    restrictedRejoin = false,
    channel = null
}) {
    if (!targetUser) return false;
    try {
        let color = 0xed4245;
        let description = '';

        const scopeText = scope === 'channel' && channel
            ? `in channel **#${channel.name}**`
            : `in **${guild.name}**`;

        const durationText = isPermanent
            ? 'Permanent'
            : `Temporary (${durationFormatted}) - Expires <t:${Math.floor(new Date(expiresAt).getTime() / 1000)}:R>`;

        if (action === 'ban') {
            description = `You have been **banned** ${scopeText}.\n\n` +
                `• **Scope:** ${scope === 'channel' ? `Channel (#${channel?.name})` : 'Entire Server'}\n` +
                `• **Duration:** ${durationText}\n` +
                `• **Reason:** ${reason}\n\n` +
                `*While banned, you cannot send messages, attach files, add reactions, or view message history in the banned scope.*`;
        } else if (action === 'mute') {
            color = 0xe67e22;
            description = `You have been **muted** ${scopeText}.\n\n` +
                `• **Scope:** ${scope === 'channel' ? `Channel (#${channel?.name})` : 'Entire Server'}\n` +
                `• **Duration:** ${durationText}\n` +
                `• **Reason:** ${reason}\n\n` +
                `*While muted, you cannot send text messages or attachments.*`;
        } else if (action === 'kick') {
            color = 0xf1c40f;
            description = `You have been **kicked** from **${guild.name}**.\n\n` +
                `• **Reason:** ${reason}\n` +
                `• **Rejoin Status:** ${restrictedRejoin ? '🚫 **Restricted** (You are not permitted to rejoin)' : '✅ Not restricted (You may rejoin with a valid invite)'}`;
        } else if (action === 'unban') {
            color = 0x2ecc71;
            description = `You have been **unbanned** from **${guild.name}**.\n\n` +
                `• **Reason:** ${reason}\n\n` +
                `Your access and permissions have been restored.`;
        } else if (action === 'unmute') {
            color = 0x2ecc71;
            description = `You have been **unmuted** in **${guild.name}**.\n\n` +
                `• **Reason:** ${reason}\n\n` +
                `You are now able to send messages and attachments.`;
        } else if (action === 'unrestrict') {
            color = 0x2ecc71;
            description = `Your restriction from joining **${guild.name}** has been lifted.\n\n` +
                `• **Reason:** ${reason}\n\n` +
                `You are now welcome to rejoin the server with an invite link.`;
        }

        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(`Notification from ${guild.name}`)
            .setDescription(description)
            .setThumbnail(guild.iconURL?.({ dynamic: true, size: 128 }) || null)
            .setFooter({ text: `${guild.name} Moderation System` })
            .setTimestamp();

        await targetUser.send({ embeds: [embed] });
        return true;
    } catch {
        return false;
    }
}

module.exports = {
    sendModerationAuditLog,
    sendUserModerationDM
};
