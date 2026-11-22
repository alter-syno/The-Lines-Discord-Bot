const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('./SubmissionsConstants');

function createTicketEmbed() {
    return new EmbedBuilder()
        .setTitle('🎵 The Lines — Song Submissions')
        .setDescription(
            'Welcome to **The Lines** official music submission portal!\n\n' +
            'Got an original track or remix you want featured on our network of YouTube channels or community radio? ' +
            'Click the **"Get a Ticket"** button below to start your submission!'
        )
        .setColor(0x00ff88)
        .setThumbnail('https://res.cloudinary.com/dbob1wota/image/upload/v1724000000/thelines-logo.png')
        .addFields(
            {
                name: '📋 How It Works (7 Steps)',
                value:
                    '• **Step 1:** Song Title, Main Artist Name & Streaming Link\n' +
                    '• **Step 2:** Add Featuring Artists *(optional)*\n' +
                    '• **Step 3:** Select Song Type *(Original Track or Remix)*\n' +
                    '• **Step 4:** Audio & Cover Photo Links Submission\n' +
                    '• **Step 5:** Choose Target YouTube Channel\n' +
                    '• **Step 6:** Contact Email for Status Notifications\n' +
                    '• **Step 7:** Submit for Admin Moderation Review',
                inline: false
            },
            {
                name: '📁 Link Requirements',
                value:
                    '• **Audio File:** High-quality **Google Drive** or **SoundCloud** link\n' +
                    '• **Cover Art:** Square format image via **Google Drive** link only\n' +
                    '• **Permissions:** Ensure Google Drive sharing is set to *"Anyone with the link can view"*',
                inline: false
            },
            {
                name: '📺 Supported YouTube Channels',
                value:
                    '`Line Nation` • `BassSlideHD` • `Mellow Nation` • `Home Nation`\n' +
                    '`Reap Nation` • `Inday Nation` • `Cloud Nation` • `Trap Vacay` • `Trap Vulcan`',
                inline: false
            },
            {
                name: '💬 Direct Message (DM) Submission Available',
                value:
                    'Prefer submitting in private? You can send a **Direct Message (DM)** to this bot anytime to submit your song directly with the **From DM** mark!',
                inline: false
            },
            {
                name: '🛡️ Review & Status Updates',
                value:
                    'Your submission will be reviewed by channel curators & administrators. You will receive direct updates right in your **Discord DMs** and via **Email** once reviewed.',
                inline: false
            }
        )
        .setFooter({ text: 'The Lines Music Submission • Click "Get a Ticket" below to get started' })
        .setTimestamp();
}

function createTicketRow() {
    return new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('get_ticket')
                .setLabel('Get a Ticket')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎫')
        );
}

module.exports = {
    createTicketEmbed,
    createTicketRow
};
