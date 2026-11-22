const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    safeReply,
    safeUpdate,
    UPLOAD_CHANNELS,
    submissionData
} = require('./SubmissionsConstants');
const { checkUserInServer, convinceUserToJoinServer } = require('../DMSubmissions');

async function handleSongSubmissionStep1Modal(interaction, client) {
    const songName = interaction.fields.getTextInputValue('song_name');
    const artistName = interaction.fields.getTextInputValue('artist_name');
    const artistLink = interaction.fields.getTextInputValue('artist_link');
    const streamingLink = interaction.fields.getTextInputValue('streaming_link');

    const userId = interaction.user.id;
    const isDM = !interaction.guildId || Boolean(interaction.channel?.isDMBased?.()) || Boolean(submissionData.get(userId)?.fromDM);
    const memberCheck = await checkUserInServer(client, userId);
    const joinedServer = memberCheck.inServer;

    submissionData.set(userId, {
        songName,
        artistName,
        artistLink,
        streamingLink,
        coverPhoto: '',
        featuring: [],
        isRemix: false,
        musicLink: '',
        uploadChannel: '',
        email: '',
        fromDM: isDM,
        joinedServer
    });

    if (isDM && !joinedServer) {
        convinceUserToJoinServer(client, interaction.user, interaction.channel).catch(() => null);
    }

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('featuring_yes')
                .setLabel('Yes, add featuring')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('featuring_no')
                .setLabel('No featuring')
                .setStyle(ButtonStyle.Secondary)
        );

    return safeReply(interaction, {
        content: 'Does this song have any featuring artists?',
        components: [row],
        ephemeral: interaction.inGuild()
    });
}

async function handleAddFeaturingModal(interaction) {
    const featuringName = interaction.fields.getTextInputValue('featuring_name');
    const featuringLink = interaction.fields.getTextInputValue('featuring_link');

    const userId = interaction.user.id;
    const data = submissionData.get(userId);
    if (data) {
        data.featuring.push({ name: featuringName, link: featuringLink });
        submissionData.set(userId, data);
    }

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('add_more_featuring')
                .setLabel('Add More Featuring')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('done_featuring')
                .setLabel('Done')
                .setStyle(ButtonStyle.Success)
        );

    return safeUpdate(interaction, {
        content: `Featuring artist "${featuringName}" added! Would you like to add more?`,
        components: [row]
    });
}

async function handleMusicLinkModal(interaction) {
    const musicLink = interaction.fields.getTextInputValue('music_link');
    const coverPhoto = interaction.fields.getTextInputValue('cover_photo');

    const isValidDrive = musicLink.includes('drive.google.com') || musicLink.includes('docs.google.com');
    const isValidSoundCloud = musicLink.includes('soundcloud.com');

    if (!isValidDrive && !isValidSoundCloud) {
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('retry_music_link')
                    .setLabel('Try Again')
                    .setStyle(ButtonStyle.Primary)
            );

        return safeUpdate(interaction, {
            content: '❌ Invalid link! Please provide a Google Drive or SoundCloud link only.',
            components: [row]
        });
    }

    const isValidCoverDrive = coverPhoto.includes('drive.google.com') || coverPhoto.includes('docs.google.com');

    if (!isValidCoverDrive) {
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('retry_music_link')
                    .setLabel('Try Again')
                    .setStyle(ButtonStyle.Primary)
            );

        return safeUpdate(interaction, {
            content: '❌ Invalid cover photo link! Please provide a Google Drive link only.',
            components: [row]
        });
    }

    const userId = interaction.user.id;
    const data = submissionData.get(userId);
    if (data) {
        data.musicLink = musicLink;
        data.coverPhoto = coverPhoto;
        submissionData.set(userId, data);
    }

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

async function handleEmailModal(interaction, client) {
    const email = interaction.fields.getTextInputValue('email');

    const userId = interaction.user.id;
    const data = submissionData.get(userId);
    if (data) {
        data.email = email.trim();
        submissionData.set(userId, data);
    }

    const { submitForReview } = require('./SubmissionsReview');
    return submitForReview(client, interaction, data);
}

async function handleUploadChannelSelect(interaction) {
    const selectedHandle = interaction.values[0];
    const selectedChannel = UPLOAD_CHANNELS.find(ch => ch.handle === selectedHandle);

    if (!selectedChannel) {
        return safeUpdate(interaction, {
            content: '❌ Error: Channel not found. Please try again.',
            components: []
        });
    }

    const userId = interaction.user.id;
    const data = submissionData.get(userId);
    if (data) {
        data.uploadChannel = selectedChannel.name;
        data.uploadChannelHandle = selectedChannel.handle;
        data.uploadChannelId = selectedChannel.channelId;
        data.uploadChannelUrl = selectedChannel.url;
        submissionData.set(userId, data);
    }

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('open_email_modal')
                .setLabel('Continue to Email')
                .setStyle(ButtonStyle.Primary)
        );

    return safeUpdate(interaction, {
        content: `✅ Upload channel set to **${selectedChannel.name}** (@${selectedChannel.handle})! Click below to provide your email.`,
        components: [row]
    });
}

module.exports = {
    handleSongSubmissionStep1Modal,
    handleAddFeaturingModal,
    handleMusicLinkModal,
    handleEmailModal,
    handleUploadChannelSelect
};
