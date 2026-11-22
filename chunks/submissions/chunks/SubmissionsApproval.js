const {
    EmbedBuilder,
    deferEphemeral,
    safeReply,
    safeUpdate,
    approveSubmission,
    sendSubmissionEmail,
    ADMIN_NOTIFICATION_CHANNEL_ID,
    CHANNEL_OWNER_MAP
} = require('./SubmissionsConstants');

async function handleApproveButton(interaction, client) {
    if (interaction.replied || interaction.deferred) return;
    const targetUserId = interaction.customId.split('_')[1];

    if (!interaction.memberPermissions?.has('Administrator')) {
        return safeReply(interaction, {
            content: '❌ You do not have permission to review submissions.',
            ephemeral: true
        });
    }

    const acked = await deferEphemeral(interaction);
    if (!acked) return;

    const originalEmbed = interaction.message.embeds[0];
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

    console.log(`[Review] Processing approval for "${songName}" by "${artistName}" (User: ${targetUserId})`);
    console.log(`[Review] Target email: "${recipientEmail || 'None'}"`);

    const updatedEmbed = EmbedBuilder.from(originalEmbed);
    updatedEmbed.setColor(0x00ff00);
    updatedEmbed.addFields({
        name: 'Status',
        value: `APPROVED by ${interaction.user.tag}`,
        inline: false
    });

    await interaction.message.edit({ embeds: [updatedEmbed], components: [] });

    const dbResult = await approveSubmission({
        messageId: interaction.message?.id,
        userId: targetUserId,
        reviewedBy: interaction.user.tag
    }).catch(err => console.error('[Review] Failed to update approval in MongoDB:', err));
    if (dbResult) {
        console.log(`[Review] MongoDB updated for approval: ${dbResult._id} -> status: ${dbResult.status}`);
    }

    let dmSuccess = false;
    let submitterUser = null;
    try {
        submitterUser = await client.users.fetch(targetUserId);
        if (submitterUser) {
            const dmEmbed = new EmbedBuilder()
                .setTitle('🎵 Song Submission Approved!')
                .setColor(0x00ff00)
                .setDescription(
                    `Congratulations! Your song submission **"${songName}"** by **${artistName}** has been **APPROVED** by The Lines moderation team!\n\n${recipientEmail ? `📧 A confirmation email has also been sent to **${recipientEmail}**.` : ''}`
                )
                .addFields(
                    { name: 'Song Name', value: songName, inline: true },
                    { name: 'Main Artist', value: artistName, inline: true },
                    { name: 'Status', value: '✅ Approved', inline: true },
                    { name: 'Reviewed By', value: interaction.user.tag, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'The Lines Music Submission' });

            await submitterUser.send({ embeds: [dmEmbed] });
            dmSuccess = true;
            console.log(`[Review] Successfully sent approval DM to ${submitterUser.tag}`);
        }
    } catch (error) {
        console.log('[Review] Could not DM user:', error.message || error);
    }

    let emailResult = { success: false, error: 'No email found in submission' };
    if (recipientEmail && recipientEmail.includes('@')) {
        console.log(`[Review] Sending Brevo approval email to ${recipientEmail}...`);
        emailResult = await sendSubmissionEmail({
            toEmail: recipientEmail,
            toName: submitterUser ? submitterUser.username : artistName,
            songName,
            artistName,
            status: 'approved',
            uploadChannel,
            songType,
            reviewer: interaction.user.tag
        });
        console.log(`[Review] Brevo approval email status for ${recipientEmail}:`, emailResult.success ? `SUCCESS (${emailResult.messageId})` : `FAILED (${JSON.stringify(emailResult.error)})`);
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

    let responseMessage = `Submission marked as **APPROVED** successfully!\n`;
    responseMessage += dmSuccess ? `• 💬 Submitter DM: Sent\n` : `• 💬 Submitter DM: Failed (user DMs may be closed)\n`;
    if (recipientEmail) {
        responseMessage += emailResult.success
            ? `• 📧 Brevo Email: Sent to ${recipientEmail}\n`
            : `• ⚠️ Brevo Email: Failed (${emailResult.error?.message || emailResult.error || 'Unknown error'})\n`;
    } else {
        responseMessage += `• ⚠️ Brevo Email: No valid email provided in submission\n`;
    }
    responseMessage += ownerNotifySuccess ? `• 📺 Channel Owner: Notified` : `• 📺 Channel Owner: No Discord owner mapped`;

    await interaction.editReply({
        content: responseMessage
    });
}

module.exports = {
    handleApproveButton
};
