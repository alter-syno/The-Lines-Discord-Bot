const {
    WELCOME_CHANNEL_ID,
    saveBanRecord,
    acquireEventLock
} = require('./BanConstants');
const { resolveInviterForBan, checkDuplicateBanOrKick, cleanupDuplicateBanOrKick } = require('./BanHelpers');
const { buildBanOrKickEmbed } = require('./BanViewBuilders');

async function triggerBanOrKickNotice({ client, guild, user, reason = 'No reason provided', isKick = false }) {
    try {
        const actionType = isKick ? 'kick' : 'ban';
        const lockAcquired = await acquireEventLock(actionType, guild.id, user.id, 20);
        if (!lockAcquired) {
            console.log(`[Ban] Duplicate ${actionType} event detected for ${user?.tag || user.id}. Skipping.`);
            return null;
        }

        const channel = await client.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null);

        const memberCount = guild.memberCount;
        const serverName = guild.name;
        const serverIcon = guild.iconURL?.({ dynamic: true, size: 128 }) || null;

        const inviterInfo = await resolveInviterForBan(user, guild, client);
        const invitedByText = inviterInfo.displayInviter ? `\nOriginally invited by **${inviterInfo.displayInviter}**` : '';

        let sentMessage = null;
        const actionTitle = isKick ? 'A member has been kicked' : 'A member has been banned';
        const actionWord = isKick ? 'kicked' : 'banned';

        if (channel) {
            const alreadyPosted = await checkDuplicateBanOrKick(channel, client, user, actionTitle);
            if (alreadyPosted) {
                console.warn(`[Ban] Detected ${actionWord} message already posted recently for ${user.tag}. Skipping.`);
                return null;
            }

            const embed = buildBanOrKickEmbed(user, memberCount, serverName, serverIcon, inviterInfo.displayInviter, reason, isKick);

            sentMessage = await channel.send({ embeds: [embed] });
            console.log(`[Ban] Sent ${actionWord} message for ${user.tag} (${memberCount} members remaining)`);

            if (sentMessage) {
                await cleanupDuplicateBanOrKick(channel, client, sentMessage, user, actionTitle);
            }
        } else {
            console.warn(`[Ban] Channel with ID ${WELCOME_CHANNEL_ID} not found.`);
        }

        await saveBanRecord({
            userId: user.id,
            username: user.username,
            discriminator: user.discriminator || '0',
            tag: user.tag || user.username,
            globalName: user.globalName || null,
            avatarUrl: user?.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
            isBot: !!user.bot,
            accountCreatedAt: user.createdAt || null,
            bannedAt: new Date(),
            reason: reason,
            guildId: guild.id,
            guildName: serverName,
            guildIconUrl: serverIcon,
            memberCount: memberCount,
            inviter: inviterInfo.realInviter || null,
            inviterId: inviterInfo.inviterId || null,
            inviteCode: inviterInfo.inviteCode || null,
            inviteLink: inviterInfo.inviteLink || null,
            showInviterName: inviterInfo.showInviterName,
            channelId: channel?.id || WELCOME_CHANNEL_ID,
            messageId: sentMessage?.id || null,
            rawDetails: {
                type: actionType,
                user: {
                    id: user.id,
                    username: user.username,
                    discriminator: user.discriminator,
                    tag: user.tag,
                    globalName: user.globalName,
                    bot: user.bot,
                    avatar: user.avatar,
                    createdAt: user.createdAt,
                    createdTimestamp: user.createdTimestamp
                },
                guild: {
                    id: guild.id,
                    name: guild.name,
                    icon: guild.icon,
                    memberCount: guild.memberCount,
                    ownerId: guild.ownerId
                },
                reason: reason,
                inviter: inviterInfo.realInviter || null,
                inviterId: inviterInfo.inviterId || null,
                inviteCode: inviterInfo.inviteCode || null,
                inviteLink: inviterInfo.inviteLink || null,
                showInviterName: inviterInfo.showInviterName,
                displayInviter: inviterInfo.displayInviter || null,
                channelId: channel?.id || WELCOME_CHANNEL_ID,
                messageId: sentMessage?.id || null
            }
        });

        return sentMessage;
    } catch (error) {
        console.error('[Ban] Error handling ban/kick notice:', error);
        return null;
    }
}

module.exports = {
    triggerBanOrKickNotice
};
