const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    radioData
} = require('./RadioConstants');
const { getCachedMixes } = require('./RadioCatalog');

function createRadioEmbed() {
    const status = radioData.isPlaying ? '🔊 Playing (Audio Only)' : '🔇 Stopped';
    const loopStatus = radioData.isLooping ? '🔁 24/7 Radio' : '▶️ Single Mix';
    const selectedLabel = radioData.activeChannelName || 'The Lines Radio (24/7)';

    const track = radioData.currentTrack;
    const nowPlayingText = track
        ? `🎵 **${track.title}**\nStreaming via The Lines Radio`
        : 'Pick a mix below or press Play to tune into The Lines Radio.';

    const lastActionText = radioData.lastUser
        ? `${radioData.lastAction} by ${radioData.lastUser}`
        : 'No action yet';

    return new EmbedBuilder()
        .setTitle('🎵 Radio Player')
        .setDescription('**The Lines Radio** — Select a mix below or stay on 24/7 Random Auto-Mix.')
        .setColor(radioData.isPlaying ? 0x2ba640 : 0xff0000)
        .addFields(
            { name: 'Status', value: status, inline: true },
            { name: 'Station', value: `📻 ${selectedLabel}`, inline: true },
            { name: 'Mode', value: loopStatus, inline: true },
            { name: 'Now Playing', value: nowPlayingText, inline: false },
            { name: 'Last Action', value: lastActionText, inline: false }
        )
        .setTimestamp();
}

function createChannelSelectRow() {
    const mixes = getCachedMixes();
    const options = [
        new StringSelectMenuOptionBuilder()
            .setLabel('The Lines Radio (24/7 Live Mix)')
            .setDescription('Synced with The Lines 24/7 Radio stream')
            .setValue('live')
            .setDefault(!radioData.activeChannelSlug || radioData.activeChannelSlug === 'live'),
        ...mixes.slice(0, 24).map((mix) =>
            new StringSelectMenuOptionBuilder()
                .setLabel(mix.title.slice(0, 100))
                .setDescription('Play this mix on The Lines Radio')
                .setValue(mix.id)
                .setDefault(mix.id === radioData.activeChannelSlug)
        )
    ];

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('radio_select_channel')
        .setPlaceholder('📻 Select a Mix or 24/7 Radio...')
        .addOptions(options);

    return new ActionRowBuilder().addComponents(selectMenu);
}

function createRadioRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('radio_play')
            .setLabel('▶️ Play')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('radio_stop')
            .setLabel('⏹️ Stop')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('radio_loop')
            .setLabel('🔁 Auto-Next')
            .setStyle(radioData.isLooping ? ButtonStyle.Primary : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('radio_sync')
            .setLabel('⏭️ Next Mix')
            .setStyle(ButtonStyle.Secondary)
    );
}

module.exports = {
    createRadioEmbed,
    createChannelSelectRow,
    createRadioRow
};
