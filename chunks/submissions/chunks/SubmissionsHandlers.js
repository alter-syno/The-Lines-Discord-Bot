const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    StringSelectMenuBuilder,
    deferEphemeral,
    safeReply,
    safeUpdate,
    UPLOAD_CHANNELS,
    submissionData
} = require('./SubmissionsConstants');
const { checkUserInServer, convinceUserToJoinServer } = require('../DMSubmissions');

async function handleGetTicketButton(interaction) {
    if (interaction.replied || interaction.deferred) return;

    const modal = new ModalBuilder()
        .setCustomId('song_submission_step1')
        .setTitle('Song Submission - Step 1/7');

    const songNameInput = new TextInputBuilder()
        .setCustomId('song_name')
        .setLabel('Song Name')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const artistNameInput = new TextInputBuilder()
        .setCustomId('artist_name')
        .setLabel('Main Artist Name')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const artistLinkInput = new TextInputBuilder()
        .setCustomId('artist_link')
        .setLabel('Main Artist Link')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://...')
        .setRequired(true);

    const streamingLinkInput = new TextInputBuilder()
        .setCustomId('streaming_link')
        .setLabel('Streaming Link (Spotify, Apple Music, etc.)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(songNameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(artistNameInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(artistLinkInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(streamingLinkInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show ticket modal (already handled or expired):', err.message);
    });
}

async function handleFeaturingYesButton(interaction) {
    if (interaction.replied || interaction.deferred) return;

    const modal = new ModalBuilder()
        .setCustomId('add_featuring_modal')
        .setTitle('Add Featuring Artist');

    const featuringNameInput = new TextInputBuilder()
        .setCustomId('featuring_name')
        .setLabel('Featuring Artist Name')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const featuringLinkInput = new TextInputBuilder()
        .setCustomId('featuring_link')
        .setLabel('Artist Link')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(featuringNameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(featuringLinkInput);

    modal.addComponents(firstActionRow, secondActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show featuring modal:', err.message);
    });
}

async function handleFeaturingNoButton(interaction) {
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('remix_yes')
                .setLabel('Yes, it\'s a remix')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('remix_no')
                .setLabel('No, original')
                .setStyle(ButtonStyle.Secondary)
        );

    return safeUpdate(interaction, {
        content: 'Is this song a remix?',
        components: [row]
    });
}

async function handleAddMoreFeaturingButton(interaction) {
    if (interaction.replied || interaction.deferred) return;
    const modal = new ModalBuilder()
        .setCustomId('add_featuring_modal')
        .setTitle('Add Another Featuring Artist');

    const featuringNameInput = new TextInputBuilder()
        .setCustomId('featuring_name')
        .setLabel('Featuring Artist Name')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const featuringLinkInput = new TextInputBuilder()
        .setCustomId('featuring_link')
        .setLabel('Artist Link')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(featuringNameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(featuringLinkInput);

    modal.addComponents(firstActionRow, secondActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show featuring modal:', err.message);
    });
}

async function handleDoneFeaturingButton(interaction) {
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('remix_yes')
                .setLabel('Yes, it\'s a remix')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('remix_no')
                .setLabel('No, original')
                .setStyle(ButtonStyle.Secondary)
        );

    return safeUpdate(interaction, {
        content: 'Is this song a remix?',
        components: [row]
    });
}

async function handleRemixYesButton(interaction, userId) {
    if (interaction.replied || interaction.deferred) return;
    const data = submissionData.get(userId);
    if (data) {
        data.isRemix = true;
        submissionData.set(userId, data);
    }

    const modal = new ModalBuilder()
        .setCustomId('music_link_modal')
        .setTitle('Song Submission - Step 4/7');

    const musicLinkInput = new TextInputBuilder()
        .setCustomId('music_link')
        .setLabel('Music File Link (Google Drive or SoundCloud)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/... or https://soundcloud.com/...')
        .setRequired(true);

    const coverPhotoInput = new TextInputBuilder()
        .setCustomId('cover_photo')
        .setLabel('Cover Photo Link (Google Drive only)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(musicLinkInput);
    const secondActionRow = new ActionRowBuilder().addComponents(coverPhotoInput);
    modal.addComponents(firstActionRow, secondActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show music link modal:', err.message);
    });
}

async function handleRemixNoButton(interaction, userId) {
    if (interaction.replied || interaction.deferred) return;
    const data = submissionData.get(userId);
    if (data) {
        data.isRemix = false;
        submissionData.set(userId, data);
    }

    const modal = new ModalBuilder()
        .setCustomId('music_link_modal')
        .setTitle('Song Submission - Step 4/7');

    const musicLinkInput = new TextInputBuilder()
        .setCustomId('music_link')
        .setLabel('Music File Link (Google Drive or SoundCloud)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/... or https://soundcloud.com/...')
        .setRequired(true);

    const coverPhotoInput = new TextInputBuilder()
        .setCustomId('cover_photo')
        .setLabel('Cover Photo Link (Google Drive only)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(musicLinkInput);
    const secondActionRow = new ActionRowBuilder().addComponents(coverPhotoInput);
    modal.addComponents(firstActionRow, secondActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show music link modal:', err.message);
    });
}

async function handleOpenUploadChannelSelect(interaction) {
    if (interaction.replied || interaction.deferred) return;

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('upload_channel_select')
        .setPlaceholder('Select a YouTube channel')
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions(
            UPLOAD_CHANNELS.map(ch => ({
                label: ch.name,
                description: `@${ch.handle}`,
                value: ch.handle
            }))
        );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    return safeUpdate(interaction, {
        content: '📺 **Step 5/7** — Which YouTube channel should this song be uploaded to?',
        components: [row]
    });
}

async function handleRetryMusicLinkButton(interaction) {
    if (interaction.replied || interaction.deferred) return;
    const modal = new ModalBuilder()
        .setCustomId('music_link_modal')
        .setTitle('Song Submission - Step 4/7');

    const musicLinkInput = new TextInputBuilder()
        .setCustomId('music_link')
        .setLabel('Music File Link (Google Drive or SoundCloud)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/... or https://soundcloud.com/...')
        .setRequired(true);

    const coverPhotoInput = new TextInputBuilder()
        .setCustomId('cover_photo')
        .setLabel('Cover Photo Link (Google Drive only)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('https://drive.google.com/...')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(musicLinkInput);
    const secondActionRow = new ActionRowBuilder().addComponents(coverPhotoInput);
    modal.addComponents(firstActionRow, secondActionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show retry music link modal:', err.message);
    });
}

async function handleOpenEmailModalButton(interaction) {
    if (interaction.replied || interaction.deferred) return;
    const modal = new ModalBuilder()
        .setCustomId('email_modal')
        .setTitle('Song Submission - Step 6/7');

    const emailInput = new TextInputBuilder()
        .setCustomId('email')
        .setLabel('Your Email')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('example@email.com')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(emailInput);
    modal.addComponents(actionRow);

    return await interaction.showModal(modal).catch(err => {
        console.warn('Could not show email modal:', err.message);
    });
}

module.exports = {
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
};
