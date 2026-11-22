const { DMConvinceRecord, convincedUserIds } = require('./DMSubmissionsConstants');
const { loadConvincedUsersCache, checkUserInServer, getServerInviteLink } = require('./DMSubmissionsHelpers');
const { createConvinceInvitePayload } = require('./DMSubmissionsUI');

async function convinceUserToJoinServer(client, user, channel = null) {
    if (!user || user.bot) return false;

    await loadConvincedUsersCache();

    if (convincedUserIds.has(user.id)) {
        return false;
    }

    try {
        const existingRecord = await DMConvinceRecord.findOne({ userId: user.id }).lean().catch(() => null);
        if (existingRecord) {
            convincedUserIds.add(user.id);
            return false;
        }

        const { inServer, guild } = await checkUserInServer(client, user.id);
        if (inServer) {
            return false;
        }

        const primaryGuild = guild || client.guilds.cache.first() || null;
        const inviteLink = await getServerInviteLink(primaryGuild);
        const { embed, row } = createConvinceInvitePayload(user, primaryGuild, inviteLink);

        const target = channel || user;
        await target.send({ embeds: [embed], components: [row] });

        convincedUserIds.add(user.id);
        await DMConvinceRecord.create({
            userId: user.id,
            userTag: user.tag || user.username || ''
        }).catch(dbErr => {
            console.warn('[DM Convince] Failed to persist convince record in MongoDB:', dbErr.message);
        });

        console.log(`[DM Convince] Sent one-time convincing server invitation to external user ${user.tag || user.username} (${user.id}).`);
        return true;
    } catch (err) {
        console.warn(`[DM Convince] Could not send convince invite to ${user?.id}:`, err.message);
        return false;
    }
}

module.exports = {
    convinceUserToJoinServer
};
