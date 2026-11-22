const { EmbedBuilder } = require('./BanConstants');

function buildBanOrKickEmbed(user, memberCount, serverName, serverIcon, displayInviter, reason, isKick) {
    const invitedByText = displayInviter ? `\nOriginally invited by **${displayInviter}**` : '';
    const avatarURL = user?.displayAvatarURL?.({ dynamic: true, size: 256 }) || null;
    const actionTitle = isKick ? 'A member has been kicked' : 'A member has been banned';
    const actionWord = isKick ? 'kicked' : 'banned';
    const embedColor = isKick ? 0xffa500 : 0xed4245;

    const embed = new EmbedBuilder()
        .setColor(embedColor)
        .setTitle(actionTitle)
        .setDescription(
            `**${user.username}** has been ${actionWord} from **${serverName}**.${invitedByText}\n\n` +
            `**Reason:** ${reason}\n\n` +
            `We're now at **${memberCount}** members.`
        )
        .setThumbnail(avatarURL)
        .setFooter({
            text: `${memberCount} members remaining · ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
        })
        .setTimestamp();

    return embed;
}

module.exports = {
    buildBanOrKickEmbed
};
