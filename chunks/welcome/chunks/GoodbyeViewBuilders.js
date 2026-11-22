const { EmbedBuilder } = require('./GoodbyeConstants');

function buildGoodbyeEmbed(member, memberCount, serverName, serverIcon, displayInviter) {
    const invitedByText = displayInviter ? `\nOriginally invited by **${displayInviter}**` : '';
    const avatarURL = member.user?.displayAvatarURL?.({ dynamic: true, size: 256 }) || null;

    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('A member has left')
        .setDescription(
            `**${member.user?.username || member.displayName || 'A member'}** just left **${serverName}**.${invitedByText}\n\n` +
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
    buildGoodbyeEmbed
};
