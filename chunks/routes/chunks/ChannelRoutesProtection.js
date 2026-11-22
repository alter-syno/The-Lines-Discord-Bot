const { PROTECTED_CATEGORY_IDS, PROTECTED_CHANNEL_IDS, CHANNEL_CONFIG_ID } = require('./ChannelRoutesConstants');

function isProtectedCategory(catId, configParentId = null) {
    if (!catId) return false;
    if (PROTECTED_CATEGORY_IDS.has(catId)) return true;
    if (configParentId && catId === configParentId) return true;
    return false;
}

function isProtectedChannel(channelId, parentId = null) {
    if (!channelId) return false;
    if (PROTECTED_CHANNEL_IDS.has(channelId)) return true;
    if (channelId === CHANNEL_CONFIG_ID) return true;
    if (parentId && parentId === '1571735708002156695') return true;
    return false;
}

function isProtected(id, parentId = null, configParentId = null) {
    return isProtectedCategory(id, configParentId) || isProtectedChannel(id, parentId);
}

module.exports = {
    isProtectedCategory,
    isProtectedChannel,
    isProtected
};
