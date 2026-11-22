const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    PRESET_REASONS
} = require('./ModerationConstants');
const { getCalendarDateOptions } = require('./ModerationHelpers');

function buildStepScope(session) {
    const isBan = session.action === 'ban';
    const actionLabel = isBan ? 'Ban User' : 'Mute User';
    const color = isBan ? 0xed4245 : 0xe67e22;

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`🛡️ ${actionLabel} • Step 1 of 4: Select Scope`)
        .setDescription(
            `Configure the scope for <@${session.targetUser.id}> (\`${session.targetUser.tag}\`):\n\n` +
            `• **📍 This Channel Only**: Restricts user solely inside <#${session.channelId}>.\n` +
            `• **🌐 Entire Server**: Applies the ${session.action} server-wide across all channels.\n\n` +
            `*Click an option below to proceed to Step 2:*`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 1 of 4: Scope Selection' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_scope_ch_${session.sessionId}`)
            .setLabel('📍 This Channel Only')
            .setStyle(session.scope === 'channel' ? ButtonStyle.Primary : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_scope_srv_${session.sessionId}`)
            .setLabel('🌐 Entire Server')
            .setStyle(session.scope === 'server' ? ButtonStyle.Primary : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [row] };
}

function buildStepDuration(session) {
    const isBan = session.action === 'ban';
    const actionLabel = isBan ? 'Ban User' : 'Mute User';
    const color = isBan ? 0xed4245 : 0xe67e22;

    const scopeLabel = session.scope === 'channel'
        ? `📍 Channel (<#${session.channelId}>)`
        : '🌐 Entire Server';

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`🛡️ ${actionLabel} • Step 2 of 4: Select Duration (Calendar & Presets)`)
        .setDescription(
            `Choose duration for <@${session.targetUser.id}>:\n\n` +
            `• **Scope Selected:** ${scopeLabel}\n` +
            `• **Current Duration:** **${session.durationFormatted || 'Not chosen yet'}**\n\n` +
            `Select **Permanent**, a quick preset button, or choose an exact date from the **Calendar Menu**:`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 2 of 4: Duration & Calendar' });

    const rowButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_dur_perm_${session.sessionId}`)
            .setLabel('♾️ Permanent')
            .setStyle(session.isPermanent ? ButtonStyle.Danger : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_dur_quick_1h_${session.sessionId}`)
            .setLabel('⏱️ 1 Hour')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_dur_quick_1d_${session.sessionId}`)
            .setLabel('⏱️ 1 Day')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_dur_quick_7d_${session.sessionId}`)
            .setLabel('⏱️ 7 Days')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_dur_quick_30d_${session.sessionId}`)
            .setLabel('⏱️ 30 Days')
            .setStyle(ButtonStyle.Secondary)
    );

    const calSelect = new StringSelectMenuBuilder()
        .setCustomId(`step_dur_cal_${session.sessionId}`)
        .setPlaceholder('📅 Pick from Calendar (Upcoming Dates & Times)...')
        .addOptions(getCalendarDateOptions());

    const rowCal = new ActionRowBuilder().addComponents(calSelect);

    const rowNav = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_nav_scope_${session.sessionId}`)
            .setLabel('⬅️ Back to Scope')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [rowButtons, rowCal, rowNav] };
}

function buildStepReason(session) {
    const isBan = session.action === 'ban';
    const actionLabel = isBan ? 'Ban User' : 'Mute User';
    const color = isBan ? 0xed4245 : 0xe67e22;

    const scopeLabel = session.scope === 'channel'
        ? `📍 Channel (<#${session.channelId}>)`
        : '🌐 Entire Server';

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`🛡️ ${actionLabel} • Step 3 of 4: Select Reason`)
        .setDescription(
            `Select or enter the reason for moderating <@${session.targetUser.id}>:\n\n` +
            `• **Scope:** ${scopeLabel}\n` +
            `• **Duration:** ${session.durationFormatted}\n` +
            `• **Selected Reason:** \`${session.reason || 'None selected yet'}\`\n\n` +
            `Pick a standard reason from the dropdown, or click **Enter Custom Reason**:`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 3 of 4: Reason Selection' });

    const reasonSelect = new StringSelectMenuBuilder()
        .setCustomId(`step_reason_select_${session.sessionId}`)
        .setPlaceholder('📋 Select an official reason...')
        .addOptions([
            ...PRESET_REASONS.map((r, i) => ({
                label: r.label,
                value: `preset_${i}`,
                description: r.value
            })),
            {
                label: '📝 Enter Custom Reason (Type modal text)',
                value: 'preset_custom',
                description: 'Open a custom text box to type a specific note'
            }
        ]);

    const rowSelect = new ActionRowBuilder().addComponents(reasonSelect);

    const rowNav = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_custom_reason_btn_${session.sessionId}`)
            .setLabel('📝 Enter Custom Reason')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`step_nav_dur_${session.sessionId}`)
            .setLabel('⬅️ Back to Duration')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [rowSelect, rowNav] };
}

function buildStepConfirm(session) {
    const isBan = session.action === 'ban';
    const actionLabel = isBan ? 'Ban User' : 'Mute User';
    const color = isBan ? 0xed4245 : 0xe67e22;

    const scopeLabel = session.scope === 'channel'
        ? `📍 This Channel (<#${session.channelId}>)`
        : '🌐 Entire Server (All Channels)';

    const durationLabel = session.isPermanent
        ? '♾️ **Permanent**'
        : `⏱️ **Temporary** (${session.durationFormatted}) - Expires <t:${Math.floor(new Date(session.expiresAt).getTime() / 1000)}:R>`;

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`🛡️ ${actionLabel} • Step 4 of 4: Review & Confirm`)
        .setDescription(
            `Please review the moderation parameters before execution:\n\n` +
            `• **Target User**: <@${session.targetUser.id}> (\`${session.targetUser.tag}\`)\n` +
            `• **Action**: **${actionLabel.toUpperCase()}**\n` +
            `• **Scope**: ${scopeLabel}\n` +
            `• **Duration**: ${durationLabel}\n` +
            `• **Reason**: \`${session.reason}\`\n\n` +
            `⚠️ Click **Confirm & Execute** to apply the moderation action immediately.`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 4 of 4: Confirmation & Execution' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_execute_${session.sessionId}`)
            .setLabel(`✅ Confirm & Execute ${isBan ? 'Ban' : 'Mute'}`)
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`step_nav_reason_${session.sessionId}`)
            .setLabel('⬅️ Back to Reason')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [row] };
}

function buildKickStepPolicy(session) {
    const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle('👟 Kick Member • Step 1 of 3: Rejoin Policy')
        .setDescription(
            `Select the rejoin restriction policy for <@${session.targetUser.id}> (\`${session.targetUser.tag}\`):\n\n` +
            `• **🚫 Restrict Rejoining (Blacklist)**:\n` +
            `Kicks the member now and prevents them from returning. If they join via an invite, they are automatically kicked and sent a DM.\n\n` +
            `• **👟 Kick Only (Allow Rejoin)**:\n` +
            `Kicks the member now, but permits them to rejoin if they obtain an invite.`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 1 of 3: Rejoin Policy' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_kick_policy_restrict_${session.sessionId}`)
            .setLabel('🚫 Restrict Rejoining (Blacklist)')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`step_kick_policy_only_${session.sessionId}`)
            .setLabel('👟 Kick Only (Allow Rejoin)')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row] };
}

function buildKickStepReason(session) {
    const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle('👟 Kick Member • Step 2 of 3: Select Reason')
        .setDescription(
            `Select or enter the reason for kicking <@${session.targetUser.id}>:\n\n` +
            `• **Rejoin Status:** ${session.restrictedRejoin ? '🚫 Restricted (Blacklisted)' : '👟 Kick Only (Allowed to rejoin)'}\n` +
            `• **Selected Reason:** \`${session.reason || 'None selected yet'}\`\n\n` +
            `Choose a reason from the dropdown or click **Enter Custom Reason**:`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 2 of 3: Reason Selection' });

    const reasonSelect = new StringSelectMenuBuilder()
        .setCustomId(`step_kick_reason_select_${session.sessionId}`)
        .setPlaceholder('📋 Select an official reason...')
        .addOptions([
            ...PRESET_REASONS.map((r, i) => ({
                label: r.label,
                value: `preset_${i}`,
                description: r.value
            })),
            {
                label: '📝 Enter Custom Reason (Type modal text)',
                value: 'preset_custom',
                description: 'Open a custom text box to type a specific note'
            }
        ]);

    const rowSelect = new ActionRowBuilder().addComponents(reasonSelect);

    const rowNav = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_custom_reason_btn_${session.sessionId}`)
            .setLabel('📝 Enter Custom Reason')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`step_nav_kick_policy_${session.sessionId}`)
            .setLabel('⬅️ Back')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [rowSelect, rowNav] };
}

function buildKickStepConfirm(session) {
    const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle('👟 Kick Member • Step 3 of 3: Review & Confirm')
        .setDescription(
            `Please review the kick parameters before execution:\n\n` +
            `• **Target User**: <@${session.targetUser.id}> (\`${session.targetUser.tag}\`)\n` +
            `• **Rejoin Policy**: ${session.restrictedRejoin ? '🚫 **Restricted from Rejoining**' : '👟 **Kick Only (Rejoining permitted)**'}\n` +
            `• **Reason**: \`${session.reason}\`\n\n` +
            `Click **Confirm & Execute Kick** to proceed.`
        )
        .setThumbnail(session.targetUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .setFooter({ text: 'Step 3 of 3: Confirmation' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`step_kick_execute_${session.sessionId}`)
            .setLabel('✅ Confirm & Execute Kick')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`step_nav_kick_reason_${session.sessionId}`)
            .setLabel('⬅️ Back to Reason')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`step_cancel_${session.sessionId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row] };
}

function buildUnrestrictPicker(restrictedUsers, moderatorId) {
    const embed = new EmbedBuilder()
        .setColor(0x2ecc71)
        .setTitle('🔓 Unrestrict Member • Choose from Database')
        .setDescription(
            `Found **${restrictedUsers.length}** user(s) currently restricted from rejoining this server.\n\n` +
            `Select a user from the dropdown menu below to remove their restriction and permit them to rejoin:`
        )
        .setFooter({ text: 'The Lines Moderation • Select a user from database' })
        .setTimestamp();

    const options = restrictedUsers.slice(0, 25).map(c => {
        const name = c.userTag || c.username || `User ${c.userId}`;
        const reason = c.reason || 'No reason provided';
        return {
            label: name.slice(0, 100),
            value: `unrestrict_target_${c.userId}`,
            description: `ID: ${c.userId} · ${reason}`.slice(0, 100)
        };
    });

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`unrestrict_select_${moderatorId}`)
        .setPlaceholder('📋 Select a restricted user...')
        .addOptions(options);

    const rowSelect = new ActionRowBuilder().addComponents(selectMenu);
    const rowCancel = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`unrestrict_cancel_${moderatorId}`)
            .setLabel('✖️ Cancel')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [rowSelect, rowCancel] };
}

function renderSessionView(session) {
    if (session.action === 'kick') {
        switch (session.step) {
            case 'reason':
                return buildKickStepReason(session);
            case 'confirm':
                return buildKickStepConfirm(session);
            case 'policy':
            default:
                return buildKickStepPolicy(session);
        }
    } else {
        switch (session.step) {
            case 'duration':
                return buildStepDuration(session);
            case 'reason':
                return buildStepReason(session);
            case 'confirm':
                return buildStepConfirm(session);
            case 'scope':
            default:
                return buildStepScope(session);
        }
    }
}

module.exports = {
    buildStepScope,
    buildStepDuration,
    buildStepReason,
    buildStepConfirm,
    buildKickStepPolicy,
    buildKickStepReason,
    buildKickStepConfirm,
    buildUnrestrictPicker,
    renderSessionView
};
