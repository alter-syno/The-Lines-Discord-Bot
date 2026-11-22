const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, YOUTUBE_EMBED_COLOR, VIEWER_ROLE_ID } = require('./YouTubeConstants');

function buildNotificationPayload(channelConfig, video) {
    const channelName = video.authorName || channelConfig.name;
    const channelAvatar = channelConfig.avatar || 'https://cdn-icons-png.flaticon.com/512/1384/1384060.png';
    const publishedTimestamp = Math.floor(Date.now() / 1000);

    const embedDescription =
        `🔥 **NEW VIDEO DROP!**\n\n` +
        `**${channelName}** just published a brand new banger!\n` +
        `🍿 Grab your popcorn, plug in your headphones, and don't miss out on this fire release!\n\n` +
        `▶️ **Title:** **[${video.title}](${video.videoUrl})**\n\n` +
        `🔗 **Watch Now:** [Click here to view on YouTube](${video.videoUrl})`;

    const embed = new EmbedBuilder()
        .setColor(YOUTUBE_EMBED_COLOR)
        .setAuthor({
            name: `${channelName} • New YouTube Release!`,
            iconURL: channelAvatar,
            url: channelConfig.url
        })
        .setTitle(video.title)
        .setURL(video.videoUrl)
        .setDescription(embedDescription)
        .setThumbnail(channelAvatar)
        .setImage(video.thumbnail)
        .addFields(
            {
                name: '📺 Channel',
                value: `[${channelName}](${channelConfig.url})`,
                inline: true
            },
            {
                name: '⏱️ Released',
                value: `<t:${publishedTimestamp}:R>`,
                inline: true
            }
        )
        .setFooter({
            text: 'YouTube Notifications • The Lines',
            iconURL: channelAvatar
        })
        .setTimestamp(new Date());

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel('Watch on YouTube')
            .setURL(video.videoUrl)
            .setEmoji('▶️'),
        new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel('Visit Channel')
            .setURL(channelConfig.url)
            .setEmoji('📺')
    );

    const content =
        `Hey <@&${VIEWER_ROLE_ID}> **${channelName}** uploaded a new youtube video!\n` +
        `${video.videoUrl}`;

    return {
        content,
        embeds: [embed],
        components: [row],
        allowedMentions: {
            roles: [VIEWER_ROLE_ID],
            users: [],
            parse: []
        }
    };
}

module.exports = {
    buildNotificationPayload
};
