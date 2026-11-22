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
const { setupPlayerListeners } = require('./RadioPlayer');
const { playRadio, stopRadio } = require('./RadioVoice');
const { createRadioEmbed, createRadioRow } = require('./RadioViewBuilders');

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
                const radioRow = createRadioRow();

                if (radioMessage) {
                    await radioMessage.edit({ embeds: [radioEmbed], components: [radioRow] });
                } else {
                    await radioChannel.send({ embeds: [radioEmbed], components: [radioRow] });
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
            if (!interaction.isButton()) return;
            if (!['radio_play', 'radio_stop', 'radio_loop'].includes(interaction.customId)) return;

            const memberVoice = interaction.member?.voice;
            if (!memberVoice || memberVoice.channelId !== VOICE_CHANNEL_ID) {
                return safeReply(interaction, {
                    content: '❌ You must be in <#' + VOICE_CHANNEL_ID + '> to use the radio controls!',
                    ephemeral: true
                });
            }

            if (interaction.customId === 'radio_play') {
                radioData.lastAction = 'Started';
                radioData.lastUser = interaction.user.tag;
                playRadio(client);

                const radioEmbed = createRadioEmbed();
                const radioRow = createRadioRow();

                await safeUpdate(interaction, { embeds: [radioEmbed], components: [radioRow] });
            } else if (interaction.customId === 'radio_stop') {
                radioData.lastAction = 'Stopped';
                radioData.lastUser = interaction.user.tag;
                stopRadio();

                const radioEmbed = createRadioEmbed();
                const radioRow = createRadioRow();

                await safeUpdate(interaction, { embeds: [radioEmbed], components: [radioRow] });
            } else if (interaction.customId === 'radio_loop') {
                radioData.isLooping = !radioData.isLooping;
                radioData.lastAction = radioData.isLooping ? 'Enabled loop' : 'Disabled loop';
                radioData.lastUser = interaction.user.tag;

                const radioEmbed = createRadioEmbed();
                const radioRow = createRadioRow();

                await safeUpdate(interaction, { embeds: [radioEmbed], components: [radioRow] });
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
