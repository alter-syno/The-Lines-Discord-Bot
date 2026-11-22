const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    WELCOME_LANDING_CHANNEL_ID
} = require('./BotInviteConstants');
const { formatDuration } = require('./BotInviteHelpers');

function buildPermanentStep(user) {
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('🔗 Create Server Invite • Step 1/3 (Lifetime)')
        .setDescription(
            `Welcome <@${user.id}>!\n\n` +
            `**Is this invite link permanent?**\n` +
            `• **Permanent**: The invite link never expires unless manually deleted.\n` +
            `• **Temporary**: The invite link automatically expires after a specified duration.`
        )
        .setFooter({ text: 'The Lines · Staff Invite Creator' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`botinv_perm_yes_${user.id}`)
            .setLabel('Permanent (Never Expires)')
            .setStyle(ButtonStyle.Success)
            .setEmoji('♾️'),
        new ButtonBuilder()
            .setCustomId(`botinv_perm_no_${user.id}`)
            .setLabel('Temporary (Set Expiration)')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('⏱️'),
        new ButtonBuilder()
            .setCustomId(`botinv_cancel_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❌')
    );

    return { embeds: [embed], components: [row] };
}

function buildExpireStep(user) {
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('⏱️ Create Server Invite • Expiration Duration')
        .setDescription(
            `**When should this invite expire?**\n` +
            `Select how long this invite should remain active before expiring:`
        )
        .setFooter({ text: 'The Lines · Staff Invite Creator' });

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`botinv_expire_sel_${user.id}`)
        .setPlaceholder('Choose expiration duration...')
        .addOptions([
            { label: '30 Minutes', value: '1800', description: 'Expires in 30 minutes', emoji: '⏱️' },
            { label: '1 Hour', value: '3600', description: 'Expires in 1 hour', emoji: '⏱️' },
            { label: '6 Hours', value: '21600', description: 'Expires in 6 hours', emoji: '⏱️' },
            { label: '12 Hours', value: '43200', description: 'Expires in 12 hours', emoji: '⏱️' },
            { label: '1 Day (24 Hours)', value: '86400', description: 'Expires in 24 hours', emoji: '📅' },
            { label: '7 Days', value: '604800', description: 'Expires in 7 days', emoji: '📅' }
        ]);

    const selectRow = new ActionRowBuilder().addComponents(selectMenu);
    const cancelRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`botinv_cancel_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❌')
    );

    return { embeds: [embed], components: [selectRow, cancelRow] };
}

function buildLimitStep(user, session) {
    const durationLabel = session.isPermanent ? 'Permanent (Never Expires)' : formatDuration(session.maxAge);
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('👥 Create Server Invite • Step 2/3 (User Limit)')
        .setDescription(
            `**Current Configuration:**\n` +
            `• **Duration:** \`${durationLabel}\`\n\n` +
            `**Does this invite have a limit on the number of users?**\n` +
            `• **No Limit**: Unlimited members can join with this link.\n` +
            `• **Set Limit**: Deactivates automatically once maximum uses are reached.`
        )
        .setFooter({ text: 'The Lines · Staff Invite Creator' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`botinv_limit_no_${user.id}`)
            .setLabel('No Limit (Unlimited Uses)')
            .setStyle(ButtonStyle.Success)
            .setEmoji('♾️'),
        new ButtonBuilder()
            .setCustomId(`botinv_limit_yes_${user.id}`)
            .setLabel('Set User Limit')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔢'),
        new ButtonBuilder()
            .setCustomId(`botinv_cancel_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❌')
    );

    return { embeds: [embed], components: [row] };
}

function buildUsesStep(user) {
    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('🔢 Create Server Invite • How Many Users?')
        .setDescription(
            `**How many users can use this invite?**\n` +
            `Choose a preset number below, or click **Custom Amount** to enter an exact number:`
        )
        .setFooter({ text: 'The Lines · Staff Invite Creator' });

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`botinv_uses_sel_${user.id}`)
        .setPlaceholder('Choose maximum uses...')
        .addOptions([
            { label: '1 User (Single-Use)', value: '1', description: 'Deactivates after 1 user joins', emoji: '👤' },
            { label: '5 Users', value: '5', description: 'Up to 5 members', emoji: '👥' },
            { label: '10 Users', value: '10', description: 'Up to 10 members', emoji: '👥' },
            { label: '25 Users', value: '25', description: 'Up to 25 members', emoji: '👥' },
            { label: '50 Users', value: '50', description: 'Up to 50 members', emoji: '👥' },
            { label: '100 Users', value: '100', description: 'Up to 100 members', emoji: '👥' }
        ]);

    const selectRow = new ActionRowBuilder().addComponents(selectMenu);
    const btnRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`botinv_custom_modal_${user.id}`)
            .setLabel('Custom Amount...')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('✏️'),
        new ButtonBuilder()
            .setCustomId(`botinv_cancel_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❌')
    );

    return { embeds: [embed], components: [selectRow, btnRow] };
}

function buildNameStep(user, session, client) {
    const durationLabel = session.isPermanent ? 'Permanent (Never Expires)' : formatDuration(session.maxAge);
    const usesLabel = session.maxUses > 0 ? `${session.maxUses} member(s)` : 'Unlimited';
    const botName = client.user?.username || 'The Lines Bot';

    const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('👤 Create Server Invite • Step 3/3 (Inviter Attribution)')
        .setDescription(
            `**Current Configuration:**\n` +
            `• **Duration:** \`${durationLabel}\`\n` +
            `• **User Limit:** \`${usesLabel}\`\n\n` +
            `**Do you want to include your name in the invite?**\n\n` +
            `• **Yes, Include My Name**:\n` +
            `  Your name (**${user.username}**) will be credited publicly in <#${WELCOME_LANDING_CHANNEL_ID}> (e.g. *"**${user.username}** invited you to join"*), and in goodbye and ban notices.\n\n` +
            `• **No, Anonymous (Bot Name)**:\n` +
            `  The bot's name (**${botName}**) will appear publicly in welcome, goodbye, and ban notices. Your admin ID and username are still safely indexed and stored in the database.`
        )
        .setFooter({ text: 'The Lines · Staff Invite Creator' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`botinv_name_yes_${user.id}`)
            .setLabel('Yes, Include My Name')
            .setStyle(ButtonStyle.Success)
            .setEmoji('👤'),
        new ButtonBuilder()
            .setCustomId(`botinv_name_no_${user.id}`)
            .setLabel('No, Use Bot Name (Masked)')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🤖'),
        new ButtonBuilder()
            .setCustomId(`botinv_cancel_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❌')
    );

    return { embeds: [embed], components: [row] };
}

module.exports = {
    buildPermanentStep,
    buildExpireStep,
    buildLimitStep,
    buildUsesStep,
    buildNameStep
};
