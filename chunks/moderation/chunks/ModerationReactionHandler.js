const { isUserBanned } = require('./ModerationConstants');

function setupReactionHandler(client) {
    client.on('messageReactionAdd', async (reaction, user) => {
        if (!reaction.message.guild || user.bot) return;
        const { guild, channel } = reaction.message;
        const activeBan = isUserBanned(guild.id, user.id, channel.id);
        if (activeBan) {
            await reaction.users.remove(user.id).catch(() => { });
        }
    });
}

module.exports = {
    setupReactionHandler
};
