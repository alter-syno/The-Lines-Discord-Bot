const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    deferUpdate,
    safeReply,
    safeUpdate,
    ADMIN_COMMAND_CHANNEL_ID,
    AUDIT_LOG_CHANNEL_ID,
    WELCOME_LANDING_CHANNEL_ID,
    inviteSessions,
    saveInviteOwner,
    registerInviteInCache
} = require('./BotInviteConstants');
const { getSession, createOrResetSession, formatDuration, hasPermission } = require('./BotInviteHelpers');
const { buildPermanentStep, buildExpireStep, buildLimitStep, buildUsesStep, buildNameStep } = require('./BotInviteViewBuilders');

async function handleInteraction(interaction, client) {
    if (interaction.isChatInputCommand() && interaction.commandName === 'invite') {
        if (interaction.replied || interaction.deferred) return;

        if (interaction.channelId !== ADMIN_COMMAND_CHANNEL_ID) {
            return safeReply(interaction, {
                content: `❌ This command can only be used in <#${ADMIN_COMMAND_CHANNEL_ID}>.`,
                ephemeral: true
            });
        }

        if (!hasPermission(interaction.member, interaction.guild)) {
            return safeReply(interaction, {
                content: '❌ You do not have permission to use this command. Accessible only to authorized staff roles.',
                ephemeral: true
            });
        }

        const inputPassword = interaction.options.getString('password', true).trim();
        const expectedPassword = process.env.INVITE_PASSWORD || 'invite123';

        if (inputPassword !== expectedPassword) {
            return safeReply(interaction, {
                content: '❌ Invalid authorization password.',
                ephemeral: true
            });
        }

        createOrResetSession(interaction.user.id);
        const stepView = buildPermanentStep(interaction.user);
        return safeReply(interaction, {
            ...stepView,
            ephemeral: true
        });
    }

    if (interaction.isButton() && interaction.customId.startsWith('open_botinvite_ephemeral_')) {
        const targetUserId = interaction.customId.replace('open_botinvite_ephemeral_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        try {
            await interaction.message?.delete().catch(() => {});
        } catch {}

        createOrResetSession(interaction.user.id);
        const stepView = buildPermanentStep(interaction.user);
        return safeReply(interaction, {
            ...stepView,
            ephemeral: true
        });
    }

    if (interaction.isButton() && interaction.customId.startsWith('botinv_cancel_')) {
        const targetUserId = interaction.customId.replace('botinv_cancel_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        inviteSessions.delete(interaction.user.id);
        return safeUpdate(interaction, {
            content: '❌ Invite creation cancelled.',
            embeds: [],
            components: []
        });
    }

    if (interaction.isButton() && (interaction.customId.startsWith('botinv_perm_yes_') || interaction.customId.startsWith('botinv_perm_no_'))) {
        const isYes = interaction.customId.startsWith('botinv_perm_yes_');
        const targetUserId = interaction.customId.replace(isYes ? 'botinv_perm_yes_' : 'botinv_perm_no_', '');

        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        if (isYes) {
            session.isPermanent = true;
            session.maxAge = 0;
            session.updatedAt = Date.now();
            const nextStep = buildLimitStep(interaction.user, session);
            return safeUpdate(interaction, nextStep);
        } else {
            session.isPermanent = false;
            session.updatedAt = Date.now();
            const nextStep = buildExpireStep(interaction.user);
            return safeUpdate(interaction, nextStep);
        }
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('botinv_expire_sel_')) {
        const targetUserId = interaction.customId.replace('botinv_expire_sel_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        const seconds = parseInt(interaction.values[0], 10) || 86400;
        session.maxAge = seconds;
        session.isPermanent = false;
        session.updatedAt = Date.now();

        const nextStep = buildLimitStep(interaction.user, session);
        return safeUpdate(interaction, nextStep);
    }

    if (interaction.isButton() && (interaction.customId.startsWith('botinv_limit_no_') || interaction.customId.startsWith('botinv_limit_yes_'))) {
        const isNoLimit = interaction.customId.startsWith('botinv_limit_no_');
        const targetUserId = interaction.customId.replace(isNoLimit ? 'botinv_limit_no_' : 'botinv_limit_yes_', '');

        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        if (isNoLimit) {
            session.hasLimit = false;
            session.maxUses = 0;
            session.updatedAt = Date.now();
            const nextStep = buildNameStep(interaction.user, session, client);
            return safeUpdate(interaction, nextStep);
        } else {
            session.hasLimit = true;
            session.updatedAt = Date.now();
            const nextStep = buildUsesStep(interaction.user);
            return safeUpdate(interaction, nextStep);
        }
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('botinv_uses_sel_')) {
        const targetUserId = interaction.customId.replace('botinv_uses_sel_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        const count = parseInt(interaction.values[0], 10) || 1;
        session.maxUses = count;
        session.hasLimit = true;
        session.updatedAt = Date.now();

        const nextStep = buildNameStep(interaction.user, session, client);
        return safeUpdate(interaction, nextStep);
    }

    if (interaction.isButton() && interaction.customId.startsWith('botinv_custom_modal_')) {
        const targetUserId = interaction.customId.replace('botinv_custom_modal_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        const modal = new ModalBuilder()
            .setCustomId(`botinv_modal_uses_${interaction.user.id}`)
            .setTitle('Custom User Limit');

        const input = new TextInputBuilder()
            .setCustomId('custom_uses_input')
            .setLabel('How many users can join?')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter a number (e.g. 3, 15, 200)')
            .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('botinv_modal_uses_')) {
        const targetUserId = interaction.customId.replace('botinv_modal_uses_', '');
        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        const rawVal = interaction.fields.getTextInputValue('custom_uses_input').trim();
        const count = parseInt(rawVal, 10);

        if (isNaN(count) || count < 1 || count > 100000) {
            return safeReply(interaction, {
                content: '❌ Invalid user count. Please enter a valid number between 1 and 100,000.',
                ephemeral: true
            });
        }

        session.maxUses = count;
        session.hasLimit = true;
        session.updatedAt = Date.now();

        const nextStep = buildNameStep(interaction.user, session, client);
        return safeReply(interaction, {
            ...nextStep,
            ephemeral: true
        });
    }

    if (interaction.isButton() && (interaction.customId.startsWith('botinv_name_yes_') || interaction.customId.startsWith('botinv_name_no_'))) {
        const isYes = interaction.customId.startsWith('botinv_name_yes_');
        const targetUserId = interaction.customId.replace(isYes ? 'botinv_name_yes_' : 'botinv_name_no_', '');

        if (interaction.user.id !== targetUserId) {
            return safeReply(interaction, {
                content: '❌ This setup session belongs to another admin.',
                ephemeral: true
            });
        }

        let session = getSession(interaction.user.id);
        if (!session) session = createOrResetSession(interaction.user.id);

        session.showInviterName = isYes;
        await deferUpdate(interaction);

        const guild = interaction.guild;
        const landingChannel = guild.channels.cache.get(WELCOME_LANDING_CHANNEL_ID)
            || guild.systemChannel
            || interaction.channel;

        try {
            const invite = await landingChannel.createInvite({
                maxAge: session.isPermanent ? 0 : session.maxAge,
                maxUses: session.hasLimit ? session.maxUses : 0,
                unique: true,
                reason: `Staff invite created by ${interaction.user.tag} (${interaction.user.id})`
            });

            await saveInviteOwner(invite.code, {
                userId: interaction.user.id,
                username: interaction.user.username,
                showInviterName: session.showInviterName,
                isPermanent: session.isPermanent,
                maxAge: session.isPermanent ? 0 : session.maxAge,
                maxUses: session.hasLimit ? session.maxUses : 0,
                expiresAt: (!session.isPermanent && session.maxAge > 0)
                    ? new Date(Date.now() + session.maxAge * 1000)
                    : null,
                channelId: landingChannel.id,
                guildId: guild.id
            });

            registerInviteInCache(invite.code, 0);

            inviteSessions.delete(interaction.user.id);

            const link = `https://discord.gg/${invite.code}`;
            const durationText = session.isPermanent ? 'Permanent (Never Expires)' : formatDuration(session.maxAge);
            const usesText = session.hasLimit && session.maxUses > 0 ? `${session.maxUses} member(s)` : 'Unlimited Uses';
            const attributionText = session.showInviterName
                ? `**${interaction.user.username}** (Public)`
                : `**${client.user?.username || 'Bot'}** (Masked/Anonymous)`;

            const resultEmbed = new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle('✅ Server Invite Link Created')
                .setDescription(
                    `Your authorized invite link is ready!\n\n` +
                    `🔗 **${link}**\n\n` +
                    `📋 **Configuration Summary:**\n` +
                    `• **Destination Channel:** <#${landingChannel.id}>\n` +
                    `• **Duration:** \`${durationText}\`\n` +
                    `• **User Limit:** \`${usesText}\`\n` +
                    `• **Public Inviter Display:** ${attributionText}\n` +
                    `• **Database Record:** Stored with ID \`${interaction.user.id}\` & Name \`${interaction.user.username}\` (indexed for instant query)\n\n` +
                    `📱 *Mobile: Tap the button below or copy the plain link above to share.*`
                )
                .setFooter({ text: 'The Lines · Staff Invite Creator' })
                .setTimestamp();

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

            await safeUpdate(interaction, {
                content: link,
                embeds: [resultEmbed],
                components: [linkRow]
            });

            console.log(`[BotInvite] Generated invite ${invite.code} by ${interaction.user.tag} (showName: ${session.showInviterName})`);

            const logChannel = await client.channels.fetch(AUDIT_LOG_CHANNEL_ID).catch(() => null);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setColor(0x5865f2)
                    .setTitle('🛡️ Staff Invite Generated')
                    .setDescription(`An authorized server invite was generated by staff in <#${ADMIN_COMMAND_CHANNEL_ID}>.`)
                    .addFields(
                        { name: '👤 Creator', value: `<@${interaction.user.id}> (\`${interaction.user.tag}\`)`, inline: true },
                        { name: '🆔 Creator ID', value: `\`${interaction.user.id}\``, inline: true },
                        { name: '🔗 Invite Link', value: `[\`${invite.code}\`](${link})`, inline: true },
                        { name: '📍 Landing Channel', value: `<#${landingChannel.id}>`, inline: true },
                        { name: '⏱️ Duration', value: `\`${durationText}\``, inline: true },
                        { name: '👥 User Limit', value: `\`${usesText}\``, inline: true },
                        {
                            name: '🏷️ Public Inviter Display',
                            value: session.showInviterName
                                ? `✅ Yes (\`${interaction.user.username}\`)`
                                : `❌ No (Masked as \`${client.user?.username || 'Bot'}\`)`,
                            inline: true
                        },
                        {
                            name: '💾 Database Record',
                            value: `Saved with Creator ID \`${interaction.user.id}\` & Name \`${interaction.user.username}\``,
                            inline: true
                        }
                    )
                    .setFooter({ text: 'The Lines · Audit Log' })
                    .setTimestamp();

                await logChannel.send({ embeds: [logEmbed] }).catch(err => {
                    console.error('[BotInvite] Failed to send audit log:', err.message);
                });
            }
        } catch (genErr) {
            console.error('[BotInvite] Failed to generate invite:', genErr);
            return safeUpdate(interaction, {
                content: '❌ Failed to create invite link. Make sure the bot has **Create Invite** permissions.',
                embeds: [],
                components: []
            });
        }
    }
}

module.exports = {
    handleInteraction
};
