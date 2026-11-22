const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ChannelType,
    PermissionFlagsBits,
    EMBED_COLOR,
    CHANNEL_CONFIG_ID
} = require('./ChannelRoutesConstants');
const { isProtectedCategory, isProtectedChannel } = require('./ChannelRoutesProtection');

async function buildCategoriesMenuComponents(guild, userId, currentSelection = []) {
    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    const configChannel = allChannels.get(CHANNEL_CONFIG_ID);
    const configParentId = configChannel?.parentId;

    const customizableCategories = [];
    const protectedCategoryNames = [];

    for (const [, ch] of allChannels) {
        if (ch.type === ChannelType.GuildCategory) {
            if (isProtectedCategory(ch.id, configParentId)) {
                protectedCategoryNames.push(ch.name);
            } else {
                customizableCategories.push(ch);
            }
        }
    }
    customizableCategories.sort((a, b) => a.position - b.position);

    if (customizableCategories.length === 0) {
        return {
            embed: new EmbedBuilder()
                .setTitle('📂 Category Visibility Settings')
                .setDescription('ℹ️ All categories in this server are protected and always visible to all members.')
                .setColor(EMBED_COLOR),
            rows: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('⬅️ Back to Dashboard').setStyle(ButtonStyle.Secondary)
                )
            ]
        };
    }

    const rows = [];
    const chunkSize = 25;
    const numBatches = Math.ceil(customizableCategories.length / chunkSize);

    for (let b = 0; b < numBatches && b < 4; b++) {
        const chunk = customizableCategories.slice(b * chunkSize, (b + 1) * chunkSize);
        const options = chunk.map(cat => {
            const overwrite = cat.permissionOverwrites.cache.get(userId);
            const isHidden = overwrite && overwrite.deny.has(PermissionFlagsBits.ViewChannel);
            const isForced = overwrite && overwrite.allow.has(PermissionFlagsBits.ViewChannel);

            return {
                label: cat.name.slice(0, 100),
                value: cat.id,
                description: isHidden ? '🙈 Currently Hidden - Click to Unhide' : (isForced ? '👁️ Explicitly Visible' : 'Default (Visible)'),
                emoji: isHidden ? '🙈' : '📂',
                default: currentSelection.includes(cat.id)
            };
        });

        const placeholder = numBatches === 1
            ? '📂 Select categories to configure...'
            : `📂 Categories (${b * chunkSize + 1}-${Math.min((b + 1) * chunkSize, customizableCategories.length)})...`;

        const menu = new StringSelectMenuBuilder()
            .setCustomId(`cfg_select_cats_${b}`)
            .setPlaceholder(placeholder)
            .setMinValues(1)
            .setMaxValues(options.length)
            .addOptions(options);

        rows.push(new ActionRowBuilder().addComponents(menu));
    }

    const hasSelection = currentSelection.length > 0;
    let desc = hasSelection
        ? `✅ **Current selection (${currentSelection.length} categories):**\n${currentSelection.map(id => `<#${id}>`).join(', ')}\n\nClick **Continue** below to choose an action (Show / Hide / Reset).`
        : 'Select any categories from the dropdown menu below, then click **Continue**.\n*(All customizable categories in the server are listed below, including hidden ones!)*';

    if (protectedCategoryNames.length > 0) {
        desc += `\n\n🛡️ *Protected categories (always visible): ${protectedCategoryNames.map(n => `\`${n}\``).join(', ')}*`;
    }

    const embed = new EmbedBuilder()
        .setTitle('📂 Category Visibility Settings')
        .setDescription(desc)
        .setColor(EMBED_COLOR)
        .setFooter({ text: 'Select categories from the menu above, then click Continue' });

    const btnRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_btn_continue_categories')
            .setLabel('➡️ Continue')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_btn_clear_cats')
            .setLabel('🔄 Clear Selection')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('cfg_act_unhide_all')
            .setLabel('👁️ Unhide All')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_main')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );
    rows.push(btnRow);

    return { embed, rows };
}

async function buildChannelsMenuComponents(guild, userId, currentSelection = [], page = 0) {
    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);

    const customizableChannels = [];
    for (const [, ch] of allChannels) {
        if (
            ch.type === ChannelType.GuildText ||
            ch.type === ChannelType.GuildVoice ||
            ch.type === ChannelType.GuildAnnouncement ||
            ch.type === ChannelType.GuildForum ||
            ch.type === ChannelType.GuildStageVoice
        ) {
            if (!isProtectedChannel(ch.id, ch.parentId)) {
                customizableChannels.push(ch);
            }
        }
    }
    customizableChannels.sort((a, b) => a.position - b.position);

    if (customizableChannels.length === 0) {
        return {
            embed: new EmbedBuilder()
                .setTitle('💬 Channel Visibility Settings')
                .setDescription('ℹ️ All channels in this server are protected and always visible.')
                .setColor(EMBED_COLOR),
            rows: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('cfg_act_unhide_all').setLabel('👁️ Unhide All').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('cfg_nav_main').setLabel('⬅️ Back to Dashboard').setStyle(ButtonStyle.Secondary)
                )
            ]
        };
    }

    const channelsPerPage = 75;
    const totalPages = Math.ceil(customizableChannels.length / channelsPerPage);
    const validPage = Math.max(0, Math.min(page, totalPages - 1));

    const pageChannels = customizableChannels.slice(validPage * channelsPerPage, (validPage + 1) * channelsPerPage);
    const chunkSize = 25;
    const numBatches = Math.ceil(pageChannels.length / chunkSize);

    const rows = [];
    for (let b = 0; b < numBatches; b++) {
        const chunk = pageChannels.slice(b * chunkSize, (b + 1) * chunkSize);
        const options = chunk.map(ch => {
            const overwrite = ch.permissionOverwrites.cache.get(userId);
            const isHidden = overwrite && overwrite.deny.has(PermissionFlagsBits.ViewChannel);
            const isForced = overwrite && overwrite.allow.has(PermissionFlagsBits.ViewChannel);
            const parentName = ch.parent ? ch.parent.name.slice(0, 20) : 'No Category';
            const statusText = isHidden ? '🙈 Hidden - Click to Unhide' : (isForced ? '👁️ Visible' : 'Default');

            return {
                label: `#${ch.name}`.slice(0, 100),
                value: ch.id,
                description: `${parentName} • ${statusText}`.slice(0, 100),
                emoji: isHidden ? '🙈' : (ch.type === ChannelType.GuildVoice ? '🔊' : '💬'),
                default: currentSelection.includes(ch.id)
            };
        });

        const startIdx = validPage * channelsPerPage + b * chunkSize + 1;
        const endIdx = validPage * channelsPerPage + b * chunkSize + chunk.length;
        const placeholder = `💬 Channels (${startIdx}-${endIdx} of ${customizableChannels.length})...`;

        const menu = new StringSelectMenuBuilder()
            .setCustomId(`cfg_select_chans_${validPage}_${b}`)
            .setPlaceholder(placeholder)
            .setMinValues(1)
            .setMaxValues(options.length)
            .addOptions(options);

        rows.push(new ActionRowBuilder().addComponents(menu));
    }

    const hasSelection = currentSelection.length > 0;
    let desc = hasSelection
        ? `✅ **Current selection (${currentSelection.length} channels):**\n${currentSelection.map(id => `<#${id}>`).join(', ')}\n\nClick **Continue** below to choose an action (Show / Hide / Reset).`
        : `Select any channels from the dropdown menu(s) below, then click **Continue**.\n*(Showing channels ${validPage * channelsPerPage + 1}-${Math.min((validPage + 1) * channelsPerPage, customizableChannels.length)} of ${customizableChannels.length}. All channels including hidden ones are listed!)*`;

    desc += '\n\n🛡️ *Protected channels (rules, announcements, configure) cannot be hidden and are omitted.*';

    const embed = new EmbedBuilder()
        .setTitle('💬 Channel Visibility Settings')
        .setDescription(desc)
        .setColor(EMBED_COLOR)
        .setFooter({ text: `Page ${validPage + 1} of ${totalPages} • Total channels: ${customizableChannels.length}` });

    const btnRow = new ActionRowBuilder();
    if (totalPages > 1 && validPage > 0) {
        btnRow.addComponents(
            new ButtonBuilder().setCustomId('cfg_btn_chans_prev').setLabel('◀️ Prev').setStyle(ButtonStyle.Secondary)
        );
    }

    btnRow.addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_btn_continue_channels')
            .setLabel('➡️ Continue')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_btn_clear_chans')
            .setLabel('🔄 Clear Selection')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('cfg_act_unhide_all')
            .setLabel('👁️ Unhide All')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_main')
            .setLabel('🏠 Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );

    if (totalPages > 1 && validPage < totalPages - 1) {
        btnRow.addComponents(
            new ButtonBuilder().setCustomId('cfg_btn_chans_next').setLabel('Next ▶️').setStyle(ButtonStyle.Secondary)
        );
    }

    rows.push(btnRow);
    return { embed, rows };
}

async function buildExclusiveMenuComponents(guild, userId, currentSelection = []) {
    const allChannels = await guild.channels.fetch().catch(() => guild.channels.cache);
    const configChannel = allChannels.get(CHANNEL_CONFIG_ID);
    const configParentId = configChannel?.parentId;

    const categories = [];
    const protectedCategoryNames = [];

    for (const [, ch] of allChannels) {
        if (ch.type === ChannelType.GuildCategory) {
            if (isProtectedCategory(ch.id, configParentId)) {
                protectedCategoryNames.push(ch.name);
            } else {
                categories.push(ch);
            }
        }
    }
    categories.sort((a, b) => a.position - b.position);

    const rows = [];
    const chunkSize = 25;
    const numBatches = Math.ceil(categories.length / chunkSize);

    for (let b = 0; b < numBatches && b < 4; b++) {
        const chunk = categories.slice(b * chunkSize, (b + 1) * chunkSize);
        const options = chunk.map(cat => {
            const overwrite = cat.permissionOverwrites.cache.get(userId);
            const isHidden = overwrite && overwrite.deny.has(PermissionFlagsBits.ViewChannel);

            return {
                label: cat.name.slice(0, 100),
                value: cat.id,
                description: isHidden ? '🙈 Currently Hidden' : '👁️ Currently Visible',
                emoji: isHidden ? '🙈' : '📂',
                default: currentSelection.includes(cat.id)
            };
        });

        const placeholder = numBatches === 1
            ? '🌟 Choose categories to keep visible...'
            : `🌟 Categories (${b * chunkSize + 1}-${Math.min((b + 1) * chunkSize, categories.length)})...`;

        const menu = new StringSelectMenuBuilder()
            .setCustomId(`cfg_select_excl_${b}`)
            .setPlaceholder(placeholder)
            .setMinValues(1)
            .setMaxValues(options.length)
            .addOptions(options);

        rows.push(new ActionRowBuilder().addComponents(menu));
    }

    const hasSelection = currentSelection.length > 0;
    let desc = hasSelection
        ? `✅ **Selected to keep visible (${currentSelection.length} categories):**\n${currentSelection.map(id => `<#${id}>`).join(', ')}\n\nClick **Continue** below to apply your exclusive view.`
        : 'Select the categories you want to keep visible in your channel list.\nAll other non-protected categories will be hidden from your view.';

    if (protectedCategoryNames.length > 0) {
        desc += `\n\n🛡️ *Protected categories are always preserved and will remain visible: ${protectedCategoryNames.map(n => `\`${n}\``).join(', ')}*`;
    }

    const embed = new EmbedBuilder()
        .setTitle('🌟 Exclusive View (Only Show Selected)')
        .setDescription(desc)
        .setColor(EMBED_COLOR)
        .setFooter({ text: 'All server categories shown above' });

    const btnRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('cfg_btn_continue_exclusive')
            .setLabel('➡️ Continue')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_act_unhide_all')
            .setLabel('👁️ Unhide All')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('cfg_nav_main')
            .setLabel('⬅️ Back to Dashboard')
            .setStyle(ButtonStyle.Secondary)
    );
    rows.push(btnRow);

    return { embed, rows };
}

module.exports = {
    buildCategoriesMenuComponents,
    buildChannelsMenuComponents,
    buildExclusiveMenuComponents
};
