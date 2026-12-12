const {
    createAudioPlayer,
    NoSubscriberBehavior,
    radioData,
    RADIO_CHANNEL_ID,
    VOICE_CHANNEL_ID,
    isChannelDisabled,
    safeReply,
    safeUpdate
} = require('./RadioConstants');
const { setupPlayerListeners, startPlaying } = require('./RadioPlayer');
const { playRadio, stopRadio } = require('./RadioVoice');
const {
    createRadioEmbed,
    createChannelSelectRow,
    createRadioRow
} = require('./RadioViewBuilders');
const { RADIO_CHANNELS } = require('./RadioCatalog');

function setupRadio(client) {
    require('./RadioConstants').botClient = client;

    radioData.player = createAudioPlayer({
        behaviors: {
            noSubscriber: NoSubscriberBehavior.Play
        }
    });
    setupPlayerListeners();

    const syncRadioEmbed = async () => {
        try {
            const radioChannel = await client.channels.fetch(RADIO_CHANNEL_ID).catch(console.error);
            if (radioChannel) {
                const messages = await radioChannel.messages.fetch({ limit: 10 }).catch(() => null);
                const radioMessage = messages?.find(
                    (m) => m.author.id === client.user.id && m.embeds[0]?.data.title === '🎵 Radio Player'
                );

                const radioEmbed = createRadioEmbed();
                const selectRow = createChannelSelectRow();
                const radioRow = createRadioRow();

                if (radioMessage) {
                    await radioMessage.edit({
                        embeds: [radioEmbed],
                        components: [selectRow, radioRow]
                    });
                } else {
                    await radioChannel.send({
                        embeds: [radioEmbed],
                        components: [selectRow, radioRow]
                    });
                }
                console.log(`[Radio] Synced radio player panel in #${radioChannel.name || RADIO_CHANNEL_ID}`);
            }
        } catch (readyErr) {
            console.error('[Radio] Startup channel sync failed (bot will still respond):', readyErr);
        }
    };

    if (client.isReady()) {
        syncRadioEmbed();
    } else {
        client.once('clientReady', syncRadioEmbed);
    }

    client.on('interactionCreate', async (interaction) => {
        try {
            const isRadioButton =
                interaction.isButton() &&
                ['radio_play', 'radio_stop', 'radio_loop', 'radio_sync'].includes(
                    interaction.customId
                );
            const isChannelSelect =
                interaction.isStringSelectMenu() &&
                interaction.customId === 'radio_select_channel';

            if (!isRadioButton && !isChannelSelect) return;

            const memberVoice = interaction.member?.voice;
            if (!memberVoice || memberVoice.channelId !== VOICE_CHANNEL_ID) {
                return safeReply(interaction, {
                    content: '❌ You must be in <#' + VOICE_CHANNEL_ID + '> to use the radio controls!',
                    ephemeral: true
                });
            }

            if (isChannelSelect) {
                const selectedSlug = interaction.values && interaction.values[0];
                const found = RADIO_CHANNELS.find((c) => c.slug === selectedSlug);
                if (found) {
                    radioData.activeChannelSlug = found.slug;
                    radioData.activeChannelName = found.name;
                    radioData.lastAction = `Switched to ${found.name}`;
                    radioData.lastUser = interaction.user.tag;

                    await safeUpdate(interaction, {
                        embeds: [createRadioEmbed()],
                        components: [createChannelSelectRow(), createRadioRow()]
                    });

                    playRadio(client);
                    return;
                }
            }

            if (interaction.customId === 'radio_play') {
                radioData.lastAction = `Started ${radioData.activeChannelName || 'Radio'}`;
                radioData.lastUser = interaction.user.tag;
                playRadio(client);

                await safeUpdate(interaction, {
                    embeds: [createRadioEmbed()],
                    components: [createChannelSelectRow(), createRadioRow()]
                });
            } else if (interaction.customId === 'radio_stop') {
                radioData.lastAction = 'Stopped';
                radioData.lastUser = interaction.user.tag;
                stopRadio();

                await safeUpdate(interaction, {
                    embeds: [createRadioEmbed()],
                    components: [createChannelSelectRow(), createRadioRow()]
                });
            } else if (interaction.customId === 'radio_loop') {
                radioData.isLooping = !radioData.isLooping;
                radioData.lastAction = radioData.isLooping ? 'Enabled 24/7 auto-next' : 'Disabled auto-next';
                radioData.lastUser = interaction.user.tag;

                await safeUpdate(interaction, {
                    embeds: [createRadioEmbed()],
                    components: [createChannelSelectRow(), createRadioRow()]
                });
            } else if (interaction.customId === 'radio_sync') {
                radioData.lastAction = 'Synced to live radio';
                radioData.lastUser = interaction.user.tag;

                await safeUpdate(interaction, {
                    embeds: [createRadioEmbed()],
                    components: [createChannelSelectRow(), createRadioRow()]
                });

                if (radioData.connection) {
                    startPlaying();
                } else {
                    playRadio(client);
                }
            }
        } catch (err) {
            console.error('[Radio Interaction Error]', err);
            if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
                await safeReply(interaction, {
                    content: '❌ Something went wrong with radio controls.',
                    ephemeral: true
                });
            }
        }
    });

    client.on('messageCreate', async (message) => {
        if (isChannelDisabled(message.channelId)) return;

        if (message.channelId === RADIO_CHANNEL_ID && message.author.id !== client.user.id) {
            try {
                await message.delete();

                try {
                    await message.author.send({
                        content: `❌ No messages are allowed in #${message.channel.name}. This message is only visible to you.`
                    });
                } catch {
                }
            } catch (error) {
                console.error('[Radio] Error handling channel message delete:', error);
            }
        }
    });

    console.log('[Radio] Radio module initialized.');
}

module.exports = {
    setupRadio
};
