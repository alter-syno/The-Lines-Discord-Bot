const { createModerationCase } = require('./ModerationConstants');
const { checkModerationProtection } = require('./ModerationProtection');
const { extractModeratorDetails } = require('./ModerationHelpers');
const { sendModerationAuditLog, sendUserModerationDM } = require('./ModerationAudit');
const { triggerBanOrKickNotice } = require('../../welcome/Ban');

async function executeBan({
    client,
    guild,
    channel,
    targetUser,
    moderator,
    scope = 'server',
    isPermanent = true,
    expiresAt = null,
    durationMs = null,
    durationFormatted = 'Permanent',
    reason = 'No reason provided'
}) {
    const protection = await checkModerationProtection(guild, targetUser);
    if (protection.protected) {
        console.warn(`[Moderation] Aborted ban on protected user ${targetUser.tag}: ${protection.reason}`);
        return null;
    }

    if (scope === 'channel' && channel) {
        await channel.permissionOverwrites.edit(targetUser.id, {
            ViewChannel: false,
            SendMessages: false,
            SendMessagesInThreads: false,
            AddReactions: false,
            AttachFiles: false,
            ReadMessageHistory: false
        }).catch(err => console.warn(`[Moderation] Overwrite edit failed: ${err.message}`));
    }

    await sendUserModerationDM({
        targetUser,
        guild,
        action: 'ban',
        reason,
        scope,
        isPermanent,
        expiresAt,
        durationFormatted,
        channel
    });

    const modDetails = await extractModeratorDetails(guild, moderator);

    const caseRecord = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'ban',
        scope,
        channelId: scope === 'channel' && channel ? channel.id : null,
        channelName: scope === 'channel' && channel ? channel.name : null,
        isPermanent,
        durationMs,
        durationFormatted,
        expiresAt,
        reason,
        active: true
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'ban',
        targetUser,
        moderator,
        scope,
        channel,
        isPermanent,
        expiresAt,
        durationFormatted,
        reason,
        caseId: caseRecord?.caseId
    });

    if (auditMsgId && caseRecord) {
        caseRecord.auditMessageId = auditMsgId;
        await caseRecord.save().catch(() => { });
    }

    return caseRecord;
}

async function executeMute({
    client,
    guild,
    channel,
    targetUser,
    moderator,
    scope = 'server',
    isPermanent = true,
    expiresAt = null,
    durationMs = null,
    durationFormatted = 'Permanent',
    reason = 'No reason provided'
}) {
    const protection = await checkModerationProtection(guild, targetUser);
    if (protection.protected) {
        console.warn(`[Moderation] Aborted mute on protected user ${targetUser.tag}: ${protection.reason}`);
        return null;
    }

    const member = await guild.members.fetch(targetUser.id).catch(() => null);

    if (scope === 'channel' && channel) {
        await channel.permissionOverwrites.edit(targetUser.id, {
            SendMessages: false,
            SendMessagesInThreads: false,
            AttachFiles: false
        }).catch(err => console.warn(`[Moderation] Mute overwrite edit failed: ${err.message}`));
    } else if (scope === 'server' && member) {
        if (!isPermanent && durationMs && durationMs <= 28 * 24 * 60 * 60 * 1000) {
            await member.timeout(durationMs, reason).catch(err =>
                console.warn(`[Moderation] Discord member timeout failed: ${err.message}`)
            );
        }
    }

    await sendUserModerationDM({
        targetUser,
        guild,
        action: 'mute',
        reason,
        scope,
        isPermanent,
        expiresAt,
        durationFormatted,
        channel
    });

    const modDetails = await extractModeratorDetails(guild, moderator);

    const caseRecord = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'mute',
        scope,
        channelId: scope === 'channel' && channel ? channel.id : null,
        channelName: scope === 'channel' && channel ? channel.name : null,
        isPermanent,
        durationMs,
        durationFormatted,
        expiresAt,
        reason,
        active: true
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'mute',
        targetUser,
        moderator,
        scope,
        channel,
        isPermanent,
        expiresAt,
        durationFormatted,
        reason,
        caseId: caseRecord?.caseId
    });

    if (auditMsgId && caseRecord) {
        caseRecord.auditMessageId = auditMsgId;
        await caseRecord.save().catch(() => { });
    }

    return caseRecord;
}

async function executeKick({
    client,
    guild,
    targetUser,
    moderator,
    reason = 'No reason provided',
    restrictedRejoin = false
}) {
    const protection = await checkModerationProtection(guild, targetUser);
    if (protection.protected) {
        console.warn(`[Moderation] Aborted kick on protected user ${targetUser.tag}: ${protection.reason}`);
        return null;
    }

    const member = await guild.members.fetch(targetUser.id).catch(() => null);

    await sendUserModerationDM({
        targetUser,
        guild,
        action: 'kick',
        reason,
        restrictedRejoin
    });

    if (member) {
        await member.kick(reason).catch(err => {
            console.error(`[Moderation] Failed to kick member: ${err.message}`);
        });
    }

    await triggerBanOrKickNotice({
        client,
        guild,
        user: targetUser,
        reason,
        isKick: true
    }).catch(err => console.error('[Moderation] Error triggering kick notice in Ban.js:', err));

    const modDetails = await extractModeratorDetails(guild, moderator);

    const caseRecord = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'kick',
        scope: 'server',
        isPermanent: true,
        reason,
        active: restrictedRejoin,
        restrictedRejoin
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'kick',
        targetUser,
        moderator,
        scope: 'server',
        reason,
        restrictedRejoin,
        caseId: caseRecord?.caseId
    });

    if (auditMsgId && caseRecord) {
        caseRecord.auditMessageId = auditMsgId;
        await caseRecord.save().catch(() => { });
    }

    return caseRecord;
}

async function executeUnban({ client, guild, targetUser, moderator, reason = 'Ban lifted by administrator' }) {
    const modDetails = await extractModeratorDetails(guild, moderator);

    const deactivatedCases = await deactivateActiveBans(
        guild.id,
        targetUser.id,
        modDetails.moderatorId,
        reason,
        null,
        {
            tag: modDetails.moderatorTag,
            displayName: modDetails.moderatorDisplayName,
            avatar: modDetails.moderatorAvatar,
            highestRole: modDetails.moderatorHighestRole?.name
        }
    );

    for (const c of deactivatedCases) {
        if (c.scope === 'channel' && c.channelId) {
            const ch = await guild.channels.fetch(c.channelId).catch(() => null);
            if (ch?.permissionOverwrites) {
                await ch.permissionOverwrites.delete(targetUser.id).catch(() => { });
            }
        }
    }

    await guild.bans.remove(targetUser.id, reason).catch(() => { });

    await sendUserModerationDM({ targetUser, guild, action: 'unban', reason });

    const unbanCase = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'unban',
        scope: 'server',
        isPermanent: true,
        reason,
        active: false
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'unban',
        targetUser,
        moderator,
        scope: 'server',
        reason,
        caseId: unbanCase?.caseId
    });

    if (auditMsgId && unbanCase) {
        unbanCase.auditMessageId = auditMsgId;
        await unbanCase.save().catch(() => { });
    }

    return deactivatedCases;
}

async function executeUnmute({ client, guild, targetUser, moderator, reason = 'Mute lifted by administrator' }) {
    const modDetails = await extractModeratorDetails(guild, moderator);

    const deactivatedCases = await deactivateActiveMutes(
        guild.id,
        targetUser.id,
        modDetails.moderatorId,
        reason,
        null,
        {
            tag: modDetails.moderatorTag,
            displayName: modDetails.moderatorDisplayName,
            avatar: modDetails.moderatorAvatar,
            highestRole: modDetails.moderatorHighestRole?.name
        }
    );

    const member = await guild.members.fetch(targetUser.id).catch(() => null);
    if (member && member.isCommunicationDisabled()) {
        await member.timeout(null, reason).catch(() => { });
    }

    for (const c of deactivatedCases) {
        if (c.scope === 'channel' && c.channelId) {
            const ch = await guild.channels.fetch(c.channelId).catch(() => null);
            if (ch?.permissionOverwrites) {
                await ch.permissionOverwrites.delete(targetUser.id).catch(() => { });
            }
        }
    }

    await sendUserModerationDM({ targetUser, guild, action: 'unmute', reason });

    const unmuteCase = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'unmute',
        scope: 'server',
        isPermanent: true,
        reason,
        active: false
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'unmute',
        targetUser,
        moderator,
        scope: 'server',
        reason,
        caseId: unmuteCase?.caseId
    });

    if (auditMsgId && unmuteCase) {
        unmuteCase.auditMessageId = auditMsgId;
        await unmuteCase.save().catch(() => { });
    }

    return deactivatedCases;
}

async function executeUnrestrict({ client, guild, targetUser, moderator, reason = 'Restriction lifted by administrator' }) {
    const modDetails = await extractModeratorDetails(guild, moderator);

    const deactivatedCases = await deactivateActiveRestrictions(
        guild.id,
        targetUser.id,
        modDetails.moderatorId,
        reason,
        {
            tag: modDetails.moderatorTag,
            displayName: modDetails.moderatorDisplayName,
            avatar: modDetails.moderatorAvatar,
            highestRole: modDetails.moderatorHighestRole?.name
        }
    );

    await sendUserModerationDM({ targetUser, guild, action: 'unrestrict', reason });

    const unrestrictCase = await createModerationCase({
        guildId: guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag || targetUser.username,
        username: targetUser.username,
        userAvatar: targetUser.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
        moderatorId: modDetails.moderatorId,
        moderatorTag: modDetails.moderatorTag,
        moderatorUsername: modDetails.moderatorUsername,
        moderatorDisplayName: modDetails.moderatorDisplayName,
        moderatorAvatar: modDetails.moderatorAvatar,
        moderatorHighestRole: modDetails.moderatorHighestRole,
        moderatorRoles: modDetails.moderatorRoles,
        action: 'unrestrict',
        scope: 'server',
        isPermanent: true,
        reason,
        active: false
    });

    const auditMsgId = await sendModerationAuditLog({
        client,
        guild,
        action: 'unrestrict',
        targetUser,
        moderator,
        scope: 'server',
        reason,
        caseId: unrestrictCase?.caseId
    });

    if (auditMsgId && unrestrictCase) {
        unrestrictCase.auditMessageId = auditMsgId;
        await unrestrictCase.save().catch(() => { });
    }

    return deactivatedCases;
}

module.exports = {
    executeBan,
    executeMute,
    executeKick,
    executeUnban,
    executeUnmute,
    executeUnrestrict
};
