const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    safeReply,
    safeUpdate,
    safeFollowUp,
    processedMessages
} = require('./ClearMessageConstants');
const { buildPurgePrompt, executePurge, sendAuditLog } = require('./ClearMessagePurge');

function setupClearMessage(client) {
    client.once('clientReady', async () => {
        try {
            const commandData = {
                name: 'delete',
                description: 'Purge messages in this channel (Admin only)',
                defaultMemberPermissions: PermissionFlagsBits.Administrator,
                options: [
                    {
                        name: 'password',
                        description: 'Admin authorization password',
                        type: 3,
                        required: true
                    }
                ]
            };

            await client.application?.commands.create(commandData);

            client.guilds.cache.forEach(async (guild) => {
                await guild.commands.create(commandData).catch(() => {});
            });

            console.log('[ClearMessage] Registered native /delete slash command.');
        } catch (err) {
            console.error('[ClearMessage] Error registering slash command:', err.message);
        }
    });

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;

        const content = message.content.trim();
        const lower = content.toLowerCase();

        let inputPassword = null;
        if (lower.startsWith('/delete:')) {
            inputPassword = content.slice(8).trim();
        } else if (lower.startsWith('/delete ')) {
            inputPassword = content.slice(8).trim();
        } else {
            return;
        }

        if (processedMessages.has(message.id)) return;
        processedMessages.add(message.id);
        setTimeout(() => processedMessages.delete(message.id), 15_000);

        await message.delete().catch(() => {});

        if (!message.member || !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const warnMsg = await message.channel.send({
                content: `❌ <@${message.author.id}>, you must have Administrator permissions to use the purge command.`
            }).catch(() => null);
            if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 4000);
            return;
        }

        const expectedPassword = process.env.CLEAR_PASSWORD;
        if (!expectedPassword) {
            console.error('[ClearMessage] CLEAR_PASSWORD is not configured in .env!');
            const warnMsg = await message.channel.send({
                content: '⚠️ `CLEAR_PASSWORD` is not configured in the `.env` file.'
            }).catch(() => null);
            if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 4000);
            return;
        }

        if (inputPassword !== expectedPassword) {
            const warnMsg = await message.channel.send({
                content: `❌ <@${message.author.id}>, invalid authorization password.`
            }).catch(() => null);
            if (warnMsg) setTimeout(() => warnMsg.delete().catch(() => {}), 4000);
            return;
        }

        const bridgeRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`open_clear_ephemeral_${message.channel.id}_${message.author.id}`)
                .setLabel('View Private Purge Controls')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🔒')
        );

        const bridgeMsg = await message.channel.send({
            content: `🔒 <@${message.author.id}>, authorization verified. Click below to view your private purge controls:`,
            components: [bridgeRow]
        }).catch(() => null);

        if (bridgeMsg) {
            setTimeout(() => bridgeMsg.delete().catch(() => {}), 20_000);
        }
    });

    client.on('interactionCreate', async (interaction) => {
        if (interaction.isChatInputCommand() && interaction.commandName === 'delete') {
            if (interaction.replied || interaction.deferred) return;

            const isAdmin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);
            if (!isAdmin) {
                return safeReply(interaction, {
                    content: '❌ You must have Administrator permissions to use this command.',
                    ephemeral: true
                });
            }

            const inputPassword = interaction.options.getString('password', true).trim();
            const expectedPassword = process.env.CLEAR_PASSWORD;

            if (!expectedPassword) {
                return safeReply(interaction, {
                    content: '⚠️ `CLEAR_PASSWORD` is not configured in the `.env` file.',
                    ephemeral: true
                });
            }

            if (inputPassword !== expectedPassword) {
                return safeReply(interaction, {
                    content: '❌ Invalid authorization password.',
                    ephemeral: true
                });
            }

            const { embed, row } = buildPurgePrompt(interaction.channel, interaction.user);
            return safeReply(interaction, {
                content: `🔒 <@${interaction.user.id}>, authorization verified. Click below to view your private purge controls:`,
                embeds: [embed],
                components: [row],
                ephemeral: true
            });
        }

        if (!interaction.isButton()) return;
        const { customId, user } = interaction;

        if (customId.startsWith('open_clear_ephemeral_')) {
            if (interaction.replied || interaction.deferred) return;

            const parts = customId.split('_');
            const targetChannelId = parts[3];
            const targetUserId = parts[4];

            if (user.id !== targetUserId) {
                return safeReply(interaction, {
                    content: '❌ Only the administrator who initiated this purge can view these controls.',
                    ephemeral: true
                });
            }

            const targetChannel = (interaction.channel && interaction.channel.id === targetChannelId)
                ? interaction.channel
                : (await client.channels.fetch(targetChannelId).catch(() => null) || interaction.channel);

            const { embed, row } = buildPurgePrompt(targetChannel, user);

            await safeReply(interaction, {
                content: `🔒 <@${user.id}>, authorization verified. Click below to view your private purge controls:`,
                embeds: [embed],
                components: [row],
                ephemeral: true
            });

            interaction.message.delete().catch(() => {});
            return;
        }

        if (customId.startsWith('clear_cancel_')) {
            if (interaction.replied || interaction.deferred) return;

            const parts = customId.split('_');
            const targetUserId = parts[3];

            if (user.id !== targetUserId) {
                return safeReply(interaction, {
                    content: '❌ Only the administrator who initiated this purge can cancel it.',
                    ephemeral: true
                });
            }

            return safeUpdate(interaction, {
                content: '❌ Channel purge cancelled.',
                embeds: [],
                components: []
            });
        }

        if (customId.startsWith('clear_all_') || customId.startsWith('clear_bots_')) {
            if (interaction.replied || interaction.deferred) return;

            const parts = customId.split('_');
            const targetChannelId = parts[2];
            const targetUserId = parts[3];

            if (user.id !== targetUserId) {
                return safeReply(interaction, {
                    content: '❌ Only the administrator who initiated this purge can execute it.',
                    ephemeral: true
                });
            }

            const isBotsOnly = customId.startsWith('clear_bots_');
            const scopeLabel = isBotsOnly ? 'Bot Chats & Mentions' : 'All Messages';

            await safeUpdate(interaction, {
                content: `⏳ Purging messages (${scopeLabel}) in <#${targetChannelId}>... Please wait.`,
                embeds: [],
                components: []
            });

            const targetChannel = (interaction.channel && interaction.channel.id === targetChannelId)
                ? interaction.channel
                : (await client.channels.fetch(targetChannelId).catch(() => null) || interaction.channel);

            if (!targetChannel) {
                return safeFollowUp(interaction, {
                    content: '❌ Target channel could not be found or bot lacks access.',
                    ephemeral: true
                });
            }

            const totalDeleted = await executePurge(targetChannel, isBotsOnly, client);

            await safeFollowUp(interaction, {
                content: `✅ Successfully purged **${totalDeleted}** messages from <#${targetChannel.id}> (Scope: **${scopeLabel}**).`,
                ephemeral: true
            });

            await sendAuditLog(client, targetChannel, user, totalDeleted, isBotsOnly);
        }
    });
}

module.exports = {
    setupClearMessage
};
