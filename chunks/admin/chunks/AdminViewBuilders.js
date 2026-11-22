const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ADMIN_CHANNEL_ID } = require('./AdminConstants');
const { ADMIN_ROLE_ID, MODERATOR_ROLE_IDS, PROTECTED_ROLE_IDS } = require('../../data/roles');

function buildAdminHelpView() {
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('⚡ The Lines • Bot Command Center & Prefix Guide')
        .setDescription(
            `Welcome to the **Admin Control Channel** (<#${ADMIN_CHANNEL_ID}>).\n` +
            `This bot utilizes both **slash prefixes** (\`/\`) and interactive panels. Below is the full directory of administrative commands, controls, and automated channels.`
        )
        .addFields(
            {
                name: '📢 `/announce`',
                value:
                    `• **Usage**: Type \`/announce\` in this channel or <#1571428902126100520>\n` +
                    `• **Description**: Interactive announcement publisher. Allows creating new public announcement threads or posting updates to existing threads across destination channels (<#1571735492624646184>, <#1571401308814975048>, <#1571735578758619249>, <#1571428902126100520>), adding attachments, and optional ping.\n` +
                    `• **Permission**: \`Administrator\``,
                inline: false
            },
            {
                name: '⚙️ `/disabled`',
                value:
                    `• **Usage**: Type \`/disabled\` in this channel\n` +
                    `• **Description**: Opens the Channel Restriction Dashboard. Restrict text messages, media/attachments, or both with role-based scoping or server-wide enforcement.\n` +
                    `• **Permission**: \`Administrator\``,
                inline: false
            },
            {
                name: '🗑️ `/delete:[password]`',
                value:
                    `• **Usage**: Type \`/delete:[password]\` in any channel\n` +
                    `• **Description**: Channel message purge. The trigger message is instantly deleted to prevent password exposure. Prompts with choices to delete **All Messages** or **Bot Chats Only**, and writes a detailed audit log to <#1573390497379123362>.\n` +
                    `• **Permission**: \`Administrator\` + \`CLEAR_PASSWORD\` (.env)`,
                inline: false
            },
            {
                name: '🔗 `/invite password:[password]`',
                value:
                    `• **Usage**: Type \`/invite password:[password]\` in <#${ADMIN_CHANNEL_ID}>\n` +
                    `• **Description**: Ephemeral interactive invite generator. Configures permanent or temporary expiration, user limits, and optional inviter attribution in welcome, goodbye, and ban notices. Automatically logs to <#1573390497379123362> and indexes in database.\n` +
                    `• **Permission**: Staff Roles (<@&${ADMIN_ROLE_ID}>, <@&${MODERATOR_ROLE_IDS[1]}>, <@&${PROTECTED_ROLE_IDS[2]}>, <@&${MODERATOR_ROLE_IDS[2]}>) + \`INVITE_PASSWORD\` (.env)`,
                inline: false
            },
            {
                name: '🛡️ Moderation: `/ban`, `/mute`, `/kick`',
                value:
                    `• **Usage**: \`/ban @user\`, \`/mute @user\`, \`/kick @user\` in any channel\n` +
                    `• **Description**: Advanced interactive moderation suite. Opens an ephemeral step-by-step setup (channel vs server scope, calendar duration selector, preset or custom reason, rejoin restriction, automatic DM notice, and audit logs).\n` +
                    `• **Un-actions**: \`/unban @user\`, \`/unmute @user\`, \`/unrestrict\` (interactive database picker)\n` +
                    `• **Protected**: Bots and staff roles (<@&${ADMIN_ROLE_ID}>, <@&${MODERATOR_ROLE_IDS[1]}>, <@&${PROTECTED_ROLE_IDS[2]}>, <@&${MODERATOR_ROLE_IDS[2]}>) cannot be moderated.\n` +
                    `• **Permission**: Staff Roles (<@&${ADMIN_ROLE_ID}>, <@&${MODERATOR_ROLE_IDS[1]}>, <@&${MODERATOR_ROLE_IDS[2]}>) or \`Administrator\``,
                inline: false
            },
            {
                name: '📋 `/` or `/help`',
                value:
                    `• **Usage**: Type \`/\` or \`/help\` in this channel\n` +
                    `• **Description**: Instantly displays this available commands overview.\n` +
                    `• **Permission**: \`Administrator\``,
                inline: false
            },
            {
                name: '🌐 Active Automated Channels',
                value:
                    `• **Verification**: <#1571390881620172840> *(Rules modal + auto role)*\n` +
                    `• **Server Rules**: <#1571734698760216586> *(Auto-updating from Rules.json)*\n` +
                    `• **Personal Invites**: <#1573384681427177536> *(Unique tracker links)*\n` +
                    `• **Welcome & Departures**: <#1571389048449400984> *(Join / Leave / Ban alerts)*\n` +
                    `• **Purge Audit Logs**: <#1573390497379123362> *(Clear history)*\n` +
                    `• **Radio Player**: <#1573314968139333724> *(Voice stream controls)*\n` +
                    `• **YouTube Feed**: <#1571401308814975048> *(Auto new video drop alerts)*`,
                inline: false
            }
        )
        .setFooter({ text: 'The Lines Moderation & Operations System' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_admin_cmd_announce')
            .setLabel('📢 Make Announcement')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_admin_cmd_disabled')
            .setLabel('⚙️ Channel Restrictions')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_admin_cmd_refresh')
            .setLabel('🔄 Refresh Info')
            .setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [row] };
}

module.exports = {
    buildAdminHelpView
};
