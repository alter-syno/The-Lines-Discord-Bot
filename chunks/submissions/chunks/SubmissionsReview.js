const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    deferUpdate,
    safeReply,
    safeUpdate,
    createSubmission,
    attachReviewMessage,
    REVIEW_CHANNEL_ID,
    CHANNEL_OWNER_MAP,
    ADMIN_NOTIFICATION_CHANNEL_ID,
    submissionData
} = require('./SubmissionsConstants');
const { checkUserInServer, convinceUserToJoinServer } = require('../DMSubmissions');

async function submitForReview(client, interaction, data) {
    if (!data) {
        if (!interaction.replied && !interaction.deferred) {
            return safeReply(interaction, {
                content: '❌ Error: Submission data not found. Please start over.',
                ephemeral: interaction.inGuild()
            });
        }
        return;
    }

    if (!interaction.replied && !interaction.deferred) {
        await deferUpdate(interaction);
    }

    const isFromDM = Boolean(data.fromDM || !interaction.guildId || interaction.channel?.isDMBased?.());
    const memberCheck = await checkUserInServer(client, interaction.user.id);
    const isJoinedServer = Boolean(memberCheck.inServer || data.joinedServer);

    const featuringFields = [];
    if (data.featuring && data.featuring.length > 0) {
        data.featuring.forEach((f, index) => {
            featuringFields.push({ name: `Featured name ${index + 1}`, value: f.name, inline: false });
            featuringFields.push({ name: `Featured link ${index + 1}`, value: f.link || 'N/A', inline: false });
        });
    } else {
        featuringFields.push({ name: 'Featuring', value: 'None', inline: false });
    }

    const summaryEmbed = new EmbedBuilder()
        .setTitle(isFromDM ? '✅ Submission Summary (From DM)' : '✅ Submission Summary')
        .setColor(0x00ff00)
        .setThumbnail(data.coverPhoto)
        .addFields(
            { name: 'Song Name', value: data.songName, inline: true },
            { name: 'Type', value: data.isRemix ? '🔄 Remix' : '🎵 Original', inline: true },
            ...(isFromDM ? [
                { name: 'Submission Source', value: '📩 **From DM**', inline: true },
                { name: 'Server Status', value: isJoinedServer ? '✅ Joined The Lines Server' : '⚠️ Not in Server (DM Submission)', inline: true }
            ] : []),
            { name: 'Main Artist', value: data.artistName, inline: false },
            { name: 'Main Artist Link', value: data.artistLink, inline: false },
            { name: 'Streaming Link', value: data.streamingLink, inline: false },
            ...featuringFields,
            { name: 'Music Link', value: data.musicLink, inline: false },
            { name: 'Cover Photo', value: data.coverPhoto, inline: false },
            { name: 'Email', value: data.email, inline: false },
            { name: 'Upload Channel', value: data.uploadChannelUrl ? `[${data.uploadChannel}](${data.uploadChannelUrl})` : data.uploadChannel, inline: false }
        )
        .setTimestamp()
        .setFooter({ text: isFromDM ? (isJoinedServer ? 'Submitted via Direct Message (Server Member)' : 'Submitted via Direct Message (External)') : 'Only you can see this message' });

    const buttonRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('get_ticket_again')
                .setLabel('🎫 Get a Ticket Again')
                .setStyle(ButtonStyle.Primary)
        );

    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({
                content: '✅ Your song submission has been sent for review! Admins will review it shortly.',
                embeds: [summaryEmbed],
                components: [buttonRow]
            });
        } else {
            await safeUpdate(interaction, {
                content: '✅ Your song submission has been sent for review! Admins will review it shortly.',
                embeds: [summaryEmbed],
                components: [buttonRow]
            });
        }
    } catch (updateErr) {
        console.warn('[Review] Direct interaction update failed, trying reply fallback:', updateErr.message);
        try {
            if (!interaction.replied && !interaction.deferred) {
                await safeReply(interaction, {
                    content: '✅ Your song submission has been sent for review! Admins will review it shortly.',
                    embeds: [summaryEmbed],
                    components: [buttonRow],
                    ephemeral: interaction.inGuild()
                });
            } else {
                await interaction.editReply({
                    content: '✅ Your song submission has been sent for review! Admins will review it shortly.',
                    embeds: [summaryEmbed],
                    components: [buttonRow]
                });
            }
        } catch (replyErr) {
            console.error('[Review] Failed to respond to user submission interaction:', replyErr.message);
        }
    }

    if (isFromDM && !isJoinedServer) {
        convinceUserToJoinServer(client, interaction.user, interaction.channel).catch(() => null);
    }

    submissionData.delete(interaction.user.id);

    try {
        const reviewChannel = client.channels.cache.get(REVIEW_CHANNEL_ID) 
            || await client.channels.fetch(REVIEW_CHANNEL_ID).catch(() => null);

        if (!reviewChannel) {
            console.error('[Review] Could not find review channel:', REVIEW_CHANNEL_ID);
            return;
        }

        const embedTitle = isFromDM 
            ? (isJoinedServer ? '🎵 New Song Submission [From DM]' : '🎵 New Song Submission [From DM - Non-Member]') 
            : '🎵 New Song Submission';

        const embedFields = [
            { name: 'Submitted By', value: `<@${interaction.user.id}> (${interaction.user.tag})`, inline: false },
            ...(isFromDM ? [
                { name: 'Submission Source', value: '📩 **From DM**', inline: true },
                {
                    name: 'Server Membership',
                    value: isJoinedServer ? '✅ **Joined Server**' : '❌ **Not in Server (External DM)**',
                    inline: true
                }
            ] : [
                { name: 'Server Membership', value: '✅ **Joined Server**', inline: true }
            ]),
            { name: 'Song Name', value: data.songName, inline: true },
            { name: 'Type', value: data.isRemix ? '🔄 Remix' : '🎵 Original', inline: true },
            { name: 'Main Artist', value: data.artistName, inline: false },
            { name: 'Main Artist Link', value: data.artistLink, inline: false },
            { name: 'Streaming Link', value: data.streamingLink, inline: false },
            ...featuringFields,
            { name: 'Music Link', value: data.musicLink, inline: false },
            { name: 'Cover Photo', value: data.coverPhoto, inline: false },
            { name: 'Email', value: data.email, inline: false },
            { name: 'Requested Upload Channel', value: data.uploadChannelUrl ? `[${data.uploadChannel}](${data.uploadChannelUrl})` : data.uploadChannel, inline: false }
        ];

        const embedFooter = isFromDM
            ? `User ID: ${interaction.user.id} • From DM • ${isJoinedServer ? 'Server Member' : 'Not in Server'}`
            : `User ID: ${interaction.user.id}`;

        const embed = new EmbedBuilder()
            .setTitle(embedTitle)
            .setColor(isJoinedServer ? 0x00ff00 : 0xe67e22)
            .setThumbnail(data.coverPhoto)
            .addFields(embedFields)
            .setTimestamp()
            .setFooter({ text: embedFooter });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`approve_${interaction.user.id}`)
                    .setLabel('✅ Approve')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`reject_${interaction.user.id}`)
                    .setLabel('❌ Disapprove')
                    .setStyle(ButtonStyle.Danger)
            );

        let dbSubmission = null;
        try {
            dbSubmission = await createSubmission({
                userId: interaction.user.id,
                userTag: interaction.user.tag,
                songName: data.songName,
                artistName: data.artistName,
                artistLink: data.artistLink,
                streamingLink: data.streamingLink,
                featuring: data.featuring,
                isRemix: data.isRemix,
                musicLink: data.musicLink,
                coverPhoto: data.coverPhoto,
                uploadChannel: data.uploadChannel,
                uploadChannelHandle: data.uploadChannelHandle,
                uploadChannelId: data.uploadChannelId,
                uploadChannelUrl: data.uploadChannelUrl,
                email: data.email,
                fromDM: isFromDM,
                joinedServer: isJoinedServer
            });
        } catch (dbErr) {
            console.error('[Review] Error saving submission to MongoDB:', dbErr.message);
        }

        const ownerId = CHANNEL_OWNER_MAP[data.uploadChannel];
        const reviewPayload = {
            embeds: [embed],
            components: [row]
        };
        if (ownerId) {
            reviewPayload.content = `<@${ownerId}>`;
        }

        const reviewMessage = await reviewChannel.send(reviewPayload);

        if (dbSubmission && reviewMessage) {
            await attachReviewMessage(dbSubmission._id, reviewMessage.id, reviewChannel.id).catch(err => {
                console.error('[Review] Failed to link Discord review message ID in MongoDB:', err.message);
            });
        }
    } catch (bgErr) {
        console.error('[Review] Background submission processing error:', bgErr);
    }
}

module.exports = {
    submitForReview
};
