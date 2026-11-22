const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, COLOR_APPROVED, COLOR_DISAPPROVED, COLOR_HUB } = require('./SubmissionLogConstants');

function buildSubmissionEmbed(sub) {
    const isApproved = sub.status === 'approved';
    const statusEmoji = isApproved ? '✅' : '❌';
    const statusLabel = isApproved ? 'Approved' : 'Disapproved';
    const color = isApproved ? COLOR_APPROVED : COLOR_DISAPPROVED;

    const featuringText = sub.featuring && sub.featuring.length > 0
        ? sub.featuring.map(f => f.link ? `[${f.name}](${f.link})` : f.name).join(', ')
        : 'None';

    const reviewedTime = sub.reviewedAt
        ? `<t:${Math.floor(new Date(sub.reviewedAt).getTime() / 1000)}:R>`
        : 'N/A';

    const streamingUrl = sub.streamingLink && sub.streamingLink.startsWith('http') ? sub.streamingLink : null;
    const musicUrl = sub.musicLink && sub.musicLink.startsWith('http') ? sub.musicLink : null;
    const artistUrl = sub.artistLink && sub.artistLink.startsWith('http') ? sub.artistLink : streamingUrl;

    const artistDisplay = artistUrl
        ? `[${sub.artistName || 'Unknown Artist'}](${artistUrl})`
        : (sub.artistName || 'Unknown Artist');

    const linksArray = [];
    if (streamingUrl) linksArray.push(`[🌐 Streaming Platform](${streamingUrl})`);
    if (musicUrl) linksArray.push(`[🎧 Direct Audio File](${musicUrl})`);
    if (sub.coverPhoto && sub.coverPhoto.startsWith('http')) linksArray.push(`[🖼️ Cover Photo](${sub.coverPhoto})`);
    const linksDisplay = linksArray.length > 0 ? linksArray.join(' • ') : 'No valid links provided';

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`${statusEmoji} ${sub.songName || 'Untitled Track'} — ${sub.artistName || 'Unknown'}`)
        .addFields(
            {
                name: '🎵 Track Information',
                value:
                    `• **Title:** ${sub.songName || 'N/A'}\n` +
                    `• **Artist:** ${artistDisplay}\n` +
                    `• **Type:** ${sub.isRemix ? '🔄 Remix' : '🎵 Original'}\n` +
                    `• **Featuring:** ${featuringText}`,
                inline: false
            },
            {
                name: '📤 Submitter & Channel',
                value:
                    `• **Submitted By:** <@${sub.userId}> (\`${sub.userTag || 'N/A'}\`)\n` +
                    `• **Email:** \`${sub.email || 'N/A'}\`\n` +
                    `• **Target Channel:** \`#${sub.uploadChannel || 'N/A'}\`` +
                    (sub.fromDM ? `\n• **Source:** 📩 From DM (${sub.joinedServer ? '✅ Joined Server' : '❌ Not in Server'})` : `\n• **Server Member:** ✅ Joined Server`),
                inline: false
            },
            {
                name: '🔗 Media & Streaming Links',
                value: linksDisplay,
                inline: false
            },
            {
                name: '🛡️ Moderation Decision',
                value:
                    `• **Status:** ${statusEmoji} **${statusLabel.toUpperCase()}**\n` +
                    `• **Reviewed By:** ${sub.reviewedBy ? `\`${sub.reviewedBy}\`` : 'N/A'}\n` +
                    `• **Reviewed Date:** ${reviewedTime}` +
                    (sub.status === 'disapproved' && sub.reviewReason ? `\n> 📝 **Reason:** *${sub.reviewReason}*` : ''),
                inline: false
            }
        )
        .setTimestamp(sub.reviewedAt || sub.createdAt || new Date())
        .setFooter({ text: `Record ID: ${sub._id} • Submitted` });

    if (sub.coverPhoto && sub.coverPhoto.startsWith('http')) {
        embed.setThumbnail(sub.coverPhoto);
    }

    return embed;
}

function buildHubEmbed({ totalApproved, totalDisapproved, totalPending, filterStatus, resultCount, triggeredBy }) {
    let filterLabel = '📋 All Reviewed (Approved & Disapproved)';
    let headerColor = COLOR_HUB;

    if (filterStatus === 'approved') {
        filterLabel = '✅ Approved Tracks Only';
        headerColor = COLOR_APPROVED;
    } else if (filterStatus === 'disapproved') {
        filterLabel = '❌ Disapproved Tracks Only';
        headerColor = COLOR_DISAPPROVED;
    }

    return new EmbedBuilder()
        .setColor(headerColor)
        .setTitle('⚡ The Lines • Music Submission Archive & Control Center')
        .setDescription(
            `Welcome to the **Submission Operations Log** (<#${SUBMISSION_LOG_CHANNEL_ID}>).\n` +
            `This feed automatically synchronizes with the MongoDB database.\n\n` +
            `📊 **Live Database Metrics**\n` +
            `• ✅ **Approved:** **${totalApproved}**\n` +
            `• ❌ **Disapproved:** **${totalDisapproved}**\n` +
            `• ⏳ **Pending Review:** **${totalPending}**\n\n` +
            `🔍 **Active Filter:** \`${filterLabel}\`\n` +
            `📦 **Showing:** **${resultCount}** submission record(s)\n` +
            `🕒 **Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R> by **${triggeredBy}**\n\n` +
            `*Use the quick buttons below or type \`/refresh\`, \`/approved\`, or \`/disapproved\` to filter records.*`
        )
        .setThumbnail('https://res.cloudinary.com/dbob1wota/image/upload/v1724000000/thelines-logo.png')
        .setFooter({ text: 'The Lines Moderation & Analytics Engine • Pinned Hub' })
        .setTimestamp();
}

function buildHubControlRow(currentFilter) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('sublog_refresh')
            .setLabel('🔄 Refresh')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('sublog_approved')
            .setLabel('✅ Approved Only')
            .setStyle(currentFilter === 'approved' ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('sublog_disapproved')
            .setLabel('❌ Disapproved Only')
            .setStyle(currentFilter === 'disapproved' ? ButtonStyle.Danger : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('sublog_all')
            .setLabel('📋 Show All')
            .setStyle(!currentFilter ? ButtonStyle.Primary : ButtonStyle.Secondary)
    );
}

module.exports = {
    buildSubmissionEmbed,
    buildHubEmbed,
    buildHubControlRow
};
