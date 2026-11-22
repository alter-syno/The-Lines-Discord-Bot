const {
    deferEphemeral,
    deferUpdate,
    safeReply,
    EMBED_COLOR,
    userSelectionState
} = require('./ChannelRoutesConstants');
const { buildDashboardEmbed, buildDashboardRows } = require('./ChannelRoutesViewBuilders');
const {
    handleCategoryNavigation,
    handleCategorySelection,
    handleCategoryClear,
    handleCategoryContinue,
    handleCategoryAction
} = require('./ChannelRoutesCategoryActions');
const {
    handleChannelNavigation,
    handleChannelPagination,
    handleChannelSelection,
    handleChannelClear,
    handleChannelContinue,
    handleChannelAction
} = require('./ChannelRoutesChannelActions');
const {
    handleExclusiveNavigation,
    handleExclusiveSelection,
    handleExclusiveContinue,
    handleExclusiveApply
} = require('./ChannelRoutesExclusiveActions');
const {
    handleUnhideAll,
    handleStatusView
} = require('./ChannelRoutesGlobalActions');

async function handleChannelInteraction(interaction) {
    const customId = interaction.customId;
    if (!customId) return false;

    const isChannelRouteInteraction =
        customId === 'btn_channel_configure' ||
        customId === 'configure_channels' ||
        customId === 'configure' ||
        customId.startsWith('cfg_');

    if (!isChannelRouteInteraction) return false;

    const userId = interaction.user.id;
    const guild = interaction.guild;

    if (!guild) {
        await safeReply(interaction, {
            content: '❌ This command can only be used inside a Discord server.',
            ephemeral: true
        });
        return true;
    }

    try {
        if (customId === 'btn_channel_configure' || customId === 'configure_channels' || customId === 'configure') {
            await deferEphemeral(interaction);
            const embed = buildDashboardEmbed(interaction.user);
            const rows = buildDashboardRows();
            return await interaction.editReply({ embeds: [embed], components: rows });
        }

        if (customId === 'cfg_nav_main') {
            await deferUpdate(interaction);
            const embed = buildDashboardEmbed(interaction.user);
            const rows = buildDashboardRows();
            return await interaction.editReply({ embeds: [embed], components: rows });
        }

        if (customId === 'cfg_nav_categories') {
            return await handleCategoryNavigation(interaction, guild, userId);
        }

        if (customId.startsWith('cfg_select_cats_') || customId === 'cfg_select_categories') {
            return await handleCategorySelection(interaction, guild, userId, customId);
        }

        if (customId === 'cfg_btn_clear_cats') {
            return await handleCategoryClear(interaction, guild, userId);
        }

        if (customId === 'cfg_btn_continue_categories') {
            return await handleCategoryContinue(interaction, guild, userId);
        }

        if (customId === 'cfg_act_show_cats' || customId === 'cfg_act_hide_cats' || customId === 'cfg_act_reset_cats') {
            return await handleCategoryAction(interaction, guild, userId, customId);
        }

        if (customId === 'cfg_nav_channels') {
            return await handleChannelNavigation(interaction, guild, userId);
        }

        if (customId === 'cfg_btn_chans_prev' || customId === 'cfg_btn_chans_next') {
            return await handleChannelPagination(interaction, userId, customId);
        }

        if (customId.startsWith('cfg_select_chans_') || customId === 'cfg_select_channels') {
            return await handleChannelSelection(interaction, guild, userId, customId);
        }

        if (customId === 'cfg_btn_clear_chans') {
            return await handleChannelClear(interaction, guild, userId);
        }

        if (customId === 'cfg_btn_continue_channels') {
            return await handleChannelContinue(interaction, guild, userId);
        }

        if (customId === 'cfg_act_show_chans' || customId === 'cfg_act_hide_chans' || customId === 'cfg_act_reset_chans') {
            return await handleChannelAction(interaction, guild, userId, customId);
        }

        if (customId === 'cfg_nav_exclusive') {
            return await handleExclusiveNavigation(interaction, guild, userId);
        }

        if (customId.startsWith('cfg_select_excl_') || customId === 'cfg_select_exclusive') {
            return await handleExclusiveSelection(interaction, guild, userId, customId);
        }

        if (customId === 'cfg_btn_continue_exclusive') {
            return await handleExclusiveContinue(interaction, guild, userId);
        }

        if (customId === 'cfg_act_apply_exclusive') {
            return await handleExclusiveApply(interaction, guild, userId);
        }

        if (customId === 'cfg_act_unhide_all' || customId === 'cfg_act_reset_all') {
            return await handleUnhideAll(interaction, guild, userId);
        }

        if (customId === 'cfg_nav_status') {
            return await handleStatusView(interaction, guild, userId);
        }

        return false;
    } catch (err) {
        console.error('[ChannelRoutes] Interaction Error:', err.message || err);

        const isNetworkOrTimeout = err.code === 'UND_ERR_CONNECT_TIMEOUT' || err.code === 10062 || (err.message && err.message.includes('timeout'));
        if (!isNetworkOrTimeout) {
            const replyPayload = {
                content: '❌ An error occurred while processing your channel configuration request. Please try again.',
                ephemeral: true
            };
            await safeReply(interaction, replyPayload);
        }
        return true;
    }
}

module.exports = {
    handleChannelInteraction
};
