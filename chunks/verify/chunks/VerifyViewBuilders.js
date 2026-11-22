const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, RULES_CHANNEL_ID } = require('./VerifyConstants');

function buildAgreementPrompt(guildName) {
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('📋 Server Rules Agreement')
        .setDescription(
            `Before you can access **${guildName}**, please confirm that you have read and agree to follow all server rules in <#${RULES_CHANNEL_ID}>.\n\n` +
            `Click the checkbox below and press **Confirm Verification** to unlock the full server.`
        )
        .setFooter({ text: 'The Lines · Verification' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('verify_checkbox_unchecked')
            .setLabel('I agree to the rules')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('⬜'),
        new ButtonBuilder()
            .setCustomId('verify_confirm_action')
            .setLabel('Confirm Verification')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅')
            .setDisabled(true)
    );

    return { embeds: [embed], components: [row] };
}

module.exports = {
    buildAgreementPrompt
};
