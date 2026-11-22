const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    deferEphemeral,
    safeReply,
    disapproveSubmission,
    sendSubmissionEmail,
    ADMIN_NOTIFICATION_CHANNEL_ID,
    CHANNEL_OWNER_MAP
} = require('./SubmissionsConstants');

async function handleRejectButton(interaction) {
    if (interaction.replied || interaction.deferred) return;
    const targetUserId = interaction.customId.split('_')[1];

    if (!interaction.memberPermissions?.has('Administrator')) {
        return safeReply(interaction, {
            content: '❌ You do not have permission to review submissions.',
            ephemeral: true
        });
    }

    const modal = new ModalBuilder()
        .setCustomId(`disapprove_modal_${targetUserId}_${interaction.message.id}`)
        .setTitle('Disapprove Submission');

    const reasonInput = new TextInputBuilder()
        .setCustomId('disapproval_reason')
        .setLabel('Reason for Disapproval')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Enter the reason why this submission was disapproved...')
        .setRequired(true)
        .setMaxLength(1000);

    const row = new ActionRowBuilder().addComponents(reasonInput);
    modal.addComponents(row);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show disapproval modal:', err.message);
    });
}

async function handleDisapproveModal(interaction, client) {
    const parts = interaction.customId.split('_');
    const targetUserId = parts[2];
    const messageId = parts[3];
    const reason = interaction.fields.getTextInputValue('disapproval_reason') || 'No specific reason provided.';

    const acked = await deferEphemeral(interaction);
    if (!acked) return;

    let reviewMessage = null;
    if (interaction.channel && messageId) {
        reviewMessage = await interaction.channel.messages.fetch(messageId).catch(() => null);
    }

    if (!reviewMessage) {
        return interaction.editReply({
            content: '❌ Error: Could not locate the original review message.'
        });
    }

    const originalEmbed = reviewMessage.embeds[0];
    const fields = originalEmbed?.fields || originalEmbed?.data?.fields || [];
    const getField = (name) => {
        const f = fields.find(field => field.name && field.name.toLowerCase().includes(name.toLowerCase()));
        return f ? f.value : null;
    };

    const songName = getField('Song Name') || 'Unknown Song';
    const artistName = getField('Main Artist') || 'Unknown Artist';
    let recipientEmail = getField('Email');
    if (recipientEmail) {
        const emailMatch = recipientEmail.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) {
            recipientEmail = emailMatch[0];
        }
    }
    const songType = getField('Type') || 'Original';
    const uploadChannel = getField('Requested Upload Channel') || '';

    console.log(`[Review] Processing disapproval with reason for "${songName}" by "${artistName}" (User: ${targetUserId})`);
    console.log(`[Review] Disapproval reason: "${reason}"`);

    const updatedEmbed = EmbedBuilder.from(originalEmbed);
    updatedEmbed.setColor(0xff0000);
    updatedEmbed.addFields(
        { name: 'Status', value: `DISAPPROVED by ${interaction.user.tag}`, inline: false },
        { name: 'Reason', value: reason, inline: false }
    );

    await reviewMessage.edit({ embeds: [updatedEmbed], components: [] });

    const dbResult = await disapproveSubmission({
        messageId: reviewMessage?.id || messageId,
        userId: targetUserId,
        reviewedBy: interaction.user.tag,
        reason: reason
    }).catch(err => console.error('[Review] Failed to update disapproval in MongoDB:', err));
    if (dbResult) {
        console.log(`[Review] MongoDB updated for disapproval: ${dbResult._id} -> status: ${dbResult.status}`);
    }

    let dmSuccess = false;
    let submitterUser = null;
    try {
        submitterUser = await client.users.fetch(targetUserId);
        if (submitterUser) {
            const dmEmbed = new EmbedBuilder()
                .setTitle('🎵 Song Submission Disapproved')
                .setColor(0xff0000)
                .setDescription(
                    `Thank you for submitting **"${songName}"** by **${artistName}** to The Lines. After review, your submission has been **DISAPPROVED**.\n\n${recipientEmail ? `📧 An update email has also been sent to **${recipientEmail}**.` : ''}`
                )
                .addFields(
                    { name: 'Song Name', value: songName, inline: true },
                    { name: 'Main Artist', value: artistName, inline: true },
                    { name: 'Status', value: '❌ Disapproved', inline: true },
                    { name: 'Reason for Disapproval', value: reason, inline: false },
                    { name: 'Reviewed By', value: interaction.user.tag, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'The Lines Music Submission' });

            await submitterUser.send({ embeds: [dmEmbed] });
            dmSuccess = true;
            console.log(`[Review] Successfully sent disapproval DM to ${submitterUser.tag}`);
        }
    } catch (error) {
        console.log('[Review] Could not DM user:', error.message || error);
    }

    let emailResult = { success: false, error: 'No email found in submission' };
    if (recipientEmail && recipientEmail.includes('@')) {
        console.log(`[Review] Sending Brevo disapproval email with reason to ${recipientEmail}...`);
        emailResult = await sendSubmissionEmail({
            toEmail: recipientEmail,
            toName: submitterUser ? submitterUser.username : artistName,
            songName,
            artistName,
            status: 'disapproved',
            reason: reason,
            uploadChannel,
            songType,
            reviewer: interaction.user.tag
        });
        console.log(`[Review] Brevo disapproval email status for ${recipientEmail}:`, emailResult.success ? `SUCCESS (${emailResult.messageId})` : `FAILED (${JSON.stringify(emailResult.error)})`);
    } else {
        console.warn(`[Review] Skipping email: no valid email address found in submission.`);
    }

    let ownerNotifySuccess = false;
    try {
        let channelName = uploadChannel;
        const linkMatch = uploadChannel.match(/\[(.+?)\]\(.+?\)/);
        if (linkMatch) channelName = linkMatch[1];

        const ownerId = CHANNEL_OWNER_MAP[channelName];
        const isFromDM = originalEmbed?.title?.includes('From DM') || originalEmbed?.footer?.text?.includes('From DM') || fields.some(f => f.name && f.name.includes('Source') && f.value && f.value.includes('DM'));
        const isMember = fields.some(f => f.name && f.name.includes('Membership') && f.value && f.value.includes('Joined'));
        if (ownerId) {
            const adminNotifChannel = client.channels.cache.get(ADMIN_NOTIFICATION_CHANNEL_ID) 
                || await client.channels.fetch(ADMIN_NOTIFICATION_CHANNEL_ID).catch(() => null);
            if (adminNotifChannel) {
                const notifEmbed = new EmbedBuilder()
                    .setTitle('📺 New Approved Submission for Your Channel')
                    .setColor(0x00ff00)
                    .addFields(
                        { name: 'Song Name', value: songName, inline: true },
                        { name: 'Artist', value: artistName, inline: true },
                        { name: 'Upload Channel', value: channelName, inline: true },
                        ...(isFromDM ? [
                            { name: 'Source', value: '📩 From DM', inline: true },
                            { name: 'Server Member', value: isMember ? '✅ Joined' : '❌ Not in Server', inline: true }
                        ] : []),
                        { name: 'Approved By', value: interaction.user.tag, inline: true }
                    )
                    .setTimestamp();

                await adminNotifChannel.send({
                    content: `<@${ownerId}> — A new song has been approved for **${channelName}**!`,
                    embeds: [notifEmbed]
                });
                ownerNotifySuccess = true;
                console.log(`[Review] Notified channel owner <@${ownerId}> for ${channelName} in admin channel`);
            }
        } else {
            console.log(`[Review] No Discord owner mapped for channel: "${channelName}"`);
        }
    } catch (notifErr) {
        console.error('[Review] Failed to notify channel owner:', notifErr.message);
    }

    let responseMessage = `Submission marked as **DISAPPROVED** with reason recorded!\n`;
    responseMessage += `• 📝 Reason: "${reason}"\n`;
    responseMessage += dmSuccess ? `• 💬 Submitter DM: Sent\n` : `• 💬 Submitter DM: Failed (user DMs may be closed)\n`;
    if (recipientEmail) {
        responseMessage += emailResult.success
            ? `• 📧 Brevo Email: Sent to ${recipientEmail}`
            : `• ⚠️ Brevo Email: Failed (${emailResult.error?.message || emailResult.error || 'Unknown error'})`;
    } else {
        responseMessage += `• ⚠️ Brevo Email: No valid email provided in submission`;
    }

    await interaction.editReply({
        content: responseMessage
    });
}

module.exports = {
    handleRejectButton,
    handleDisapproveModal
};
