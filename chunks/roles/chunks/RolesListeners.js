const {
    recordRoleAssignment,
    deleteRoleAssignment,
    ROLE_CHANNEL_ID,
    categories,
    roleMessageMap
} = require('./RolesConstants');
const { findRoleByReaction } = require('./RolesHelpers');

function setupReactionAddListener(client) {
    client.on('messageReactionAdd', async (reaction, user) => {
        if (user.bot) return;
        if (reaction.message.channelId !== ROLE_CHANNEL_ID) return;

        try {
            if (reaction.partial) await reaction.fetch();
            if (reaction.message.partial) await reaction.message.fetch();

            const match = await findRoleByReaction(reaction.message, reaction.emoji.name);
            if (!match) return;

            const { role: roleEntry, category } = match;

            const guild = reaction.message.guild;
            if (!guild) return;

            const member = await guild.members.fetch(user.id).catch(() => null);
            if (!member) return;

            if (category.mutuallyExclusive) {
                const otherRoles = category.roles.filter(r => r.roleId !== roleEntry.roleId);
                for (const other of otherRoles) {
                    if (member.roles.cache.has(other.roleId)) {
                        await member.roles.remove(other.roleId).catch(() => null);
                        console.log(`[Roles] Removed mutually exclusive role "${other.name}" from ${user.tag}`);
                    }
                    deleteRoleAssignment({
                        userId: user.id,
                        guildId: guild.id,
                        roleId: other.roleId
                    }).catch(() => null);

                    const otherReaction = reaction.message.reactions.cache.find(r => r.emoji.name === other.emoji);
                    if (otherReaction) {
                        await otherReaction.users.remove(user.id).catch(() => null);
                    }
                }
            }

            const resolvedRole = guild.roles.cache.get(roleEntry.roleId) ||
                guild.roles.cache.find(r => r.name.toLowerCase() === roleEntry.name.toLowerCase());
            const targetRoleId = resolvedRole ? resolvedRole.id : roleEntry.roleId;

            if (!member.roles.cache.has(targetRoleId)) {
                await member.roles.add(targetRoleId);
                console.log(`[Roles] Added role "${roleEntry.name}" (${targetRoleId}) to ${user.tag}`);
            }

            recordRoleAssignment({
                userId: user.id,
                userTag: user.tag || '',
                guildId: guild.id,
                categoryId: category.id,
                roleId: targetRoleId,
                roleName: roleEntry.name,
                emoji: roleEntry.emoji
            }).catch(err => console.warn(`[Roles Database] Error saving role assignment for ${user.id}:`, err.message));
        } catch (error) {
            console.error('[Roles] Error in messageReactionAdd:', error);
        }
    });
}

function setupReactionRemoveListener(client) {
    client.on('messageReactionRemove', async (reaction, user) => {
        if (user.bot) return;
        if (reaction.message.channelId !== ROLE_CHANNEL_ID) return;

        try {
            if (reaction.partial) await reaction.fetch();
            if (reaction.message.partial) await reaction.message.fetch();

            const match = await findRoleByReaction(reaction.message, reaction.emoji.name);
            if (!match) return;

            const { role: roleEntry } = match;

            const guild = reaction.message.guild;
            if (!guild) return;

            const member = await guild.members.fetch(user.id).catch(() => null);
            if (!member) return;

            const resolvedRole = guild.roles.cache.get(roleEntry.roleId) ||
                guild.roles.cache.find(r => r.name.toLowerCase() === roleEntry.name.toLowerCase());
            const targetRoleId = resolvedRole ? resolvedRole.id : roleEntry.roleId;

            if (member.roles.cache.has(targetRoleId)) {
                await member.roles.remove(targetRoleId);
                console.log(`[Roles] Removed role "${roleEntry.name}" (${targetRoleId}) from ${user.tag}`);
            }

            deleteRoleAssignment({
                userId: user.id,
                guildId: guild.id,
                roleId: targetRoleId
            }).catch(err => console.warn(`[Roles Database] Error deleting role assignment for ${user.id}:`, err.message));
        } catch (error) {
            console.error('[Roles] Error in messageReactionRemove:', error);
        }
    });
}

function setupMemberUpdateListener(client) {
    client.on('guildMemberUpdate', async (oldMember, newMember) => {
        try {
            const removedRoles = oldMember.roles.cache.filter(role => !newMember.roles.cache.has(role.id));
            if (removedRoles.size === 0) return;

            for (const [roleId, role] of removedRoles) {
                for (const category of categories) {
                    const matchedRole = category.roles.find(
                        r => r.roleId === roleId || r.name.toLowerCase() === role.name.toLowerCase()
                    );
                    if (matchedRole) {
                        await deleteRoleAssignment({
                            userId: newMember.id,
                            guildId: newMember.guild.id,
                            roleId: roleId
                        }).catch(err => console.warn(`[Roles Database] Error deleting role for ${newMember.id} on member update:`, err.message));

                        try {
                            const channel = newMember.guild.channels.cache.get(ROLE_CHANNEL_ID);
                            if (channel) {
                                const messageEntry = [...roleMessageMap.entries()].find(([_, cat]) => cat.id === category.id);
                                if (messageEntry) {
                                    const msg = await channel.messages.fetch(messageEntry[0]).catch(() => null);
                                    if (msg) {
                                        const reaction = msg.reactions.cache.find(r => r.emoji.name === matchedRole.emoji);
                                        if (reaction) {
                                            await reaction.users.remove(newMember.id).catch(() => null);
                                        }
                                    }
                                }
                            }
                        } catch (_) {}
                    }
                }
            }
        } catch (error) {
            console.error('[Roles] Error in guildMemberUpdate role sync:', error);
        }
    });
}

function setupMessageDeleteListener(client) {
    client.on('messageCreate', async message => {
        if (message.channelId === ROLE_CHANNEL_ID && message.author.id !== client.user.id) {
            try {
                await message.delete();
            } catch (err) {
            }
        }
    });
}

module.exports = {
    setupReactionAddListener,
    setupReactionRemoveListener,
    setupMemberUpdateListener,
    setupMessageDeleteListener
};
