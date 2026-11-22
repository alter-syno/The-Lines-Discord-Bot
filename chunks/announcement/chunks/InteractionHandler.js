const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ANNOUNCE_COMMAND_CHANNEL_ID,
    ADMIN_ANNOUNCE_CHANNEL_ID,
    ANNOUNCEMENT_CHANNELS,
    authorInitialAttachments,
    pendingAnnouncements,
    activeUploadCollectors,
    createAnnouncement
} = require('./Constants');
const {
    buildStep1View,
    buildStep2NewChannelView,
    fetchExistingAnnouncementThreads,
    buildStep2ExistingThreadView,
    buildAttachmentStepView,
    buildNamePreviewView
} = require('./ViewBuilders');

async function handleInteraction(interaction) {
    if (interaction.isButton() && interaction.customId === 'announce_flow_new') {
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
        }

        const step2View = buildStep2NewChannelView();
        return interaction.update(step2View);
    }

    if (interaction.isButton() && interaction.customId === 'announce_flow_existing') {
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
        }

        await interaction.deferUpdate();

        const threads = await fetchExistingAnnouncementThreads(interaction.guild);
        const step2View = buildStep2ExistingThreadView(threads);

        return interaction.editReply(step2View);
    }

    if (interaction.isButton() && interaction.customId === 'announce_back_to_step1') {
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
        }

        const initialAtts = authorInitialAttachments.get(interaction.user.id) || [];
        const step1View = buildStep1View(initialAtts.length);
        return interaction.update(step1View);
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_cancel') {
        pendingAnnouncements.delete(interaction.user.id);
        authorInitialAttachments.delete(interaction.user.id);

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('cancelled');
            activeUploadCollectors.delete(interaction.user.id);
        }

        const cancelEmbed = new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('✖️ Announcement Cancelled')
            .setDescription('The announcement creation session was cancelled. No messages were sent.');

        return interaction.update({
            embeds: [cancelEmbed],
            components: []
        });
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'announce_select_channels_new') {
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
        }

        const preloadedAtts = authorInitialAttachments.get(interaction.user.id) || [];
        authorInitialAttachments.delete(interaction.user.id);

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('new_session');
            activeUploadCollectors.delete(interaction.user.id);
        }

        pendingAnnouncements.set(interaction.user.id, {
            isExistingThread: false,
            channels: interaction.values,
            targetThreadId: null,
            targetThreadName: null,
            title: '',
            content: '',
            attachments: preloadedAtts,
            includeName: false,
            ping: false,
            sourceMessageId: interaction.message?.id || null
        });

        const modal = new ModalBuilder()
            .setCustomId('announce_text_modal')
            .setTitle('📢 New Announcement & Thread');

        const titleInput = new TextInputBuilder()
            .setCustomId('announce_title')
            .setLabel('Announcement & Thread Title')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter announcement title (becomes thread title)...')
            .setRequired(true)
            .setMaxLength(100);

        const bodyInput = new TextInputBuilder()
            .setCustomId('announce_body')
            .setLabel('Announcement Message')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Type your announcement message here...')
            .setRequired(true)
            .setMaxLength(4000);

        modal.addComponents(
            new ActionRowBuilder().addComponents(titleInput),
            new ActionRowBuilder().addComponents(bodyInput)
        );

        return interaction.showModal(modal).catch(err => {
            console.warn('[Announce] Could not show text modal:', err.message);
        });
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'announce_select_existing_thread') {
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
        }

        const selectedThreadId = interaction.values[0];
        const thread = await interaction.guild.channels.fetch(selectedThreadId).catch(() => null);

        const preloadedAtts = authorInitialAttachments.get(interaction.user.id) || [];
        authorInitialAttachments.delete(interaction.user.id);

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('new_session');
            activeUploadCollectors.delete(interaction.user.id);
        }

        pendingAnnouncements.set(interaction.user.id, {
            isExistingThread: true,
            channels: [thread?.parentId || ANNOUNCE_COMMAND_CHANNEL_ID],
            targetThreadId: selectedThreadId,
            targetThreadName: thread?.name || 'Announcement Thread',
            title: '',
            content: '',
            attachments: preloadedAtts,
            includeName: false,
            ping: false,
            sourceMessageId: interaction.message?.id || null
        });

        const modal = new ModalBuilder()
            .setCustomId('announce_text_modal')
            .setTitle(`📢 Update: ${(thread?.name || 'Thread').substring(0, 30)}`);

        const titleInput = new TextInputBuilder()
            .setCustomId('announce_title')
            .setLabel('Update Title / Headline')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g. Patch Update #1 / Follow-up Details')
            .setValue(thread?.name ? `Update: ${thread.name}`.substring(0, 100) : '')
            .setRequired(true)
            .setMaxLength(100);

        const bodyInput = new TextInputBuilder()
            .setCustomId('announce_body')
            .setLabel('Announcement Message')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Type your update message to post inside the thread...')
            .setRequired(true)
            .setMaxLength(4000);

        modal.addComponents(
            new ActionRowBuilder().addComponents(titleInput),
            new ActionRowBuilder().addComponents(bodyInput)
        );

        return interaction.showModal(modal).catch(err => {
            console.warn('[Announce] Could not show thread text modal:', err.message);
        });
    }

    if (interaction.isModalSubmit() && interaction.customId === 'announce_text_modal') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        pending.title = interaction.fields.getTextInputValue('announce_title').trim();
        pending.content = interaction.fields.getTextInputValue('announce_body').trim();

        if (interaction.message) {
            await interaction.message.delete().catch(() => {});
        }

        const view = buildAttachmentStepView(pending);
        return interaction.reply({
            embeds: view.embeds,
            components: view.components,
            ephemeral: true
        });
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_upload_files') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        const currentCount = pending.attachments?.length || 0;
        const remainingSlots = 5 - currentCount;

        if (remainingSlots <= 0) {
            return interaction.reply({
                content: '❌ You already have 5 attachments (maximum allowed). Clear them if you want to replace them.',
                ephemeral: true
            });
        }

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('restart');
            activeUploadCollectors.delete(interaction.user.id);
        }

        const promptEmbed = new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle('📤 Upload Attachments')
            .setDescription(
                `Please upload **1 to ${remainingSlots} file(s)** directly in this channel within **60 seconds**.\n\n` +
                `• **Limit:** Up to 5 attachments total (currently **${currentCount}/5**)\n` +
                `• **Accepted:** Images, videos, gifs, audio, documents\n\n` +
                `*Drag and drop your file(s) into this channel and press Enter.*`
            )
            .setFooter({ text: 'Waiting for file upload • 60s timeout' });

        const cancelRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('announce_btn_cancel_upload')
                .setLabel('Cancel Upload')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('✖️')
        );

        await interaction.update({
            embeds: [promptEmbed],
            components: [cancelRow]
        });

        const filter = m => m.author.id === interaction.user.id && !m.author.bot;
        const collector = interaction.channel.createMessageCollector({ filter, max: 1, time: 60000 });
        activeUploadCollectors.set(interaction.user.id, collector);

        collector.on('collect', async (uploadMsg) => {
            activeUploadCollectors.delete(interaction.user.id);

            const uploadedCount = uploadMsg.attachments.size;

            if (uploadedCount === 0) {
                await uploadMsg.delete().catch(() => {});
                const view = buildAttachmentStepView(pending, '⚠️ No files were detected in that message. Please try uploading again or click Continue.');
                return interaction.editReply(view).catch(() => {});
            }

            if (currentCount + uploadedCount > 5) {
                await uploadMsg.delete().catch(() => {});
                const view = buildAttachmentStepView(
                    pending,
                    `❌ You tried to upload **${uploadedCount}** file(s), which exceeds the limit of 5 (currently **${currentCount}/5**). Please upload between 1 and ${remainingSlots} files.`
                );
                return interaction.editReply(view).catch(() => {});
            }

            const newFiles = Array.from(uploadMsg.attachments.values()).map(att => ({
                name: att.name,
                url: att.url,
                contentType: att.contentType,
                size: att.size
            }));

            pending.attachments = [...(pending.attachments || []), ...newFiles].slice(0, 5);

            await uploadMsg.delete().catch(() => {});

            const view = buildAttachmentStepView(pending, `✅ Successfully added **${newFiles.length}** attachment(s)! Total: **${pending.attachments.length}/5**.`);
            return interaction.editReply(view).catch(() => {});
        });

        collector.on('end', (collected, reason) => {
            activeUploadCollectors.delete(interaction.user.id);
            if (reason === 'time' && collected.size === 0) {
                const view = buildAttachmentStepView(pending, '⏰ Upload timed out. You can click Upload again or continue.');
                interaction.editReply(view).catch(() => {});
            }
        });

        return;
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_cancel_upload') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('cancelled');
            activeUploadCollectors.delete(interaction.user.id);
        }

        const view = buildAttachmentStepView(pending, 'ℹ️ Upload cancelled.');
        return interaction.update(view);
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_add_urls') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        const remaining = 5 - (pending.attachments?.length || 0);
        if (remaining <= 0) {
            return interaction.reply({ content: '❌ Already reached the 5 attachments limit.', ephemeral: true });
        }

        const modal = new ModalBuilder()
            .setCustomId('announce_urls_modal')
            .setTitle(`🔗 Add Links (Up to ${remaining} URLs)`);

        const rows = [];
        for (let i = 1; i <= Math.min(remaining, 5); i++) {
            const input = new TextInputBuilder()
                .setCustomId(`attachment_url_${i}`)
                .setLabel(`Attachment URL #${i} ${i === 1 ? '(Required)' : '(Optional)'}`)
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('https://...')
                .setRequired(i === 1);
            rows.push(new ActionRowBuilder().addComponents(input));
        }

        modal.addComponents(rows);
        return interaction.showModal(modal).catch(err => {
            console.warn('[Announce] Could not show URL modal:', err.message);
        });
    }

    if (interaction.isModalSubmit() && interaction.customId === 'announce_urls_modal') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        const newUrls = [];
        for (let i = 1; i <= 5; i++) {
            try {
                const val = interaction.fields.getTextInputValue(`attachment_url_${i}`)?.trim();
                if (val && (val.startsWith('http://') || val.startsWith('https://'))) {
                    newUrls.push(val);
                }
            } catch {
            }
        }

        if (newUrls.length === 0) {
            const view = buildAttachmentStepView(pending, '⚠️ No valid URLs provided (must start with http:// or https://).');
            return interaction.reply({ ...view, ephemeral: true });
        }

        const formattedNew = newUrls.map((url, idx) => {
            const urlParts = url.split('/');
            const filename = urlParts[urlParts.length - 1].split('?')[0] || `Link ${idx + 1}`;
            return {
                name: filename.substring(0, 50),
                url: url,
                contentType: null,
                size: 0
            };
        });

        pending.attachments = [...(pending.attachments || []), ...formattedNew].slice(0, 5);

        const view = buildAttachmentStepView(pending, `✅ Added **${formattedNew.length}** link(s)! Total: **${pending.attachments.length}/5**.`);
        return interaction.reply({ ...view, ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_clear_attachments') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        pending.attachments = [];
        const view = buildAttachmentStepView(pending, '🗑️ Cleared all attachments.');
        return interaction.update(view);
    }

    if (interaction.isButton() && interaction.customId === 'announce_btn_continue_to_name') {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('continued');
            activeUploadCollectors.delete(interaction.user.id);
        }

        const view = buildNamePreviewView(pending, interaction.user);
        return interaction.update(view);
    }

    if (interaction.isButton() && (interaction.customId === 'announce_with_name' || interaction.customId === 'announce_without_name')) {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        pending.includeName = interaction.customId === 'announce_with_name';

        const isAdminOnlyChannel = pending.channels.length === 1 && pending.channels[0] === ADMIN_ANNOUNCE_CHANNEL_ID;
        const pingDescription = isAdminOnlyChannel
            ? 'Do you want to mention **@here** (Admins) for this announcement?'
            : `Do you want to mention <@&${PING_ROLE_ID}> with this announcement?`;

        const pingEmbed = new EmbedBuilder()
            .setColor(0x2b2d31)
            .setTitle('🔔 Ping Members / Admins?')
            .setDescription(pingDescription);

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('announce_ping_yes')
                .setLabel('Yes, ping them')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🔔'),
            new ButtonBuilder()
                .setCustomId('announce_ping_no')
                .setLabel('No ping')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🔕'),
            new ButtonBuilder()
                .setCustomId('announce_btn_cancel')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('✖️')
        );

        return interaction.update({
            embeds: [pingEmbed],
            components: [row]
        });
    }

    if (interaction.isButton() && (interaction.customId === 'announce_ping_yes' || interaction.customId === 'announce_ping_no')) {
        const pending = pendingAnnouncements.get(interaction.user.id);
        if (!pending) {
            return interaction.reply({ content: '❌ Session expired. Please start over with `/announce`.', ephemeral: true });
        }

        await interaction.deferUpdate();

        const doPing = interaction.customId === 'announce_ping_yes';
        pending.ping = doPing;
        const attachments = pending.attachments || [];

        const embed = new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`📢 ${pending.title}`)
            .setDescription(pending.content)
            .setTimestamp();

        if (pending.includeName) {
            embed.setFooter({
                text: `from ${interaction.user.username}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true, size: 64 })
            });
        } else {
            embed.setFooter({ text: 'The Lines · Announcement' });
        }

        const firstImg = attachments.find(a =>
            a.contentType?.startsWith('image/') ||
            /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(a.url || a.name || '')
        );
        if (firstImg) {
            embed.setImage(firstImg.url);
        }

        const basePayload = { embeds: [embed] };
        if (attachments.length > 0) {
            basePayload.files = attachments.map(att => ({
                attachment: att.url,
                name: att.name || 'attachment'
            }));
        }

        let sentCount = 0;
        const failedChannels = [];
        const sentChannels = [];
        const createdThreads = [];

        if (pending.isExistingThread && pending.targetThreadId) {
            try {
                const thread = await interaction.client.channels.fetch(pending.targetThreadId).catch(() => null);
                if (!thread) {
                    throw new Error(`Thread ${pending.targetThreadId} not found.`);
                }

                if (thread.archived) {
                    await thread.setArchived(false).catch(() => {});
                }

                const threadPayload = { ...basePayload };
                if (doPing) {
                    threadPayload.content = thread.parentId === ADMIN_ANNOUNCE_CHANNEL_ID ? '@here' : `<@&${PING_ROLE_ID}>`;
                }

                const sentMessage = await thread.send(threadPayload);
                sentCount = 1;
                sentChannels.push({
                    channelId: thread.parentId || thread.id,
                    channelName: thread.parent?.name || 'Channel',
                    messageId: sentMessage?.id || null,
                    threadId: thread.id,
                    threadName: thread.name
                });
            } catch (error) {
                console.error(`[Announce] Failed to post in existing thread ${pending.targetThreadId}:`, error.message);
                failedChannels.push(pending.targetThreadId);
            }
        } else {
            for (const channelId of pending.channels) {
                try {
                    const channel = await interaction.client.channels.fetch(channelId).catch(() => null);
                    if (!channel) {
                        failedChannels.push(channelId);
                        continue;
                    }

                    const channelPayload = { ...basePayload };
                    if (doPing) {
                        channelPayload.content = channelId === ADMIN_ANNOUNCE_CHANNEL_ID ? '@here' : `<@&${PING_ROLE_ID}>`;
                    }

                    const sentMessage = await channel.send(channelPayload);
                    sentCount++;

                    let thread = null;
                    try {
                        const threadTitle = pending.title.trim().substring(0, 100) || 'Announcement Discussion';
                        thread = await sentMessage.startThread({
                            name: threadTitle,
                            autoArchiveDuration: 1440
                        });
                        createdThreads.push({
                            id: thread.id,
                            name: thread.name,
                            channelId: channel.id
                        });
                        console.log(`[Announce] Started thread "${thread.name}" (ID: ${thread.id}) in channel #${channel.name}`);
                    } catch (thErr) {
                        console.warn(`[Announce] Could not start thread on message in #${channel.name}:`, thErr.message);
                    }

                    sentChannels.push({
                        channelId: channel.id,
                        channelName: channel.name || '',
                        messageId: sentMessage?.id || null,
                        threadId: thread?.id || null,
                        threadName: thread?.name || null
                    });
                } catch (error) {
                    console.error(`[Announce] Failed to send to channel ${channelId}:`, error.message);
                    failedChannels.push(channelId);
                }
            }
        }

        let savedDbRecord = null;
        try {
            savedDbRecord = await createAnnouncement({
                isExistingThread: Boolean(pending.isExistingThread),
                title: pending.title,
                content: pending.content,
                authorId: interaction.user.id,
                authorTag: interaction.user.tag,
                includeName: pending.includeName,
                pingRole: doPing,
                targetChannels: sentChannels,
                attachments: attachments.slice(0, 5),
                attachmentCount: Math.min(attachments.length, 5)
            });
            console.log(`[Announce] Saved announcement "${pending.title}" to database (ID: ${savedDbRecord._id})`);
        } catch (dbErr) {
            console.error('[Announce] Failed to save announcement to database:', dbErr.message);
        }

        pendingAnnouncements.delete(interaction.user.id);
        if (activeUploadCollectors.has(interaction.user.id)) {
            activeUploadCollectors.get(interaction.user.id).stop('finished');
            activeUploadCollectors.delete(interaction.user.id);
        }

        let confirmText = '';
        if (pending.isExistingThread) {
            confirmText = `✅ Announcement update posted directly into thread <#${pending.targetThreadId}>!`;
        } else {
            confirmText = `✅ Announcement sent to **${sentCount}** channel${sentCount !== 1 ? 's' : ''}!`;
            if (createdThreads.length > 0) {
                confirmText += `\n🧵 **Created Public Thread(s):**\n` +
                    createdThreads.map(t => `• <#${t.id}> ("${t.name}")`).join('\n');
            }
        }

        if (doPing) {
            confirmText += '\n🔔 Ping notification was sent.';
        }
        if (attachments.length > 0) {
            confirmText += `\n📎 Attached **${attachments.length}** file(s).`;
        }
        if (savedDbRecord) {
            confirmText += `\n💾 **Saved to Database** (ID: \`${savedDbRecord._id}\`).`;
        }
        if (failedChannels.length > 0) {
            confirmText += `\n⚠️ Failed to deliver to: ${failedChannels.map(id => `<#${id}>`).join(', ')}`;
        }

        const confirmEmbed = new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle('✅ Announcement Sent & Saved')
            .setDescription(confirmText);

        await interaction.editReply({
            embeds: [confirmEmbed],
            components: []
        });

        console.log(`[Announce] ${interaction.user.tag} finished announcement "${pending.title}" (${pending.isExistingThread ? 'Existing Thread' : 'New Thread'}, Sent: ${sentCount})`);
    }
}

module.exports = {
    handleInteraction
};
