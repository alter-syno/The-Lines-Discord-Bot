const { PermissionFlagsBits } = require('./ModerationConstants');

async function registerModerationSlashCommands(client) {
    const commands = [
        {
            name: 'ban',
            description: 'Ban a member (step-by-step setup: channel or server, calendar duration, reason)',
            default_member_permissions: PermissionFlagsBits.BanMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'The user to ban', type: 6, required: true }
            ]
        },
        {
            name: 'mute',
            description: 'Mute a member from sending messages and attachments (step-by-step setup)',
            default_member_permissions: PermissionFlagsBits.ModerateMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'The user to mute', type: 6, required: true }
            ]
        },
        {
            name: 'kick',
            description: 'Kick a member from the server with optional rejoin restriction',
            default_member_permissions: PermissionFlagsBits.KickMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'The user to kick', type: 6, required: true }
            ]
        },
        {
            name: 'unban',
            description: 'Unban a user from channel or server',
            default_member_permissions: PermissionFlagsBits.BanMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'User mention or ID to unban', type: 3, required: true }
            ]
        },
        {
            name: 'unbanned',
            description: 'Alias for /unban',
            default_member_permissions: PermissionFlagsBits.BanMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'User mention or ID to unban', type: 3, required: true }
            ]
        },
        {
            name: 'unmute',
            description: 'Unmute a user from channel or server',
            default_member_permissions: PermissionFlagsBits.ModerateMembers.toString(),
            dm_permission: false,
            options: [
                { name: 'user', description: 'User to unmute', type: 6, required: true }
            ]
        },
        {
            name: 'unrestrict',
            description: 'Fetch and unrestrict a user from the database blacklist',
            default_member_permissions: PermissionFlagsBits.BanMembers.toString(),
            dm_permission: false
        }
    ];

    for (const [, guild] of client.guilds.cache) {
        await guild.commands.set(commands).catch(() => {});
    }
    console.log('[Moderation] Registered moderation slash commands via delayed bulk set.');
}

module.exports = {
    registerModerationSlashCommands
};
