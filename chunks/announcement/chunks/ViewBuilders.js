const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ANNOUNCEMENT_CHANNELS,
    ADMIN_ANNOUNCE_CHANNEL_ID
} = require('./Constants');

function buildStep1View(initialAttachmentCount = 0) {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📢 Announcement Publisher • Step 1: Thread Setup')
        .setDescription(
            'Every announcement includes a public discussion thread for members to reply and follow updates.\n\n' +
            '**Select an announcement mode:**\n\n' +
            '• **🆕 New Announcement Thread** — Publish a new announcement and automatically create a dedicated public thread titled after your announcement.\n' +
            '• **💬 Post in Existing Thread** — Post an update or follow-up announcement directly into an existing thread.' +
            (initialAttachmentCount > 0 ? `\n\n📎 **${initialAttachmentCount}** initial attachment(s) detected.` : '')
        )
        .setFooter({ text: 'Step 1 of 4 • Choose an option to begin' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('announce_flow_new')
            .setLabel('New Announcement Thread')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🆕'),
        new ButtonBuilder()
            .setCustomId('announce_flow_existing')
            .setLabel('Post in Existing Thread')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('💬'),
        new ButtonBuilder()
            .setCustomId('announce_btn_cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('✖️')
    );

    return { embeds: [embed], components: [row] };
}

function buildStep2NewChannelView() {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📢 Announcement Publisher • Step 2: Destination Channel(s)')
        .setDescription(
            'Select the channel(s) where you want to publish your announcement and create a new public thread.\n\n' +
            '*After selecting, a dialog will ask for your announcement title (which will become the thread title) and message.*'
        )
        .setFooter({ text: 'Step 2 of 4 • Select destination channel(s)' });

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('announce_select_channels_new')
        .setPlaceholder('Select destination channel(s)...')
        .setMinValues(1)
        .setMaxValues(ANNOUNCEMENT_CHANNELS.length)
        .addOptions(
            ANNOUNCEMENT_CHANNELS.map(ch => ({
                label: ch.label,
                value: ch.id,
                description: ch.id === ADMIN_ANNOUNCE_CHANNEL_ID
                    ? 'Internal staff/admin announcements'
                    : `Publish to ${ch.label}`
            }))
        );

    const row1 = new ActionRowBuilder().addComponents(selectMenu);
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('announce_back_to_step1')
            .setLabel('Back')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('⬅️'),
        new ButtonBuilder()
            .setCustomId('announce_btn_cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('✖️')
    );

    return { embeds: [embed], components: [row1, row2] };
}

async function fetchExistingAnnouncementThreads(guild) {
    const channelMap = new Map(ANNOUNCEMENT_CHANNELS.map(c => [c.id, c.label]));
    const fetchedThreads = [];

    try {
        const activeData = await guild.channels.fetchActiveThreads().catch(() => null);
        if (activeData?.threads) {
            for (const thread of activeData.threads.values()) {
                if (channelMap.has(thread.parentId) && thread.isTextBased()) {
                    fetchedThreads.push({
                        id: thread.id,
                        name: thread.name,
                        parentId: thread.parentId,
                        channelLabel: channelMap.get(thread.parentId),
                        archived: false
                    });
                }
            }
        }
    } catch (err) {
        console.warn('[Announce] Could not fetch active threads:', err.message);
    }

    for (const ch of ANNOUNCEMENT_CHANNELS) {
        try {
            const channel = await guild.channels.fetch(ch.id).catch(() => null);
            if (channel && channel.threads) {
                const archivedData = await channel.threads.fetchArchived({ type: 'public', limit: 10 }).catch(() => null);
                if (archivedData?.threads) {
                    for (const thread of archivedData.threads.values()) {
                        if (thread.isTextBased() && !fetchedThreads.some(t => t.id === thread.id)) {
                            fetchedThreads.push({
                                id: thread.id,
                                name: thread.name,
                                parentId: ch.id,
                                channelLabel: ch.label,
                                archived: true
                            });
                        }
                    }
                }
            }
        } catch (err) {
        }
    }

    return fetchedThreads;
}

function buildStep2ExistingThreadView(threads) {
    if (!threads || threads.length === 0) {
        const emptyEmbed = new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('⚠️ No Existing Announcement Threads Found')
            .setDescription(
                'There are currently no active or archived public threads in the announcement channels.\n\n' +
                'Please click below to create a **New Announcement Thread** instead.'
            );

        const emptyRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('announce_flow_new')
                .setLabel('Create New Thread Instead')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🆕'),
            new ButtonBuilder()
                .setCustomId('announce_back_to_step1')
                .setLabel('Back')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('⬅️')
        );

        return { embeds: [emptyEmbed], components: [emptyRow] };
    }

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📢 Announcement Publisher • Step 2: Select Existing Thread')
        .setDescription(
            `Found **${threads.length}** existing thread(s) in the announcement channels.\n\n` +
            'Select the **one thread** you want to post your announcement update into:'
        )
        .setFooter({ text: 'Step 2 of 4 • Select only one thread' });

    const options = threads.slice(0, 25).map(th => {
        const cleanName = th.name.length > 95 ? th.name.substring(0, 92) + '...' : th.name;
        const desc = `${th.channelLabel}${th.archived ? ' • (Archived)' : ''}`.substring(0, 100);
        return {
            label: cleanName,
            value: th.id,
            description: desc,
            emoji: '🧵'
        };
    });

    const threadSelect = new StringSelectMenuBuilder()
        .setCustomId('announce_select_existing_thread')
        .setPlaceholder('Select one thread to post announcement into...')
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions(options);

    const row1 = new ActionRowBuilder().addComponents(threadSelect);
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('announce_back_to_step1')
            .setLabel('Back')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('⬅️'),
        new ButtonBuilder()
            .setCustomId('announce_btn_cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('✖️')
    );

    return { embeds: [embed], components: [row1, row2] };
}

function buildAttachmentStepView(pending, statusNotice = '') {
    const attachments = pending.attachments || [];
    const count = attachments.length;

    let desc = 'You can add **1 to 5 attachments** (images, banners, videos, or documents) to this announcement.\n\n';

    if (statusNotice) {
        desc += `${statusNotice}\n\n`;
    }

    if (count > 0) {
        desc += `📎 **Current Attachments (${count}/5):**\n` +
            attachments.map((a, i) => `**${i + 1}.** [${a.name || 'Attachment'}](${a.url})`).join('\n') +
            '\n\n*Click **Continue** when done, or upload/link more files.*';
    } else {
        desc += '*No attachments added yet. Choose an option below or click Continue to proceed without attachments.*';
    }

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📎 Announcement Setup • Step 3: Attachments (1–5 Files)')
        .setDescription(desc)
        .setFooter({ text: 'Step 3 of 4 • Attachment limit: 1 to 5 files maximum' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('announce_btn_upload_files')
            .setLabel(count > 0 ? 'Upload More in Chat' : 'Upload Files in Chat')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('📤')
            .setDisabled(count >= 5),
        new ButtonBuilder()
            .setCustomId('announce_btn_add_urls')
            .setLabel('Add via Link(s)')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔗')
            .setDisabled(count >= 5),
        new ButtonBuilder()
            .setCustomId('announce_btn_continue_to_name')
            .setLabel(count > 0 ? 'Continue to Preview ➡️' : 'Continue (No Attachments) ➡️')
            .setStyle(ButtonStyle.Success)
    );

    const components = [row1];

    if (count > 0) {
        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('announce_btn_clear_attachments')
                .setLabel('Clear All Attachments')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🗑️'),
            new ButtonBuilder()
                .setCustomId('announce_btn_cancel')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('✖️')
        );
        components.push(row2);
    } else {
        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('announce_btn_cancel')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('✖️')
        );
        components.push(row2);
    }

    return { embeds: [embed], components };
}

function buildNamePreviewView(pending, user) {
    const attCount = pending.attachments?.length || 0;

    let attachmentText = 'None';
    if (attCount > 0) {
        attachmentText = pending.attachments
            .map((a, i) => `**${i + 1}.** [${a.name || 'File'}](${a.url})`)
            .join('\n');
    }

    let destinationText = '';
    if (pending.isExistingThread) {
        destinationText = `💬 **Existing Thread**: <#${pending.targetThreadId}> (${pending.targetThreadName || 'Thread'})`;
    } else {
        const channelMentions = pending.channels.map(id => `<#${id}>`).join(', ');
        destinationText = `🆕 **New Thread to create**: "${pending.title}"\nChannels: ${channelMentions}`;
    }

    const previewEmbed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('📢 Announcement Preview • Step 4: Final Review')
        .setDescription('Do you want to include your name in the announcement?')
        .addFields(
            { name: 'Destination', value: destinationText, inline: false },
            { name: 'Title', value: pending.title, inline: false },
            { name: 'Message', value: pending.content.length > 1024 ? pending.content.substring(0, 1021) + '...' : pending.content, inline: false },
            { name: `Attachments (${attCount}/5)`, value: attachmentText, inline: false }
        )
        .setFooter({ text: 'Step 4 of 4 • Choose author attribution' });

    const firstImg = pending.attachments?.find(a =>
        a.contentType?.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(a.url || a.name || '')
    );
    if (firstImg) {
        previewEmbed.setImage(firstImg.url);
    }

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('announce_with_name')
            .setLabel('Yes, include my name')
            .setStyle(ButtonStyle.Success)
            .setEmoji('👤'),
        new ButtonBuilder()
            .setCustomId('announce_without_name')
            .setLabel('No, keep it anonymous')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('👻'),
        new ButtonBuilder()
            .setCustomId('announce_btn_cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('✖️')
    );

    return { embeds: [previewEmbed], components: [row] };
}

module.exports = {
    buildStep1View,
    buildStep2NewChannelView,
    fetchExistingAnnouncementThreads,
    buildStep2ExistingThreadView,
    buildAttachmentStepView,
    buildNamePreviewView
};
