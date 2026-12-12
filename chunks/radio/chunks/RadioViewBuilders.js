const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    radioData
} = require('./RadioConstants');
const { RADIO_CHANNELS } = require('./RadioCatalog');

function formatDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
        return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

function createRadioEmbed() {
    const status = radioData.isPlaying ? '🔊 Playing (Audio Only)' : '🔇 Stopped';
    const loopStatus = radioData.isLooping ? '🔁 24/7 Radio' : '▶️ Single Track';
    const activeChannel =
        RADIO_CHANNELS.find((c) => c.slug === radioData.activeChannelSlug) ||
        RADIO_CHANNELS[0];
    const channelLabel = activeChannel ? activeChannel.name : radioData.activeChannelName || 'Line Nation';

    const track = radioData.currentTrack;
    const nowPlayingText = track
        ? `🎵 **${track.title}**\n\`${formatDuration(radioData.currentPositionSeconds)} / ${track.durationText || formatDuration(track.durationSeconds)}\` • Synced Live`
        : 'Select a channel below or press Play to tune in.';

    const lastActionText = radioData.lastUser
        ? `${radioData.lastAction} by ${radioData.lastUser}`
        : 'No action yet';

    const embed = new EmbedBuilder()
        .setTitle('🎵 Radio Player')
        .setDescription('Pick a channel from the menu below to tune into the live 24/7 synced audio radio.')
        .setColor(radioData.isPlaying ? 0x2ba640 : 0xff0000)
        .addFields(
            { name: 'Status', value: status, inline: true },
            { name: 'Channel', value: `📻 ${channelLabel}`, inline: true },
            { name: 'Mode', value: loopStatus, inline: true },
            { name: 'Now Playing', value: nowPlayingText, inline: false },
            { name: 'Last Action', value: lastActionText, inline: false }
        )
        .setTimestamp();

    if (track && track.thumbnail) {
        embed.setThumbnail(track.thumbnail);
    } else if (activeChannel && activeChannel.avatar) {
        embed.setThumbnail(activeChannel.avatar);
    }

    return embed;
}

function createChannelSelectRow() {
    const options = RADIO_CHANNELS.slice(0, 25).map((ch) =>
        new StringSelectMenuOptionBuilder()
            .setLabel(ch.name)
            .setDescription(`Tune into ${ch.name} live audio radio`)
            .setValue(ch.slug)
            .setDefault(ch.slug === radioData.activeChannelSlug)
    );

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('radio_select_channel')
        .setPlaceholder('📻 Select a Radio Channel...')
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
            .setLabel('🔄 Sync Live')
            .setStyle(ButtonStyle.Secondary)
    );
}

module.exports = {
    createRadioEmbed,
    createChannelSelectRow,
    createRadioRow
};
