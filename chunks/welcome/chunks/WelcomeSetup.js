const {
    WELCOME_CHANNEL_ID,
    saveWelcomeRecord,
    acquireEventLock,
    checkUserRestricted
} = require('./WelcomeConstants');
const { resolveInviter, checkDuplicateWelcome, cleanupDuplicateWelcome, extractMemberRoles } = require('./WelcomeHelpers');
const { buildWelcomeEmbed, buildWelcomeRow } = require('./WelcomeViewBuilders');

function setupWelcome(client) {
    client.on('guildMemberAdd', async (member) => {
        try {
            const isRestricted = await checkUserRestricted(member.guild.id, member.id);
            if (isRestricted) {
                console.log(`[Welcome] Member ${member.user?.tag || member.id} is restricted from rejoining. Skipping greetings and record.`);
                return;
            }

            const lockAcquired = await acquireEventLock('welcome', member.guild.id, member.id, 20);
            if (!lockAcquired) {
                console.log(`[Welcome] Duplicate welcome event detected for ${member.user?.tag || member.id}. Skipping.`);
                return;
            }

            const channel = await client.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null);

            const memberCount = member.guild.memberCount;
            const serverName = member.guild.name;
            const serverIcon = member.guild.iconURL({ dynamic: true, size: 128 });

            const inviterInfo = await resolveInviter(member, client);
            const invitedByText = inviterInfo.displayInviter ? `\n**${inviterInfo.displayInviter}** invited you to join` : '';

            let sentMessage = null;
            if (channel) {
                const alreadyPosted = await checkDuplicateWelcome(channel, client, member);
                if (alreadyPosted) {
                    console.warn(`[Welcome] Detected welcome message already posted recently by another instance for ${member.user.tag}. Skipping.`);
                    return;
                }

                const embed = buildWelcomeEmbed(member, memberCount, serverName, serverIcon, inviterInfo.displayInviter);
                const row = buildWelcomeRow(member.guild.id);

                sentMessage = await channel.send({ embeds: [embed], components: [row] });
                console.log(`[Welcome] Sent welcome message for ${member.user.tag} (member #${memberCount})${inviterInfo.realInviter ? ` — invited by ${inviterInfo.realInviter}` : ''}`);

                if (sentMessage) {
                    await cleanupDuplicateWelcome(channel, client, sentMessage, member);
                }
            } else {
                console.warn(`[Welcome] Channel with ID ${WELCOME_CHANNEL_ID} not found.`);
            }

            const rolesList = extractMemberRoles(member);

            await saveWelcomeRecord({
                userId: member.id,
                username: member.user?.username || 'Unknown',
                discriminator: member.user?.discriminator || '0',
                tag: member.user?.tag || (member.user?.username || 'Unknown'),
                globalName: member.user?.globalName || null,
                displayName: member.displayName || member.user?.username || '',
                avatarUrl: member.user.displayAvatarURL({ dynamic: true, size: 512 }),
                isBot: !!member.user?.bot,
                accountCreatedAt: member.user?.createdAt || null,
                joinedAt: member.joinedAt || new Date(),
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
                    user: {
                        id: member.user?.id,
                        username: member.user?.username,
                        discriminator: member.user?.discriminator,
                        tag: member.user?.tag,
                        globalName: member.user?.globalName,
                        bot: member.user?.bot,
                        avatar: member.user?.avatar,
                        createdAt: member.user?.createdAt,
                        createdTimestamp: member.user?.createdTimestamp
                    },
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
            console.error('[Welcome] Error handling welcome event:', error);
        }
    });
}

module.exports = {
    setupWelcome
};
