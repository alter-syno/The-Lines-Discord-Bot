const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferEphemeral,
    safeReply,
    initInviteOwners,
    saveInviteOwner,
    deleteInviteOwner,
    recordMemberJoinInvite,
    repairMissingInviterIds,
    INVITE_CHANNEL_ID,
    inviteCache,
    inviteOwners,
    memberInviters
} = require('./InviteConstants');
const { registerInviteInCache } = require('./InviteHelpers');
const { buildDiscordInviteUrl } = require('../../api/api');

function setupInvites(client) {
    initInviteOwners().then(() => {
        const map = new Map();
        for (const [, owner] of inviteOwners) {
            if (owner.username && owner.userId) {
                map.set(owner.username, owner.userId);
            }
        }
        if (map.size > 0) {
            repairMissingInviterIds(map);
        }
    }).catch(() => { });

    client.once('clientReady', async () => {
        for (const [, guild] of client.guilds.cache) {
            try {
                const invites = await guild.invites.fetch();
                invites.forEach(inv => {
                    inviteCache.set(inv.code, {
                        uses: inv.uses
                    });
                });
                console.log(`[Invite] Cached ${invites.size} invites for ${guild.name}`);
            } catch (error) {
                console.error(`[Invite] Could not cache invites for ${guild.name}:`, error.message);
            }
        }

        try {
            const channel = await client.channels.fetch(INVITE_CHANNEL_ID).catch(() => null);
            if (!channel) {
                console.warn('[Invite] Invite channel not found:', INVITE_CHANNEL_ID);
                return;
            }

            const messages = await channel.messages.fetch({ limit: 10 });
            const existing = messages.find(
                m => m.author.id === client.user.id && m.embeds.some(e => e.data?.title === '🔗 Invite Friends')
            );

            const embed = new EmbedBuilder()
                .setColor(0x2b2d31)
                .setTitle('🔗 Invite Friends')
                .setDescription(
                    `Want to bring your friends here?\n\n` +
                    `Click **Generate My Link** below to get your own personal invite link.\n` +
                    `Anyone who joins through your link will be credited to you.`
                )
                .setFooter({ text: 'The Lines · Invites' });

            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('generate_invite')
                        .setLabel('Generate My Link')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('🔗')
                );

            if (existing) {
                await existing.edit({ embeds: [embed], components: [row] });
            } else {
                await channel.send({ embeds: [embed], components: [row] });
            }

            console.log('[Invite] Invite panel posted');
        } catch (error) {
            console.error('[Invite] Error posting invite panel:', error);
        }
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;

        if (interaction.customId.startsWith('copy_link_')) {
            const code = interaction.customId.replace('copy_link_', '');
            const link = buildDiscordInviteUrl(code);
            return safeReply(interaction, {
                content: link,
                ephemeral: true
            });
        }

        if (interaction.customId !== 'generate_invite') return;
        if (!interaction.guild) return;

        await deferEphemeral(interaction);

        try {
            let existingCode = null;
            for (const [code, owner] of inviteOwners) {
                if (owner.userId === interaction.user.id) {
                    existingCode = code;
                    break;
                }
            }

            if (existingCode) {
                try {
                    const guildInvites = await interaction.guild.invites.fetch();
                    const discordInvite = guildInvites.get(existingCode);

                    if (discordInvite) {
                        const link = buildDiscordInviteUrl(existingCode);
                        const embed = new EmbedBuilder()
                            .setColor(0x57f287)
                            .setTitle('🔗 Your Invite Link')
                            .setDescription(
                                `Here is your personal permanent invite link:\n` +
                                `**${link}**\n\n` +
                                `• **Uses So Far:** **${discordInvite.uses}** members\n` +
                                `• **Status:** Active (Never Expires • Unlimited Uses)\n\n` +
                                `📱 *Mobile users: Long press the plain link below or tap the button to copy/share.*`
                            )
                            .setFooter({ text: 'The Lines · Invite Tracker' });

                        const linkRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setCustomId(`copy_link_${existingCode}`)
                                .setLabel('📋 Copy Link')
                                .setStyle(ButtonStyle.Success),
                            new ButtonBuilder()
                                .setLabel('Open / Share Link')
                                .setStyle(ButtonStyle.Link)
                                .setURL(link)
                                .setEmoji('🔗')
                        );

                        return interaction.editReply({
                            content: link,
                            embeds: [embed],
                            components: [linkRow]
                        });
                    } else {
                        inviteCache.delete(existingCode);
                        await deleteInviteOwner(existingCode);
                    }
                } catch {
                }
            }

            const invite = await interaction.channel.createInvite({
                maxAge: 0,
                maxUses: 0,
                unique: true,
                reason: `Personal invite for ${interaction.user.tag}`
            });

            await saveInviteOwner(invite.code, {
                userId: interaction.user.id,
                username: interaction.user.username
            });

            inviteCache.set(invite.code, { uses: 0 });

            const link = buildDiscordInviteUrl(invite.code);
            const embed = new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle('🔗 Your Invite Link')
                .setDescription(
                    `Here is your personal permanent invite link:\n` +
                    `**${link}**\n\n` +
                    `• **Status:** Active (Never Expires • Unlimited Uses)\n` +
                    `• Anyone who joins with this link is credited to your name!\n\n` +
                    `📱 *Mobile users: Long press the plain link below or tap the button to copy/share.*`
                )
                .setFooter({ text: 'The Lines · Invite Tracker' });

            const linkRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`copy_link_${invite.code}`)
                    .setLabel('📋 Copy Link')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setLabel('Open / Share Link')
                    .setStyle(ButtonStyle.Link)
                    .setURL(link)
                    .setEmoji('🔗')
            );

            await safeReply(interaction, {
                content: link,
                embeds: [embed],
                components: [linkRow]
            });
            console.log(`[Invite] Generated invite ${invite.code} for ${interaction.user.tag}`);
        } catch (error) {
            console.error('[Invite] Error generating invite:', error);
            await safeReply(interaction, {
                content: '❌ Could not generate an invite link. Make sure the bot has **Create Invite** permission.'
            });
        }
    });

    client.on('guildMemberAdd', async (member) => {
        try {
            const newInvites = await member.guild.invites.fetch();

            let usedCode = null;
            for (const [code, inv] of newInvites) {
                const cached = inviteCache.get(code);
                if (cached && inv.uses > cached.uses) {
                    usedCode = code;
                    break;
                }
            }

            if (!usedCode && member.guild.vanityURLCode) {
                try {
                    const vanity = await member.guild.fetchVanityData().catch(() => null);
                    const cachedVanity = inviteCache.get(member.guild.vanityURLCode);
                    if (vanity && cachedVanity && vanity.uses > cachedVanity.uses) {
                        usedCode = member.guild.vanityURLCode;
                    }
                } catch {}
            }

            newInvites.forEach(inv => {
                inviteCache.set(inv.code, { uses: inv.uses });
            });

            if (usedCode) {
                const owner = inviteOwners.get(usedCode);
                const discordInv = newInvites.get(usedCode);

                let inviterUsername = null;
                let inviterUserId = null;
                let showInviterName = true;

                if (owner) {
                    inviterUsername = owner.username;
                    inviterUserId = owner.userId;
                    showInviterName = owner.showInviterName !== false;
                } else if (discordInv?.inviter) {
                    inviterUsername = discordInv.inviter.username;
                    inviterUserId = discordInv.inviter.id;
                    showInviterName = true;
                } else if (usedCode === member.guild.vanityURLCode) {
                    inviterUsername = 'Server Vanity URL';
                    inviterUserId = 'vanity';
                    showInviterName = false;
                }

                const inviteLink = buildDiscordInviteUrl(usedCode);

                memberInviters.set(member.id, {
                    username: inviterUsername,
                    userId: inviterUserId,
                    code: usedCode,
                    link: inviteLink,
                    showInviterName: showInviterName
                });

                console.log(`[Invite] ${member.user.tag} joined via ${inviteLink} (Inviter: ${inviterUsername || 'Unknown'} [${inviterUserId || 'none'}])`);

                await recordMemberJoinInvite(usedCode, member, {
                    userId: inviterUserId,
                    username: inviterUsername,
                    showInviterName: showInviterName
                }).catch(err => console.error('[Invite] recordMemberJoinInvite error:', err.message));
            } else {
                console.log(`[Invite] Could not determine invite link for ${member.user.tag}`);
            }
        } catch (error) {
            console.error('[Invite] Error tracking invite on member join:', error);
        }
    });

    client.on('inviteCreate', (invite) => {
        inviteCache.set(invite.code, { uses: invite.uses });
    });

    client.on('inviteDelete', (invite) => {
        inviteCache.delete(invite.code);
    });
}

module.exports = {
    setupInvites
};
