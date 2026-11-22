const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    RoleSelectMenuBuilder,
    ChannelType,
    EMBED_COLOR,
    getAllDisabledChannels
} = require('./Constants');
const { formatMode, formatTarget } = require('./HelperFunctions');
const { fetchAllGuildChannels } = require('./ChannelFetcher');

async function buildMainDashboard(guild) {
    const channels = getAllDisabledChannels();

    const allChannels = await fetchAllGuildChannels(guild).catch(() => []);
    const channelMap = new Map(allChannels.map(c => [c.id, c.name]));

    const embed = new EmbedBuilder()
        .setTitle('🚫 Disabled Channels Management')
        .setColor(EMBED_COLOR)
        .setDescription(
            'Configure channel restrictions to prevent regular users from sending messages, attachments, or both.\n\n' +
            '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
            '**Active Restricted Channels:**\n' +
            (channels.length > 0
                ? channels.map((ch, idx) => {
                    const liveName = channelMap.get(ch.channelId) || ch.channelName || ch.channelId;
                    return `**${idx + 1}. <#${ch.channelId}>** (\`#${liveName}\`)\n` +
                           `• **Mode:** ${formatMode(ch.mode)}\n` +
                           `• **Target:** ${formatTarget(ch.targetType, ch.roleIds)}`;
                }).join('\n\n')
                : '*No channels are currently restricted.*') +
            '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n' +
            '🛡️ **Admin Exemption:** Server Administrators are always exempt from restrictions.\n' +
            '💬 **Notice:** Violating messages or attachments will be deleted and users receive a private DM.'
        )
        .setFooter({ text: 'The Lines • Channel Restriction System' })
        .setTimestamp();

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_add')
            .setLabel('➕ Disable Channels')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('btn_dis_edit')
            .setLabel('⚙️ Change Settings')
            .setStyle(ButtonStyle.Primary)
            .setDisabled(channels.length === 0),
        new ButtonBuilder()
            .setCustomId('btn_dis_remove')
            .setLabel('🗑️ Enable Channels')
            .setStyle(ButtonStyle.Danger)
            .setDisabled(channels.length === 0),
        new ButtonBuilder()
            .setCustomId('btn_dis_clear_all')
            .setLabel('🔄 Clear All')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(channels.length === 0)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_refresh')
            .setLabel('🔄 Refresh')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_close')
            .setLabel('✖️ Dismiss')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row1, row2] };
}

async function buildChannelSelectView(guild, session, page = 0) {
    const channels = await fetchAllGuildChannels(guild);

    if (channels.length === 0) {
        const emptyEmbed = new EmbedBuilder()
            .setTitle('📌 Step 1: Select Channel(s) to Restrict')
            .setColor(EMBED_COLOR)
            .setDescription('⚠️ No text or voice channels were found in this server.');

        const emptyRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('btn_dis_home')
                .setLabel('🏠 Back to Dashboard')
                .setStyle(ButtonStyle.Secondary)
        );
        return { embeds: [emptyEmbed], components: [emptyRow] };
    }

    const channelsPerPage = 75;
    const totalPages = Math.max(1, Math.ceil(channels.length / channelsPerPage));
    const validPage = Math.max(0, Math.min(page, totalPages - 1));

    const pageChannels = channels.slice(validPage * channelsPerPage, (validPage + 1) * channelsPerPage);
    const chunkSize = 25;
    const numBatches = Math.ceil(pageChannels.length / chunkSize);

    const rows = [];
    const currentSelected = session?.channelIds || [];

    for (let b = 0; b < numBatches; b++) {
        const chunk = pageChannels.slice(b * chunkSize, (b + 1) * chunkSize);
        const options = chunk.map(ch => {
            const parentName = ch.parent ? ch.parent.name.slice(0, 25) : 'No Category';
            let emoji = '💬';
            if (ch.type === ChannelType.GuildVoice) emoji = '🔊';
            else if (ch.type === ChannelType.GuildAnnouncement) emoji = '📢';
            else if (ch.type === ChannelType.GuildStageVoice) emoji = '🎭';
            else if (ch.type === ChannelType.GuildForum) emoji = '📋';
            else if (ch.type === ChannelType.PublicThread || ch.type === ChannelType.PrivateThread) emoji = '🧵';

            const isSelected = currentSelected.includes(ch.id);

            return {
                label: `#${ch.name}`.slice(0, 100),
                value: ch.id,
                description: `${parentName} • ${isSelected ? '✅ Selected' : `ID: ${ch.id}`}`.slice(0, 100),
                emoji,
                default: isSelected
            };
        });

        const startIdx = validPage * channelsPerPage + b * chunkSize + 1;
        const endIdx = validPage * channelsPerPage + b * chunkSize + chunk.length;
        const placeholder = `Select channels (${startIdx}-${endIdx} of ${channels.length})...`;

        const menu = new StringSelectMenuBuilder()
            .setCustomId(`dis_sel_channels_${validPage}_${b}`)
            .setPlaceholder(placeholder)
            .setMinValues(0)
            .setMaxValues(options.length)
            .addOptions(options);

        rows.push(new ActionRowBuilder().addComponents(menu));
    }

    const hasSelection = currentSelected.length > 0;
    let desc = `📡 **Total Channels Fetched:** \`${channels.length}\`\n\n`;

    if (hasSelection) {
        desc += `✅ **Selected Channels (${currentSelected.length}):**\n` +
                currentSelected.map(id => `<#${id}>`).join(', ') +
                '\n\n*Click **➡️ Continue (Choose Mode)** to proceed with these channels.*';
    } else {
        desc += 'Select one or more channels from the dropdown menu(s) below, or click **⚡ Select All Channels**.\n' +
                '*(All channels across every category in the server have been fetched)*';
    }

    const embed = new EmbedBuilder()
        .setTitle('📌 Step 1: Select Channel(s) to Restrict')
        .setColor(EMBED_COLOR)
        .setDescription(desc)
        .setFooter({ text: `Page ${validPage + 1} of ${totalPages} • Total channels fetched: ${channels.length}` });

    const btnRow = new ActionRowBuilder();

    if (totalPages > 1 && validPage > 0) {
        btnRow.addComponents(
            new ButtonBuilder()
                .setCustomId(`btn_dis_chans_page_${validPage - 1}`)
                .setLabel('◀️ Previous')
                .setStyle(ButtonStyle.Secondary)
        );
    }
    if (totalPages > 1 && validPage < totalPages - 1) {
        btnRow.addComponents(
            new ButtonBuilder()
                .setCustomId(`btn_dis_chans_page_${validPage + 1}`)
                .setLabel('Next ▶️')
                .setStyle(ButtonStyle.Secondary)
        );
    }

    btnRow.addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_continue_mode')
            .setLabel('➡️ Continue (Choose Mode)')
            .setStyle(ButtonStyle.Success)
            .setDisabled(!hasSelection),
        new ButtonBuilder()
            .setCustomId('btn_dis_select_all')
            .setLabel('⚡ Select All Channels')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_dis_clear_sel')
            .setLabel('🔄 Clear Selection')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!hasSelection),
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );

    rows.push(btnRow);

    return { embeds: [embed], components: rows };
}

function buildModeSelectView(session) {
    const channelMentions = session.channelIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('⚙️ Step 2: Choose Restriction Mode')
        .setColor(EMBED_COLOR)
        .setDescription(
            `**Selected Channel(s) (${session.channelIds.length}):**\n${channelMentions}\n\n` +
            'Select what restriction mode should apply to users:\n\n' +
            '• 💬 **No Messages** — Users cannot send text messages.\n' +
            '• 📎 **No Attachments** — Users cannot send attachments, files, images, or media.\n' +
            '• 🚫 **Both (Messages & Attachments)** — Users cannot send any messages or attach anything.\n\n' +
            '*Click one of the buttons below to select the mode:*'
        )
        .setFooter({ text: 'Step 2 of 3 • Choose restriction mode' });

    const modeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_mode_no_messages')
            .setLabel('💬 No Messages')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_dis_mode_no_attachments')
            .setLabel('📎 No Attachments')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_dis_mode_both')
            .setLabel('🚫 Both (Messages & Attachments)')
            .setStyle(ButtonStyle.Danger)
    );

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_change_channels')
            .setLabel('⬅️ Change Channels')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_cancel')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [modeRow, navRow] };
}

function buildTargetSelectView(session) {
    const channelMentions = session.channelIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('👥 Step 3: Choose Target Roles')
        .setColor(EMBED_COLOR)
        .setDescription(
            `**Selected Channel(s) (${session.channelIds.length}):**\n${channelMentions}\n\n` +
            `**Selected Mode:** ${formatMode(session.mode)}\n\n` +
            'Who should this restriction apply to?\n\n' +
            '• 🌐 **All Roles Except Admin** — Restricts everyone (@everyone / regular members). Administrators are always exempt.\n' +
            '• 🎯 **Specific Role(s)** — Restrict only members with designated role(s).\n\n' +
            '*Choose an option below:*'
        )
        .setFooter({ text: 'Step 3 of 3 • Target roles' });

    const targetRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_target_all')
            .setLabel('🌐 All Roles Except Admin')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('btn_dis_target_specific')
            .setLabel('🎯 Specific Role(s)')
            .setStyle(ButtonStyle.Primary)
    );

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_back_mode')
            .setLabel('⬅️ Back to Mode Selection')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_cancel')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [targetRow, navRow] };
}

function buildSpecificRolesPickerView(session) {
    const channelMentions = session.channelIds.map(id => `<#${id}>`).join(', ');

    const embed = new EmbedBuilder()
        .setTitle('🎯 Step 3b: Select Specific Role(s)')
        .setColor(EMBED_COLOR)
        .setDescription(
            `**Selected Channel(s) (${session.channelIds.length}):**\n${channelMentions}\n` +
            `**Selected Mode:** ${formatMode(session.mode)}\n\n` +
            'Select the specific role(s) that should be restricted in the chosen channel(s) from the dropdown below:'
        )
        .setFooter({ text: 'Select one or more roles' });

    const roleSelect = new RoleSelectMenuBuilder()
        .setCustomId('dis_sel_roles')
        .setPlaceholder('Select one or more roles...')
        .setMinValues(1)
        .setMaxValues(25);

    const selectRow = new ActionRowBuilder().addComponents(roleSelect);

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_back_target')
            .setLabel('⬅️ Back')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_cancel')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [selectRow, navRow] };
}

function buildSuccessView(savedChannels, session) {
    const embed = new EmbedBuilder()
        .setTitle('✅ Channels Successfully Restricted!')
        .setColor(0x57F287)
        .setDescription(
            'The restrictions have been successfully saved and are now active!\n\n' +
            '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
            `**Channels Configured (${savedChannels.length}):**\n` +
            savedChannels.map(ch => `• <#${ch.channelId}> (\`#${ch.channelName}\`)`).join('\n') +
            '\n\n' +
            `**Restriction Mode:** ${formatMode(session.mode)}\n` +
            `**Target Audience:** ${formatTarget(session.targetType, session.roleIds)}\n` +
            '**Admin Exemption:** 🛡️ Administrators will still be able to post freely.\n' +
            '━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n' +
            'If a restricted user attempts to post, their message/attachment will be removed immediately and they will receive a private notification.'
        )
        .setFooter({ text: 'The Lines • Channel Restriction System' })
        .setTimestamp();

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Back to Dashboard')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_dis_add')
            .setLabel('➕ Disable More Channels')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_edit')
            .setLabel('⚙️ Change Settings')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [navRow] };
}

async function buildEditSelectView(guild) {
    const channels = getAllDisabledChannels();

    if (channels.length === 0) {
        return await buildMainDashboard(guild);
    }

    const allChannels = await fetchAllGuildChannels(guild).catch(() => []);
    const channelMap = new Map(allChannels.map(c => [c.id, c.name]));

    const embed = new EmbedBuilder()
        .setTitle('⚙️ Change Settings for Restricted Channels')
        .setColor(EMBED_COLOR)
        .setDescription(
            'Select a restricted channel from the dropdown below to modify its mode, update targeted roles, or remove its restriction.'
        )
        .setFooter({ text: 'Select a channel to edit' });

    const options = channels.slice(0, 25).map(ch => {
        const liveName = channelMap.get(ch.channelId) || ch.channelName || ch.channelId;
        const modeLabel = ch.mode === 'no_messages' ? 'No Messages' : ch.mode === 'no_attachments' ? 'No Attachments' : 'Both';
        return {
            label: `#${liveName.slice(0, 50)}`,
            value: ch.channelId,
            description: `Mode: ${modeLabel} | Target: ${ch.targetType === 'all' ? 'All (excl. Admin)' : 'Specific'}`.slice(0, 100),
            emoji: '⚙️'
        };
    });

    const select = new StringSelectMenuBuilder()
        .setCustomId('dis_sel_edit_channel')
        .setPlaceholder('Choose a channel to modify...')
        .addOptions(options);

    const selectRow = new ActionRowBuilder().addComponents(select);

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Back to Dashboard')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_cancel')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [selectRow, navRow] };
}

async function buildEditChannelDetailView(guild, channelId) {
    const { getDisabledChannel } = require('./Constants');
    const ch = getDisabledChannel(channelId);
    if (!ch) {
        return await buildMainDashboard(guild);
    }

    const liveChannel = guild.channels.cache.get(channelId);
    const channelName = liveChannel ? liveChannel.name : (ch.channelName || ch.channelId);

    const embed = new EmbedBuilder()
        .setTitle(`⚙️ Settings for #${channelName}`)
        .setColor(EMBED_COLOR)
        .setDescription(
            `**Channel:** <#${ch.channelId}> (\`${ch.channelId}\`)\n` +
            `**Current Mode:** ${formatMode(ch.mode)}\n` +
            `**Current Target:** ${formatTarget(ch.targetType, ch.roleIds)}\n` +
            `**Last Updated:** ${ch.updatedAt ? new Date(ch.updatedAt).toLocaleString() : 'N/A'}\n\n` +
            'Choose an action below to update this channel\'s settings:'
        )
        .setFooter({ text: 'Edit Channel Settings' });

    const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`btn_dis_chg_mode_${channelId}`)
            .setLabel('🔄 Change Mode')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`btn_dis_chg_target_${channelId}`)
            .setLabel('👥 Change Target Roles')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`btn_dis_rem_one_${channelId}`)
            .setLabel('🗑️ Remove Restriction')
            .setStyle(ButtonStyle.Danger)
    );

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_edit')
            .setLabel('⬅️ Back to Channel List')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [actionRow, navRow] };
}

async function buildRemoveSelectView(guild) {
    const channels = getAllDisabledChannels();

    if (channels.length === 0) {
        return await buildMainDashboard(guild);
    }

    const allChannels = await fetchAllGuildChannels(guild).catch(() => []);
    const channelMap = new Map(allChannels.map(c => [c.id, c.name]));

    const embed = new EmbedBuilder()
        .setTitle('🗑️ Enable Restricted Channels')
        .setColor(EMBED_COLOR)
        .setDescription(
            'Select the channel(s) you would like to un-restrict and re-enable normal messaging.\n' +
            'You can select multiple channels to remove at once.'
        )
        .setFooter({ text: 'Select channels to re-enable' });

    const options = channels.slice(0, 25).map(ch => {
        const liveName = channelMap.get(ch.channelId) || ch.channelName || ch.channelId;
        return {
            label: `#${liveName.slice(0, 50)}`,
            value: ch.channelId,
            description: `Channel ID: ${ch.channelId}`,
            emoji: '🔓'
        };
    });

    const select = new StringSelectMenuBuilder()
        .setCustomId('dis_sel_remove_channels')
        .setPlaceholder('Choose channel(s) to enable...')
        .setMinValues(1)
        .setMaxValues(options.length)
        .addOptions(options);

    const selectRow = new ActionRowBuilder().addComponents(select);

    const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('🏠 Back to Dashboard')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_dis_cancel')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [selectRow, navRow] };
}

function buildClearAllConfirmView() {
    const embed = new EmbedBuilder()
        .setTitle('⚠️ Confirm Clear All Restrictions')
        .setColor(0xED4245)
        .setDescription(
            'Are you sure you want to remove restrictions from **ALL** channels?\n\n' +
            'This will re-enable normal messaging and attachment permissions for regular users in all previously disabled channels.\n' +
            '*This action cannot be undone.*'
        )
        .setFooter({ text: 'Action requires confirmation' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_dis_confirm_clear_all')
            .setLabel('✅ Yes, Clear All Restrictions')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('btn_dis_home')
            .setLabel('❌ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row] };
}

module.exports = {
    buildMainDashboard,
    buildChannelSelectView,
    buildModeSelectView,
    buildTargetSelectView,
    buildSpecificRolesPickerView,
    buildSuccessView,
    buildEditSelectView,
    buildEditChannelDetailView,
    buildRemoveSelectView,
    buildClearAllConfirmView
};
