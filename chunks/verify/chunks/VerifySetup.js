const {
    handleVerifyMember,
    handleCheckboxUnchecked,
    handleCheckboxChecked,
    handleConfirmVerification,
    handleUnverifyMember
} = require('./VerifyHandlers');
const { syncVerifyEmbeds } = require('./VerifySync');

function setupVerify(client) {
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;

        if (interaction.customId === 'verify_member') {
            return await handleVerifyMember(interaction);
        }

        if (interaction.customId === 'verify_checkbox_unchecked') {
            return await handleCheckboxUnchecked(interaction);
        }

        if (interaction.customId === 'verify_checkbox_checked') {
            return await handleCheckboxChecked(interaction);
        }

        if (interaction.customId === 'verify_confirm_action') {
            return await handleConfirmVerification(interaction);
        }

        if (interaction.customId === 'unverify_member') {
            return await handleUnverifyMember(interaction);
        }
    });

    client.once('clientReady', async () => {
        await syncVerifyEmbeds(client);
    });
}

module.exports = {
    setupVerify
};
