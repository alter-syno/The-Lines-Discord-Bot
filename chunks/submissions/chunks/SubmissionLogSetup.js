const { SUBMISSION_LOG_CHANNEL_ID, PermissionFlagsBits } = require('./SubmissionLogConstants');
const { postSubmissionLog } = require('./SubmissionLogSync');

function setupSubmissionLog(client) {
    client.once('clientReady', async () => {
        try {
            const channel = await client.channels.fetch(SUBMISSION_LOG_CHANNEL_ID).catch(() => null);
            if (!channel) {
                console.warn(`[SubmissionLog] Log channel ${SUBMISSION_LOG_CHANNEL_ID} not found.`);
                return;
            }

            const messages = await channel.messages.fetch({ limit: 15 }).catch(() => null);
            const botMessages = messages ? messages.filter(m => m.author.id === client.user.id) : null;

            const headerCount = botMessages ? botMessages.filter(m => m.embeds.some(e => e.data?.title?.includes('Submission Operations Log') || e.data?.title?.includes('Song Submission Log'))).size : 0;

            if (!botMessages || botMessages.size === 0 || headerCount > 1) {
                console.log('[SubmissionLog] Initializing single clean hub on startup...');
                await postSubmissionLog(channel, null, 'System (Startup)');
            } else {
                console.log('[SubmissionLog] Single hub already present. Ready for commands.');
            }
        } catch (err) {
            console.error('[SubmissionLog] Error on startup:', err);
        }
    });

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;
        if (message.channelId !== SUBMISSION_LOG_CHANNEL_ID) return;

        const content = message.content.trim().toLowerCase();

        const isAdmin = message.member?.permissions?.has(PermissionFlagsBits.Administrator);
        if (!isAdmin) return;

        let filterStatus = null;
        let shouldHandle = false;

        if (content === '/refresh') {
            filterStatus = null;
            shouldHandle = true;
        } else if (content === '/approved') {
            filterStatus = 'approved';
            shouldHandle = true;
        } else if (content === '/disapproved') {
            filterStatus = 'disapproved';
            shouldHandle = true;
        }

        if (!shouldHandle) return;

        await message.delete().catch(() => null);

        const channel = message.channel;
        await postSubmissionLog(channel, filterStatus, message.author.tag);
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isButton()) return;

        const { customId } = interaction;
        if (!customId.startsWith('sublog_')) return;

        if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                content: '❌ Only Administrators can use log controls.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        let filterStatus = null;
        if (customId === 'sublog_approved') filterStatus = 'approved';
        else if (customId === 'sublog_disapproved') filterStatus = 'disapproved';

        const channel = interaction.channel;
        await postSubmissionLog(channel, filterStatus, interaction.user.tag);

        await interaction.editReply({
            content: `✅ Submission log updated (Filter: ${filterStatus || 'All Reviewed'}).`
        }).catch(() => null);
    });
}

module.exports = {
    setupSubmissionLog
};
