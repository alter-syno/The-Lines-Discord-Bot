const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    userSessions,
    getDisabledChannel,
    setDisabledChannel,
    removeDisabledChannel,
    clearAllDisabledChannels
} = require('./Constants');
const { fetchAllGuildChannels } = require('./ChannelFetcher');
const { formatMode } = require('./HelperFunctions');
const {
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
} = require('./DashboardBuilders');

async function handleChannelConfigInteraction(interaction) {
    const { customId, user, member, guild } = interaction;

    const isAdmin = member?.permissions?.has(PermissionFlagsBits.Administrator) ||
                    guild?.ownerId === user.id;

    if (!isAdmin) {
        return await interaction.reply({
            content: '❌ You must have Administrator permissions to configure disabled channels.',
            ephemeral: true
        }).catch(() => null);
    }

    let session = userSessions.get(user.id);

    if (interaction.isStringSelectMenu() && customId.startsWith('dis_sel_channels_')) {
        if (!session) {
            session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: 0 };
        }

        const menuOptions = interaction.component.options.map(o => o.value);
        const otherSelected = (session.channelIds || []).filter(id => !menuOptions.includes(id));
        session.channelIds = Array.from(new Set([...otherSelected, ...interaction.values]));
        userSessions.set(user.id, session);

        const view = await buildChannelSelectView(guild, session, session.channelPage || 0);
        return await interaction.update(view);
    }

    if (interaction.isRoleSelectMenu() && customId === 'dis_sel_roles') {
        const roleIds = interaction.values;
        if (!session) {
            return await interaction.update(await buildMainDashboard(guild));
        }

        session.targetType = 'specific';
        session.roleIds = roleIds;

        const allChannels = await fetchAllGuildChannels(guild).catch(() => []);
        const channelMap = new Map(allChannels.map(c => [c.id, c.name]));

        const savedChannels = [];
        for (const chId of session.channelIds) {
            const channelName = channelMap.get(chId) || 'channel';
            const saved = setDisabledChannel(chId, {
                channelName,
                mode: session.mode,
                targetType: 'specific',
                roleIds: session.roleIds,
                updatedBy: user.tag
            });
            savedChannels.push(saved);
        }

        userSessions.delete(user.id);
        const view = buildSuccessView(savedChannels, session);
        return await interaction.update(view);
    }

    if (interaction.isStringSelectMenu()) {
        if (customId === 'dis_sel_edit_channel') {
            const channelId = interaction.values[0];
            const view = await buildEditChannelDetailView(guild, channelId);
            return await interaction.update(view);
        }

        if (customId === 'dis_sel_remove_channels') {
            const channelIds = interaction.values;
            for (const chId of channelIds) {
                removeDisabledChannel(chId);
            }
            const embed = new EmbedBuilder()
                .setTitle('🔓 Channels Re-Enabled')
                .setColor(0x57F287)
                .setDescription(
                    `Successfully removed restrictions from **${channelIds.length}** channel(s):\n` +
                    channelIds.map(id => `• <#${id}>`).join('\n') +
                    '\n\nUsers can now send messages normally.'
                );
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('btn_dis_home')
                    .setLabel('🏠 Back to Dashboard')
                    .setStyle(ButtonStyle.Primary)
            );
            return await interaction.update({ embeds: [embed], components: [row] });
        }
    }

    if (interaction.isButton()) {
        if (customId === 'btn_dis_home' || customId === 'btn_dis_refresh') {
            userSessions.delete(user.id);
            const view = await buildMainDashboard(guild);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_close') {
            userSessions.delete(user.id);
            try {
                if (interaction.message?.deletable) {
                    return await interaction.message.delete();
                } else {
                    return await interaction.update({
                        content: '🔒 Disabled channels configuration closed.',
                        embeds: [],
                        components: []
                    });
                }
            } catch (err) {
                return await interaction.update({
                    content: '🔒 Closed.',
                    embeds: [],
                    components: []
                });
            }
        }

        if (customId === 'btn_dis_cancel') {
            userSessions.delete(user.id);
            const view = await buildMainDashboard(guild);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_add') {
            session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: 0 };
            userSessions.set(user.id, session);
            const view = await buildChannelSelectView(guild, session, 0);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_select_all') {
            if (!session) session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: 0 };
            const allChannels = await fetchAllGuildChannels(guild);
            session.channelIds = allChannels.map(c => c.id);
            userSessions.set(user.id, session);
            const view = await buildChannelSelectView(guild, session, session.channelPage || 0);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_clear_sel') {
            if (!session) session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: 0 };
            session.channelIds = [];
            userSessions.set(user.id, session);
            const view = await buildChannelSelectView(guild, session, session.channelPage || 0);
            return await interaction.update(view);
        }

        if (customId.startsWith('btn_dis_chans_page_')) {
            const targetPage = parseInt(customId.replace('btn_dis_chans_page_', ''), 10) || 0;
            if (!session) session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: targetPage };
            session.channelPage = targetPage;
            userSessions.set(user.id, session);
            const view = await buildChannelSelectView(guild, session, targetPage);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_continue_mode') {
            if (!session || !session.channelIds || session.channelIds.length === 0) {
                const view = await buildChannelSelectView(guild, session, 0);
                return await interaction.update(view);
            }
            const view = buildModeSelectView(session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_change_channels') {
            if (!session) session = { channelIds: [], mode: null, targetType: 'all', roleIds: [], channelPage: 0 };
            const view = await buildChannelSelectView(guild, session, session.channelPage || 0);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_mode_no_messages' ||
            customId === 'btn_dis_mode_no_attachments' ||
            customId === 'btn_dis_mode_both') {
            if (!session || !session.channelIds || session.channelIds.length === 0) {
                return await interaction.update(await buildMainDashboard(guild));
            }

            if (customId === 'btn_dis_mode_no_messages') session.mode = 'no_messages';
            else if (customId === 'btn_dis_mode_no_attachments') session.mode = 'no_attachments';
            else session.mode = 'both';

            userSessions.set(user.id, session);

            if (session.editingChannelId) {
                const ch = getDisabledChannel(session.editingChannelId);
                if (ch) {
                    setDisabledChannel(ch.channelId, {
                        ...ch,
                        mode: session.mode,
                        updatedBy: user.tag
                    });
                    const updatedChannel = getDisabledChannel(session.editingChannelId);
                    userSessions.delete(user.id);
                    const view = await buildEditChannelDetailView(guild, updatedChannel.channelId);
                    return await interaction.update(view);
                }
            }

            const view = buildTargetSelectView(session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_back_mode') {
            if (!session) return await interaction.update(await buildMainDashboard(guild));
            const view = buildModeSelectView(session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_target_all') {
            if (!session || !session.channelIds || session.channelIds.length === 0) {
                return await interaction.update(await buildMainDashboard(guild));
            }

            session.targetType = 'all';
            session.roleIds = [];

            if (session.editingChannelId) {
                const ch = getDisabledChannel(session.editingChannelId);
                if (ch) {
                    setDisabledChannel(ch.channelId, {
                        ...ch,
                        targetType: 'all',
                        roleIds: [],
                        updatedBy: user.tag
                    });
                    userSessions.delete(user.id);
                    const view = await buildEditChannelDetailView(guild, ch.channelId);
                    return await interaction.update(view);
                }
            }

            const allChannels = await fetchAllGuildChannels(guild).catch(() => []);
            const channelMap = new Map(allChannels.map(c => [c.id, c.name]));

            const savedChannels = [];
            for (const chId of session.channelIds) {
                const channelName = channelMap.get(chId) || 'channel';
                const saved = setDisabledChannel(chId, {
                    channelName,
                    mode: session.mode,
                    targetType: 'all',
                    roleIds: [],
                    updatedBy: user.tag
                });
                savedChannels.push(saved);
            }

            userSessions.delete(user.id);
            const view = buildSuccessView(savedChannels, session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_target_specific') {
            if (!session) return await interaction.update(await buildMainDashboard(guild));
            const view = buildSpecificRolesPickerView(session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_back_target') {
            if (!session) return await interaction.update(await buildMainDashboard(guild));
            const view = buildTargetSelectView(session);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_edit') {
            userSessions.delete(user.id);
            const view = await buildEditSelectView(guild);
            return await interaction.update(view);
        }

        if (customId.startsWith('btn_dis_chg_mode_')) {
            const channelId = customId.replace('btn_dis_chg_mode_', '');
            const ch = getDisabledChannel(channelId);
            if (!ch) return await interaction.update(await buildMainDashboard(guild));

            userSessions.set(user.id, {
                channelIds: [channelId],
                mode: ch.mode,
                targetType: ch.targetType,
                roleIds: ch.roleIds,
                editingChannelId: channelId
            });

            const view = buildModeSelectView({ channelIds: [channelId], mode: ch.mode });
            return await interaction.update(view);
        }

        if (customId.startsWith('btn_dis_chg_target_')) {
            const channelId = customId.replace('btn_dis_chg_target_', '');
            const ch = getDisabledChannel(channelId);
            if (!ch) return await interaction.update(await buildMainDashboard(guild));

            userSessions.set(user.id, {
                channelIds: [channelId],
                mode: ch.mode,
                targetType: ch.targetType,
                roleIds: ch.roleIds,
                editingChannelId: channelId
            });

            const view = buildTargetSelectView({ channelIds: [channelId], mode: ch.mode });
            return await interaction.update(view);
        }

        if (customId.startsWith('btn_dis_rem_one_')) {
            const channelId = customId.replace('btn_dis_rem_one_', '');
            removeDisabledChannel(channelId);
            const embed = new EmbedBuilder()
                .setTitle('🔓 Restriction Removed')
                .setColor(0x57F287)
                .setDescription(`Successfully removed restrictions from <#${channelId}>.`);
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('btn_dis_home')
                    .setLabel('🏠 Back to Dashboard')
                    .setStyle(ButtonStyle.Primary)
            );
            return await interaction.update({ embeds: [embed], components: [row] });
        }

        if (customId === 'btn_dis_remove') {
            userSessions.delete(user.id);
            const view = await buildRemoveSelectView(guild);
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_clear_all') {
            userSessions.delete(user.id);
            const view = buildClearAllConfirmView();
            return await interaction.update(view);
        }

        if (customId === 'btn_dis_confirm_clear_all') {
            clearAllDisabledChannels();
            const embed = new EmbedBuilder()
                .setTitle('🔄 All Restrictions Cleared')
                .setColor(0x57F287)
                .setDescription('All channel restrictions have been successfully removed. All channels are now open.');
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('btn_dis_home')
                    .setLabel('🏠 Back to Dashboard')
                    .setStyle(ButtonStyle.Primary)
            );
            return await interaction.update({ embeds: [embed], components: [row] });
        }
    }
}

module.exports = {
    handleChannelConfigInteraction
};
