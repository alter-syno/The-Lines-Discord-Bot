/**
 * Helper to format mode names.
 */
function formatMode(mode) {
    switch (mode) {
        case 'no_messages':
            return '💬 No Messages (Text Disabled)';
        case 'no_attachments':
            return '📎 No Attachments (Files & Media Disabled)';
        case 'both':
        default:
            return '🚫 Both (No Messages & No Attachments)';
    }
}

/**
 * Helper to format target scope.
 */
function formatTarget(targetType, roleIds = []) {
    if (targetType === 'specific' && roleIds.length > 0) {
        return `🎯 Specific Roles (${roleIds.map(id => `<@&${id}>`).join(', ')})`;
    }
    return '🌐 All Roles Except Admin';
}

module.exports = {
    formatMode,
    formatTarget
};
