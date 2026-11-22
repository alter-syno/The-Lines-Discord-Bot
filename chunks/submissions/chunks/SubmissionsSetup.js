const { TICKET_CHANNEL_ID } = require('./SubmissionsConstants');
const { createTicketEmbed, createTicketRow } = require('./SubmissionsViewBuilders');
const { submitForReview } = require('./SubmissionsReview');
const {
    handleGetTicketButton,
    handleFeaturingYesButton,
    handleFeaturingNoButton,
    handleAddMoreFeaturingButton,
    handleDoneFeaturingButton,
    handleRemixYesButton,
    handleRemixNoButton,
    handleOpenUploadChannelSelect,
    handleRetryMusicLinkButton,
    handleOpenEmailModalButton
} = require('./SubmissionsHandlers');
const {
    handleSongSubmissionStep1Modal,
    handleAddFeaturingModal,
    handleMusicLinkModal,
    handleEmailModal,
    handleUploadChannelSelect
} = require('./SubmissionsModals');
const { handleApproveButton } = require('./SubmissionsApproval');
const { handleRejectButton, handleDisapproveModal } = require('./SubmissionsDisapproval');

function setupSubmissions(client) {
    const syncTicketEmbed = async () => {
        try {
            const ticketChannel = await client.channels.fetch(TICKET_CHANNEL_ID).catch(console.error);
            if (ticketChannel) {
                const messages = await ticketChannel.messages.fetch({ limit: 25 }).catch(() => null);
                const botMessage = messages?.find(m => m.author.id === client.user.id);

                const embed = createTicketEmbed();
                const row = createTicketRow();

                if (botMessage) {
                    await botMessage.edit({ embeds: [embed], components: [row] });
                    console.log(`[Ticket] Updated ticket embed in #${ticketChannel.name || TICKET_CHANNEL_ID}`);
                } else {
                    await ticketChannel.send({ embeds: [embed], components: [row] });
                    console.log(`[Ticket] Posted new ticket embed in #${ticketChannel.name || TICKET_CHANNEL_ID}`);
                }
            }
        } catch (ticketErr) {
            console.error('[Ticket] Failed to sync ticket embed:', ticketErr);
        }
    };

    if (client.isReady()) {
        syncTicketEmbed();
    } else {
        client.once('clientReady', syncTicketEmbed);
    }

    client.on('interactionCreate', async (interaction) => {
        try {
            const userId = interaction.user.id;

            if (interaction.isButton()) {
                if (interaction.customId === 'get_ticket' || interaction.customId === 'get_ticket_again' || interaction.customId === 'get_ticket_dm') {
                    return await handleGetTicketButton(interaction);
                }

                else if (interaction.customId === 'featuring_yes') {
                    return await handleFeaturingYesButton(interaction);
                }

                else if (interaction.customId === 'featuring_no') {
                    return await handleFeaturingNoButton(interaction);
                }

                else if (interaction.customId === 'add_more_featuring') {
                    return await handleAddMoreFeaturingButton(interaction);
                }

                else if (interaction.customId === 'done_featuring') {
                    return await handleDoneFeaturingButton(interaction);
                }

                else if (interaction.customId === 'remix_yes') {
                    return await handleRemixYesButton(interaction, userId);
                }

                else if (interaction.customId === 'remix_no') {
                    return await handleRemixNoButton(interaction, userId);
                }

                else if (interaction.customId === 'open_upload_channel_select') {
                    return await handleOpenUploadChannelSelect(interaction);
                }

                else if (interaction.customId === 'retry_music_link') {
                    return await handleRetryMusicLinkButton(interaction);
                }

                else if (interaction.customId === 'open_email_modal') {
                    return await handleOpenEmailModalButton(interaction);
                }

                else if (interaction.customId.startsWith('reject_')) {
                    return await handleRejectButton(interaction);
                }

                else if (interaction.customId.startsWith('approve_')) {
                    return await handleApproveButton(interaction, client);
                }
            }

            if (interaction.isStringSelectMenu()) {
                if (interaction.customId === 'upload_channel_select') {
                    return await handleUploadChannelSelect(interaction);
                }
            }

            if (interaction.isModalSubmit()) {
                if (interaction.customId === 'song_submission_step1') {
                    return await handleSongSubmissionStep1Modal(interaction, client);
                }

                else if (interaction.customId === 'add_featuring_modal') {
                    return await handleAddFeaturingModal(interaction);
                }

                else if (interaction.customId === 'music_link_modal') {
                    return await handleMusicLinkModal(interaction);
                }

                else if (interaction.customId === 'email_modal') {
                    return await handleEmailModal(interaction, client);
                }

                else if (interaction.customId.startsWith('disapprove_modal_')) {
                    return await handleDisapproveModal(interaction, client);
                }
            }
        } catch (err) {
            console.error('[Submissions Interaction Error]', err);
            if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
                const { safeReply } = require('./SubmissionsConstants');
                await safeReply(interaction, {
                    content: '❌ Something went wrong with your submission. Please try again in a moment.',
                    ephemeral: interaction.inGuild()
                });
            }
        }
    });

    console.log('[Submissions] Music Submissions handler initialized.');
}

module.exports = {
    setupSubmissions
};
