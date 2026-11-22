const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('./DMSubmissionsConstants');

function createConvinceInvitePayload(user, guild, inviteLink) {
    const serverName = guild?.name || 'The Lines';
    const serverIcon = guild?.iconURL({ dynamic: true, size: 256 }) || null;

    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`🌟 Join The Official ${serverName} Server!`)
        .setDescription(
            `Hey **${user?.username || 'Artist'}**! 👋 We noticed you are submitting your track from outside our Discord community.\n\n` +
            `You can submit your music right here, but joining **${serverName}** unlocks the full creator experience:\n\n` +
            `• 🎵 **Live Feedback & Updates:** Chat directly with channel curators and follow your track's review in real-time.\n` +
            `• 📻 **24/7 Community Radio:** Tune in to exclusive mixes and showcase your music to a dedicated listener base.\n` +
            `• 🤝 **Artist & Producer Network:** Connect, collaborate, and trade stems/presets with fellow producers.\n` +
            `• 📢 **Track Premieres & Alerts:** Get instant pings the moment your song is scheduled and published to YouTube.\n` +
            `• 🎁 **Giveaways & Role Perks:** Gain verified artist roles, participate in remix challenges, and expand your reach.\n\n` +
            `*Join our community today with one click below!*`
        )
        .setThumbnail(serverIcon)
        .setFooter({ text: `${serverName} Community • Exclusive Invitation` })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setLabel(`Join ${serverName}`)
            .setStyle(ButtonStyle.Link)
            .setURL(inviteLink)
            .setEmoji('🎧')
    );

    return { embed, row };
}

function createDMSubmissionEmbed(isMember = true) {
    const membershipNotice = isMember
        ? '✅ **Server Member:** You are verified as a server member.'
        : '⚠️ **External DM Submission:** You are currently submitting as a guest outside our server.';

    return new EmbedBuilder()
        .setTitle('🎵 Music Submission')
        .setDescription(
            'Welcome to **The Lines** music submission!\n\n' +
            'Click the button below to submit your song for review. ' +
            'Your submission will be processed directly through this chat and forwarded to our moderation team with the **From DM** mark.\n\n' +
            membershipNotice
        )
        .setColor(0x00ff00)
        .addFields(
            {
                name: '📋 Process',
                value: 'Fill out the 7-step interactive form with your song details, featuring artists, and links.',
                inline: false
            },
            {
                name: '📁 Link Requirements',
                value: '• **Audio File:** Google Drive or SoundCloud link\n• **Cover Photo:** Google Drive link only\n• **Valid Email:** For status notifications',
                inline: false
            },
            {
                name: '🛡️ Admin Review',
                value: 'Submissions are reviewed by channel admins. You will receive instant notifications here in your DMs upon review.',
                inline: false
            }
        )
        .setFooter({ text: 'The Lines Music Submission • Direct Message' })
        .setTimestamp();
}

function createDMSubmissionRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('get_ticket')
            .setLabel('Get a Ticket')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎫')
    );
}

async function sendDMPrompt(target, isMember = true) {
    const embed = createDMSubmissionEmbed(isMember);
    const row = createDMSubmissionRow();
    return target.send({ embeds: [embed], components: [row] });
}

module.exports = {
    createConvinceInvitePayload,
    createDMSubmissionEmbed,
    createDMSubmissionRow,
    sendDMPrompt
};
