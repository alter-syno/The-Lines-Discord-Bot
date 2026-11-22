const {
    upsertReactionRoleMessage,
    getAllReactionRoleMessages,
    ROLE_CHANNEL_ID,
    categories,
    roleMessageMap
} = require('./RolesConstants');
const { buildCategoryEmbed, findExistingCategoryMessage } = require('./RolesHelpers');

async function syncRoleMessages(client) {
    try {
        const channel = await client.channels.fetch(ROLE_CHANNEL_ID).catch(console.error);
        if (!channel) {
            console.error(`[Roles] Channel not found: ${ROLE_CHANNEL_ID}`);
            return;
        }

        try {
            const dbMappings = await getAllReactionRoleMessages();
            for (const map of dbMappings) {
                const matchedCat = categories.find(c => c.id === map.categoryId);
                if (matchedCat) {
                    roleMessageMap.set(map.messageId, matchedCat);
                }
            }
            if (dbMappings.length > 0) {
                console.log(`[Roles Database] Loaded ${dbMappings.length} reaction role mappings from MongoDB.`);
            }
        } catch (dbErr) {
            console.warn('[Roles Database] Failed to pre-load role mappings from MongoDB:', dbErr.message);
        }

        if (channel.guild) {
            await channel.guild.roles.fetch().catch(() => null);
        }

        console.log(`[Roles Validator] Checking messages in #${channel.name} (${ROLE_CHANNEL_ID})...`);
        const messages = await channel.messages.fetch({ limit: 100 }).catch(console.error);
        if (!messages) {
            console.error('[Roles Validator] Could not fetch messages from channel.');
            return;
        }

        for (const category of categories) {
            const existingMessage = findExistingCategoryMessage(messages, category, client.user.id);

            if (existingMessage) {
                roleMessageMap.set(existingMessage.id, category);

                upsertReactionRoleMessage({
                    categoryId: category.id,
                    channelId: channel.id,
                    messageId: existingMessage.id,
                    title: category.title,
                    description: category.description,
                    mutuallyExclusive: Boolean(category.mutuallyExclusive),
                    roles: category.roles
                }).catch(err => console.warn(`[Roles Database] Could not save role message ${category.id}:`, err.message));

                const currentEmbed = buildCategoryEmbed(category, channel.guild);
                const existingEmbed = existingMessage.embeds?.[0];
                const needsEmbedUpdate = !existingEmbed ||
                    existingEmbed.title !== currentEmbed.data.title ||
                    existingEmbed.description !== currentEmbed.data.description;

                if (needsEmbedUpdate) {
                    console.log(`[Roles Validator] ✓ Updating modified embed for "${category.title}" (ID: ${existingMessage.id})...`);
                    await existingMessage.edit({ embeds: [currentEmbed] }).catch(err => {
                        console.error(`[Roles] Failed to update embed for "${category.title}":`, err.message);
                    });
                } else {
                    console.log(`[Roles Validator] ✓ Existing message up to date for "${category.title}" (ID: ${existingMessage.id}).`);
                }

                for (const role of category.roles) {
                    const hasReaction = existingMessage.reactions?.cache?.some(
                        r => (r.emoji.name === role.emoji || r.emoji.id === role.emoji) && r.me
                    );
                    if (!hasReaction) {
                        await existingMessage.react(role.emoji).catch(console.error);
                        await new Promise(r => setTimeout(r, 250));
                    }
                }
            } else {
                console.log(`[Roles Validator] No existing message found for "${category.title}". Sending initial message...`);
                const embed = buildCategoryEmbed(category, channel.guild);
                const newMsg = await channel.send({ embeds: [embed] }).catch(console.error);
                if (newMsg) {
                    roleMessageMap.set(newMsg.id, category);

                    upsertReactionRoleMessage({
                        categoryId: category.id,
                        channelId: channel.id,
                        messageId: newMsg.id,
                        title: category.title,
                        description: category.description,
                        mutuallyExclusive: Boolean(category.mutuallyExclusive),
                        roles: category.roles
                    }).catch(err => console.warn(`[Roles Database] Could not save new role message ${category.id}:`, err.message));

                    for (const role of category.roles) {
                        await newMsg.react(role.emoji).catch(console.error);
                        await new Promise(r => setTimeout(r, 250));
                    }
                }
                await new Promise(r => setTimeout(r, 400));
            }
        }

        console.log('[Roles Validator] All role categories validated and synchronized.');
    } catch (err) {
        console.error('[Roles] Error synchronizing reaction role messages:', err);
    }
}

module.exports = {
    syncRoleMessages
};
