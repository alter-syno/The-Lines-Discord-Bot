const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferUpdate,
    safeReply,
    safeUpdate,
    isUserVerified,
    setVerificationStatus,
    checkUserRestricted,
    VERIFIED_ROLE_ID,
    WELCOME_CHANNEL_ID
} = require('./VerifyConstants');
const { buildAgreementPrompt } = require('./VerifyViewBuilders');
const { buildDiscordChannelUrl } = require('../../api/api');

async function handleVerifyMember(interaction) {
    if (interaction.replied || interaction.deferred) return;

    const member = interaction.member;
    if (!member || !interaction.guild) return;

    const isRestricted = await checkUserRestricted(interaction.guild.id, member.id);
    if (isRestricted) {
        return safeReply(interaction, {
            content: '🚫 You are restricted from accessing this server.',
            ephemeral: true
        });
    }

    const verifiedInDb = await isUserVerified(interaction.guild.id, member.id);
    const hasVerifiedRole = member.roles.cache.has(VERIFIED_ROLE_ID);

    if (verifiedInDb || hasVerifiedRole) {
        return safeReply(interaction, {
            embeds: [
                new EmbedBuilder()
                    .setColor(0x57f287)
                    .setTitle('✅ Already Verified')
                    .setDescription(
                        `You are already verified in **${interaction.guild.name}**!\n\n` +
                        `👉 Head over to <#${WELCOME_CHANNEL_ID}> to join the conversation.\n\n` +
                        `If you want to unverify and revoke access, click the **Unverify** button below.`
                    )
                    .setFooter({ text: 'The Lines · Verification' })
            ],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setLabel('Welcome Channel')
                        .setStyle(ButtonStyle.Link)
                        .setURL(buildDiscordChannelUrl(interaction.guild.id, WELCOME_CHANNEL_ID))
                        .setEmoji('👋'),
                    new ButtonBuilder()
                        .setCustomId('unverify_member')
                        .setLabel('Unverify')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔓')
                )
            ],
            ephemeral: true
        });
    }

    const prompt = buildAgreementPrompt(interaction.guild.name);
    return safeReply(interaction, { ...prompt, ephemeral: true });
}

async function handleCheckboxUnchecked(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('verify_checkbox_checked')
            .setLabel('I agree to the rules')
            .setStyle(ButtonStyle.Success)
            .setEmoji('☑️'),
        new ButtonBuilder()
            .setCustomId('verify_confirm_action')
            .setLabel('Confirm Verification')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅')
            .setDisabled(false)
    );

    return safeUpdate(interaction, { components: [row] });
}

async function handleCheckboxChecked(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('verify_checkbox_unchecked')
            .setLabel('I agree to the rules')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('⬜'),
        new ButtonBuilder()
            .setCustomId('verify_confirm_action')
            .setLabel('Confirm Verification')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅')
            .setDisabled(true)
    );

    return safeUpdate(interaction, { components: [row] });
}

async function handleConfirmVerification(interaction) {
    const acked = await deferUpdate(interaction);
    if (!acked) return;

    const member = interaction.member;
    if (!member || !interaction.guild) return;

    const isRestricted = await checkUserRestricted(interaction.guild.id, member.id);
    if (isRestricted) {
        return interaction.editReply({
            content: '🚫 You are restricted from accessing this server.',
            embeds: [],
            components: []
        });
    }

    const verifiedInDb = await isUserVerified(interaction.guild.id, member.id);
    const hasVerifiedRole = member.roles.cache.has(VERIFIED_ROLE_ID);

    if (verifiedInDb && hasVerifiedRole) {
        return interaction.editReply({
            embeds: [
                new EmbedBuilder()
                    .setColor(0x57f287)
                    .setTitle('✅ Already Verified')
                    .setDescription(
                        `You are already verified in **${interaction.guild.name}**!\n\n` +
                        `👉 Head over to <#${WELCOME_CHANNEL_ID}> to join the conversation.`
                    )
            ],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setLabel('Welcome Channel')
                        .setStyle(ButtonStyle.Link)
                        .setURL(buildDiscordChannelUrl(interaction.guild.id, WELCOME_CHANNEL_ID))
                        .setEmoji('👋'),
                    new ButtonBuilder()
                        .setCustomId('unverify_member')
                        .setLabel('Unverify')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔓')
                )
            ]
        });
    }

    try {
        if (!hasVerifiedRole) {
            await member.roles.add(VERIFIED_ROLE_ID);
        }

        await setVerificationStatus(interaction.guild.id, member.id, true, {
            username: member.user?.username,
            discriminator: member.user?.discriminator,
            tag: member.user?.tag
        });

        const embed = new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle('✅ Verified')
            .setDescription(
                `You're now verified, **${member.user.username}**! Full server access has been granted.\n\n` +
                `👉 Head over to <#${WELCOME_CHANNEL_ID}> to get started!\n\n` +
                `If you ever want to unverify, click the **Unverify** button below.`
            )
            .setFooter({ text: 'The Lines · Verification' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('Welcome Channel')
                .setStyle(ButtonStyle.Link)
                .setURL(buildDiscordChannelUrl(interaction.guild.id, WELCOME_CHANNEL_ID))
                .setEmoji('👋'),
            new ButtonBuilder()
                .setCustomId('unverify_member')
                .setLabel('Unverify')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🔓')
        );

        await interaction.editReply({ embeds: [embed], components: [row] });
        console.log(`[Verify] ${member.user.tag} verified via checkbox and saved to database`);

        try {
            const guildIcon = interaction.guild.iconURL({ dynamic: true, size: 256 });
            const welcomeDmEmbed = new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle(`🎉 Welcome to ${interaction.guild.name}!`)
                .setDescription(
                    `Hey **${member.user.username}**, you're now verified in **${interaction.guild.name}**!\n\n` +
                    `Head over to <#${WELCOME_CHANNEL_ID}> to join the conversation and say hello!`
                )
                .setFooter({ text: `${interaction.guild.name} · Welcome` })
                .setTimestamp();

            if (guildIcon) {
                welcomeDmEmbed.setThumbnail(guildIcon);
            }

            const welcomeDmRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('Welcome Channel')
                    .setStyle(ButtonStyle.Link)
                    .setURL(`https://discord.com/channels/${interaction.guild.id}/${WELCOME_CHANNEL_ID}`)
                    .setEmoji('👋')
            );

            await member.send({ embeds: [welcomeDmEmbed], components: [welcomeDmRow] });
            console.log(`[Verify] Sent welcome channel DM to ${member.user.tag}`);
        } catch (dmErr) {
            console.log(`[Verify] Could not DM welcome notification to ${member.user.tag}: ${dmErr.message}`);
        }
    } catch (error) {
        console.error('[Verify] Error assigning role or saving to db:', error);
        await interaction.editReply({
            content: '❌ Something went wrong while verifying you. Please contact a moderator.'
        });
    }
}

async function handleUnverifyMember(interaction) {
    if (!interaction.guild) return;

    const acked = await deferEphemeral(interaction);
    if (!acked) return;

    const member = interaction.member;
    const verifiedInDb = await isUserVerified(interaction.guild.id, member.id);
    const hasVerifiedRole = member.roles.cache.has(VERIFIED_ROLE_ID);

    if (!verifiedInDb && !hasVerifiedRole) {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify_member')
                .setLabel('Verify')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅')
        );
        return interaction.editReply({
            content: '🔹 You are not currently verified.',
            components: [row]
        });
    }

    try {
        if (hasVerifiedRole) {
            await member.roles.remove(VERIFIED_ROLE_ID);
        }

        await setVerificationStatus(interaction.guild.id, member.id, false, {
            username: member.user?.username,
            discriminator: member.user?.discriminator,
            tag: member.user?.tag
        });

        const embed = new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('🔓 Unverified')
            .setDescription(
                `You've been unverified, **${member.user.username}**. Your access has been revoked.\n\n` +
                `You can verify again at any time by clicking the **Verify** button below.`
            )
            .setFooter({ text: 'The Lines · Verification' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify_member')
                .setLabel('Verify')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅')
        );

        await interaction.editReply({ embeds: [embed], components: [row] });
        console.log(`[Verify] ${member.user.tag} has been unverified and database updated`);
    } catch (error) {
        console.error('[Verify] Error removing role/updating db:', error);
        await interaction.editReply({
            content: '❌ Something went wrong while unverifying you. Please contact a moderator.'
        });
    }
}

module.exports = {
    handleVerifyMember,
    handleCheckboxUnchecked,
    handleCheckboxChecked,
    handleConfirmVerification,
    handleUnverifyMember
};
