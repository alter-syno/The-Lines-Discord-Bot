const {
    WELCOME_CHANNEL_ID,
    saveGoodbyeRecord,
    acquireEventLock,
    checkUserRestricted
} = require('./GoodbyeConstants');
const { resolveInviterForGoodbye, checkDuplicateGoodbye, cleanupDuplicateGoodbye, extractLeftRoles } = require('./GoodbyeHelpers');
const { buildGoodbyeEmbed } = require('./GoodbyeViewBuilders');

function setupGoodbye(client) {
    client.on('guildMemberRemove', async (member) => {
        try {
            const isRestricted = await checkUserRestricted(member.guild.id, member.id);
            if (isRestricted) {
                console.log(`[Goodbye] Member ${member.user?.tag || member.id} was restricted. Skipping goodbye message and record.`);
                return;
            }

            const lockAcquired = await acquireEventLock('goodbye', member.guild.id, member.id, 20);
            if (!lockAcquired) {
                console.log(`[Goodbye] Duplicate goodbye event detected for ${member.user?.tag || member.id}. Skipping.`);
                return;
            }

            const channel = await client.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null);

            const memberCount = member.guild.memberCount;
            const serverName = member.guild.name;
            const serverIcon = member.guild.iconURL?.({ dynamic: true, size: 128 }) || null;

            const inviterInfo = await resolveInviterForGoodbye(member, client);
            const invitedByText = inviterInfo.displayInviter ? `\nOriginally invited by **${inviterInfo.displayInviter}**` : '';

            let sentMessage = null;
            if (channel) {
                const alreadyPosted = await checkDuplicateGoodbye(channel, client, member);
                if (alreadyPosted) {
                    console.warn(`[Goodbye] Detected goodbye message already posted recently by another instance for ${member.user?.tag || member.id}. Skipping.`);
                    return;
                }

                const embed = buildGoodbyeEmbed(member, memberCount, serverName, serverIcon, inviterInfo.displayInviter);

                sentMessage = await channel.send({ embeds: [embed] });
                console.log(`[Goodbye] Sent goodbye message for ${member.user?.tag || member.id} (${memberCount} members remaining)`);

                if (sentMessage) {
                    await cleanupDuplicateGoodbye(channel, client, sentMessage, member);
                }
            } else {
                console.warn(`[Goodbye] Channel with ID ${WELCOME_CHANNEL_ID} not found.`);
            }

            const rolesList = extractLeftRoles(member);

            await saveGoodbyeRecord({
                userId: member.id,
                username: member.user?.username || member.displayName || 'Unknown',
                discriminator: member.user?.discriminator || '0',
                tag: member.user?.tag || (member.user?.username || 'Unknown'),
                globalName: member.user?.globalName || null,
                displayName: member.displayName || member.user?.username || '',
                avatarUrl: member.user?.displayAvatarURL?.({ dynamic: true, size: 256 }) || null,
                isBot: !!member.user?.bot,
                accountCreatedAt: member.user?.createdAt || null,
                joinedAt: member.joinedAt || null,
                leftAt: new Date(),
                roles: rolesList,
                guildId: member.guild.id,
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
                    user: member.user ? {
                        id: member.user.id,
                        username: member.user.username,
                        discriminator: member.user.discriminator,
                        tag: member.user.tag,
                        globalName: member.user.globalName,
                        bot: member.user.bot,
                        avatar: member.user.avatar,
                        createdAt: member.user.createdAt,
                        createdTimestamp: member.user.createdTimestamp
                    } : { id: member.id },
                    member: {
                        nickname: member.nickname,
                        displayName: member.displayName,
                        joinedAt: member.joinedAt,
                        joinedTimestamp: member.joinedTimestamp,
                        premiumSince: member.premiumSince,
                        roles: rolesList
                    },
                    guild: {
                        id: member.guild.id,
                        name: member.guild.name,
                        icon: member.guild.icon,
                        memberCount: member.guild.memberCount,
                        ownerId: member.guild.ownerId
                    },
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
        } catch (error) {
            console.error('[Goodbye] Error handling goodbye event:', error);
        }
    });
}

module.exports = {
    setupGoodbye
};
