const { EmbedBuilder, EMBED_COLOR, categories, roleMessageMap, getReactionRoleMessageByMessageId } = require('./RolesConstants');

function buildCategoryEmbed(category, guild = null) {
    const roleLines = category.roles.map(role => {
        let roleDisplay = `<@&${role.roleId}>`;
        if (guild && guild.roles) {
            const foundRole = guild.roles.cache.get(role.roleId) ||
                guild.roles.cache.find(r => r.name.toLowerCase() === role.name.toLowerCase());
            if (foundRole) {
                role.roleId = foundRole.id;
                roleDisplay = `<@&${foundRole.id}>`;
            } else {
                roleDisplay = `@${role.name}`;
            }
        }
        return `${role.emoji}  •  ${roleDisplay}`;
    }).join('\n');

    return new EmbedBuilder()
        .setTitle(category.title)
        .setDescription(
            `${category.description}\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `${roleLines}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `*React with the corresponding emoji to obtain the role.*\n` +
            `*Remove your reaction to remove the role.*`
        )
        .setColor(EMBED_COLOR)
        .setFooter({ text: `Role Category: ${category.id} • Click reactions below` });
}

function findExistingCategoryMessage(messages, category, botId = null) {
    return messages.find(m => {
        if (botId && m.author.id !== botId) return false;

        if (m.embeds && m.embeds.length > 0) {
            for (const embed of m.embeds) {
                const footerText = (embed.footer?.text || '').toLowerCase();
                const titleText = (embed.title || '').toLowerCase();
                const descText = embed.description || '';

                if (footerText.includes(`role category: ${category.id}`) || footerText.includes(category.id)) {
                    return true;
                }

                if (category.roles.some(role => descText.includes(role.roleId))) {
                    return true;
                }

                if (titleText && (titleText === category.title.toLowerCase() || titleText.includes(category.keySearch))) {
                    return true;
                }
            }
        }

        if (m.content && category.roles.some(role => m.content.includes(role.roleId))) {
            return true;
        }

        return false;
    });
}

async function findRoleByReaction(message, emojiName) {
    let category = roleMessageMap.get(message.id);

    if (!category) {
        try {
            const dbRecord = await getReactionRoleMessageByMessageId(message.id);
            if (dbRecord) {
                category = categories.find(c => c.id === dbRecord.categoryId);
                if (category) {
                    roleMessageMap.set(message.id, category);
                }
            }
        } catch {
        }
    }

    if (!category && message.embeds?.length > 0) {
        const footerText = message.embeds[0].footer?.text || '';
        const titleText = message.embeds[0].title || '';
        const descText = message.embeds[0].description || '';

        category = categories.find(c =>
            footerText.includes(`Role Category: ${c.id}`) ||
            c.roles.some(r => descText.includes(r.roleId)) ||
            titleText.toLowerCase() === c.title.toLowerCase()
        );

        if (category) {
            roleMessageMap.set(message.id, category);
        }
    }

    if (!category) return null;

    const role = category.roles.find(r => r.emoji === emojiName);
    if (!role) return null;

    return { role, category };
}

module.exports = {
    buildCategoryEmbed,
    findExistingCategoryMessage,
    findRoleByReaction
};
