const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('./MemeConstants');

function buildMemeEmbed(meme, apiName, requestedBy) {
    return new EmbedBuilder()
        .setColor(0x2B2D31)
        .setTitle(`😂 ${meme.title}`)
        .setURL(meme.source)
        .setImage(meme.imageUrl)
        .setFooter({
            text: `r/${meme.subreddit} • 👍 ${meme.upvotes.toLocaleString()} • Posted by u/${meme.author} • Requested by ${requestedBy}`
        })
        .setTimestamp();
}

function buildMemeButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('meme_another')
            .setLabel('🔄 Another Meme')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('meme_dank')
            .setLabel('💀 Dank')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('meme_wholesome')
            .setLabel('🥰 Wholesome')
            .setStyle(ButtonStyle.Success)
    );
}

module.exports = {
    buildMemeEmbed,
    buildMemeButtons
};
