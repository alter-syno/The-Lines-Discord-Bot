const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    AUDIT_LOG_CHANNEL_ID
} = require('./ClearMessageConstants');

function buildPurgePrompt(channel, user) {
    const embed = new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle('⚠️ Select Channel Purge Scope')
        .setDescription(
            `Authorization verified for **${user.username}**.\n` +
            `Please select what you would like to purge in <#${channel.id}>:\n\n` +
            `• **Target Channel**: <#${channel.id}> (\`#${channel.name}\`)\n` +
            `• **Initiated By**: <@${user.id}> (\`${user.tag}\`)\n\n` +
            `**Options:**\n` +
            `🗑️ **Delete All Messages**: Completely wipes all user and bot messages in this channel.\n` +
            `🤖 **Delete Bot Chats Only**: Deletes all bot messages AND user messages that mention the bot, keeping normal human conversations intact.\n\n` +
            `⚠️ **This action is permanent and cannot be undone.**`
        )
        .setFooter({ text: 'Private purge controls • Only you can see this' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`clear_all_${channel.id}_${user.id}`)
            .setLabel('Delete All Messages')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('🗑️'),
        new ButtonBuilder()
            .setCustomId(`clear_bots_${channel.id}_${user.id}`)
            .setLabel('Delete Bot Chats Only')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🤖'),
        new ButtonBuilder()
            .setCustomId(`clear_cancel_${channel.id}_${user.id}`)
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('✖️')
    );

    return { embed, row };
}

async function executePurge(channel, isBotsOnly, client) {
    let totalDeleted = 0;
    let continueDeleting = true;
    let lastId = null;

    while (continueDeleting) {
        try {
            const fetchOptions = { limit: 100 };
            if (isBotsOnly && lastId) {
                fetchOptions.before = lastId;
            }

            const fetched = await channel.messages.fetch(fetchOptions);
            if (fetched.size === 0) break;

            const targetMessages = isBotsOnly
                ? fetched.filter(m =>
                    m.author.bot ||
                    m.mentions.has(client.user.id) ||
                    m.mentions.users.some(u => u.bot)
                  )
                : fetched;

            if (isBotsOnly) {
                lastId = fetched.last().id;
            }

            if (targetMessages.size > 0) {
                const now = Date.now();
                const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;
                const bulkDeletable = targetMessages.filter(m => m.createdTimestamp > fourteenDaysAgo);
                const olderMessages = targetMessages.filter(m => m.createdTimestamp <= fourteenDaysAgo);

                if (bulkDeletable.size > 0) {
                    const deleted = await channel.bulkDelete(bulkDeletable, true);
                    totalDeleted += deleted.size;
                }

                if (olderMessages.size > 0) {
                    for (const [, oldMsg] of olderMessages) {
                        await oldMsg.delete().catch(() => {});
                        totalDeleted++;
                    }
                }
            }

            if (!isBotsOnly && fetched.size <= 1) {
                continueDeleting = false;
            }
            if (isBotsOnly && fetched.size < 100) {
                continueDeleting = false;
            }
        } catch (err) {
            console.error('[ClearMessage] Purge loop error:', err);
            break;
        }
    }

    return totalDeleted;
}

async function sendAuditLog(client, channel, user, totalDeleted, isBotsOnly) {
    try {
        const auditChannel = await client.channels.fetch(AUDIT_LOG_CHANNEL_ID).catch(() => null);
        if (!auditChannel) return;

        const auditEmbed = new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('🗑️ Channel Message Purge Audit Log')
            .setDescription(
                `A channel purge was executed using administrative authorization.`
            )
            .addFields(
                {
                    name: '👤 Executed By',
                    value: `<@${user.id}> (\`${user.tag}\`)\n**User ID**: \`${user.id}\``,
                    inline: true
                },
                {
                    name: '📍 Target Channel',
                    value: `<#${channel.id}> (\`#${channel.name}\`)\n**Channel ID**: \`${channel.id}\``,
                    inline: true
                },
                {
                    name: '🎯 Purge Scope',
                    value: isBotsOnly ? '🤖 **Bot Chats & Bot Mentions**' : '🗑️ **All Messages**',
                    inline: true
                },
                {
                    name: '📊 Messages Purged',
                    value: `**${totalDeleted}** messages`,
                    inline: true
                },
                {
                    name: '📁 Category',
                    value: channel.parent ? channel.parent.name : 'None',
                    inline: true
                },
                {
                    name: '🔐 Password Check',
                    value: '✅ Authenticated via `.env` *(Hidden)*',
                    inline: true
                },
                {
                    name: '⏱️ Timestamp',
                    value: `<t:${Math.floor(Date.now() / 1000)}:F> (<t:${Math.floor(Date.now() / 1000)}:R>)`,
                    inline: false
                }
            )
            .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
            .setFooter({ text: 'The Lines · Security Audit Log' })
            .setTimestamp();

        await auditChannel.send({ embeds: [auditEmbed] });
        console.log(`[ClearMessage] Purge audit log sent to #${auditChannel.name} for #${channel.name} by ${user.tag}`);
    } catch (auditErr) {
        console.error('[ClearMessage] Error sending audit log:', auditErr);
    }
}

module.exports = {
    buildPurgePrompt,
    executePurge,
    sendAuditLog
};
