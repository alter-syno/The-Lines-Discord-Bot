const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { checkUserRestricted } = require('../database/controllers/ModerationController');
const { buildDiscordChannelUrl } = require('../api/api');
const { NOTIFY_VERIFY_CHANNEL_ID, NOTIFY_RULES_CHANNEL_ID } = require('../data/channels');

function setupDMWelcome(client) {
    client.on('guildMemberAdd', async (member) => {
        if (member.user?.bot) return;

        try {
            const isRestricted = await checkUserRestricted(member.guild.id, member.id);
            if (isRestricted) {
                console.log(`[JoinDM] Member ${member.user?.tag || member.id} is restricted from rejoining. Skipping DM.`);
                return;
            }

            const guildName = member.guild?.name || 'our server';
            const guildIcon = member.guild?.iconURL({ dynamic: true, size: 256 });

            const dmEmbed = new EmbedBuilder()
                .setColor(0x5865f2)
                .setTitle(`Welcome to ${guildName}! 👋`)
                .setDescription(
                    `Hey **${member.user.username}**, welcome to **${guildName}**!\n\n` +
                    `To unlock full server access, please follow these steps:\n\n` +
                    `1️⃣ **Read the Rules**: Visit <#${NOTIFY_RULES_CHANNEL_ID}>\n` +
                    `2️⃣ **Get Verified**: Head to <#${NOTIFY_VERIFY_CHANNEL_ID}> and click **Verify**`
                )
                .setFooter({ text: `${guildName} · Verification` })
                .setTimestamp();

            if (guildIcon) {
                dmEmbed.setThumbnail(guildIcon);
            }

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('Read Rules')
                    .setStyle(ButtonStyle.Link)
                    .setURL(buildDiscordChannelUrl(member.guild.id, NOTIFY_RULES_CHANNEL_ID))
                    .setEmoji('📋'),
                new ButtonBuilder()
                    .setLabel('Verify Here')
                    .setStyle(ButtonStyle.Link)
                    .setURL(buildDiscordChannelUrl(member.guild.id, NOTIFY_VERIFY_CHANNEL_ID))
                    .setEmoji('🔒')
            );

            await member.send({ embeds: [dmEmbed], components: [row] });
            console.log(`[JoinDM] Sent rules and verify notification DM to ${member.user.tag}`);
        } catch (dmErr) {
            console.log(`[JoinDM] Could not DM new member ${member.user?.tag || member.id}: ${dmErr.message}`);
        }
    });

    console.log('[JoinDM] DM Welcome module initialized.');
}

module.exports = {
    setupDMWelcome
};
