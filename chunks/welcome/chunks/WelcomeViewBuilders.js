const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PICK_ROLES_CHANNEL_ID, READ_RULES_CHANNEL_ID, GENERAL_CHAT_CHANNEL_ID } = require('./WelcomeConstants');
const { buildDiscordChannelUrl } = require('../../api/api');

function buildWelcomeEmbed(member, memberCount, serverName, serverIcon, displayInviter) {
    const invitedByText = displayInviter ? `\n**${displayInviter}** invited you to join` : '';
    const avatarURL = member.user.displayAvatarURL({ dynamic: true, size: 512 });

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setAuthor({
            name: serverName,
            iconURL: serverIcon
        })
        .setTitle(`Welcome aboard, ${member.user.username}`)
        .setDescription(
            `Hey <@${member.id}>, glad you made it.\n` +
            `You're member **#${memberCount}** — welcome to **${serverName}**.${invitedByText}\n\n` +
            `▸ Read the rules in <#${READ_RULES_CHANNEL_ID}>\n` +
            `▸ Grab your roles in <#${PICK_ROLES_CHANNEL_ID}>\n` +
            `▸ Say hi in <#${GENERAL_CHAT_CHANNEL_ID}>`
        )
        .setThumbnail(avatarURL)
        .setFooter({
            text: `Member #${memberCount} · ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
        })
        .setTimestamp();

    return embed;
}

function buildWelcomeRow(guildId) {
    return new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setLabel('Rules')
                .setStyle(ButtonStyle.Link)
                .setURL(buildDiscordChannelUrl(guildId, READ_RULES_CHANNEL_ID))
                .setEmoji('📋'),
            new ButtonBuilder()
                .setLabel('Pick Roles')
                .setStyle(ButtonStyle.Link)
                .setURL(buildDiscordChannelUrl(guildId, PICK_ROLES_CHANNEL_ID))
                .setEmoji('🏷️'),
            new ButtonBuilder()
                .setLabel('General Chat')
                .setStyle(ButtonStyle.Link)
                .setURL(buildDiscordChannelUrl(guildId, GENERAL_CHAT_CHANNEL_ID))
                .setEmoji('💬')
        );
}

module.exports = {
    buildWelcomeEmbed,
    buildWelcomeRow
};
