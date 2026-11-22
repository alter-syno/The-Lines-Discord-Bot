const { setupChannelRoutes } = require('./ChannelRoutesSetup');
const { syncChannelRoutesMessage, handleChannelInteraction } = require('./ChannelRoutesSync');
const { CHANNEL_CONFIG_ID, PROTECTED_CATEGORY_IDS, PROTECTED_CHANNEL_IDS } = require('./ChannelRoutesConstants');
const { isProtectedCategory, isProtectedChannel, isProtected } = require('./ChannelRoutesProtection');

module.exports = {
    setupChannelRoutes,
    syncChannelRoutesMessage,
    handleChannelInteraction,
    CHANNEL_CONFIG_ID,
    PROTECTED_CATEGORY_IDS,
    PROTECTED_CHANNEL_IDS,
    isProtectedCategory,
    isProtectedChannel,
    isProtected
};
