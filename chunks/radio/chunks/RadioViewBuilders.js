const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    radioData
} = require('./RadioConstants');

function createRadioEmbed() {
    const status = radioData.isPlaying ? '🔊 Playing' : '🔇 Stopped';
    const loopStatus = radioData.isLooping ? '🔁 Looping' : '▶️ One-time';
    const lastActionText = radioData.lastUser ? `Last action: ${radioData.lastAction} by ${radioData.lastUser}` : 'No action yet';

    return new EmbedBuilder()
        .setTitle('🎵 Radio Player')
        .setColor(0x00ff00)
        .addFields(
            { name: 'Status', value: status, inline: true },
            { name: 'Mode', value: loopStatus, inline: true },
            { name: 'Last Action', value: lastActionText, inline: false }
        )
        .setTimestamp();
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
            .setLabel('🔁 Loop')
            .setStyle(radioData.isLooping ? ButtonStyle.Primary : ButtonStyle.Secondary)
    );
}

module.exports = {
    createRadioEmbed,
    createRadioRow
};
