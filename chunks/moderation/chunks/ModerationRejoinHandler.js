const { checkUserRestricted } = require('./ModerationConstants');
const { sendModerationAuditLog } = require('./ModerationAudit');

function setupRejoinHandler(client) {
    client.on('guildMemberAdd', async (member) => {
        const restriction = await checkUserRestricted(member.guild.id, member.id);
        if (restriction) {
            console.log(`[Moderation] Restricted user ${member.user.tag} (${member.id}) attempted to join. Rejecting...`);

            await member.user.send({
                content: `⚠️ Your attempt to rejoin **${member.guild.name}** was rejected.\n\n` +
                    `• **Status:** Permanently restricted from rejoining\n` +
                    `• **Reason:** ${restriction.reason || 'Restricted by administrator'}\n` +
                    `*Please contact server administrators if you believe this is an error.*`
            }).catch(() => { });

            await member.kick('Restricted user attempted rejoin').catch(err => {
                console.error('[Moderation] Error auto-kicking restricted member:', err);
            });

            await sendModerationAuditLog({
                client,
                guild: member.guild,
                action: 'rejoin_blocked',
                targetUser: member.user,
                moderator: { id: client.user.id, tag: 'Automated Restriction Guard' },
                scope: 'server',
                reason: restriction.reason,
                extraInfo: `User tried to join while flagged with active rejoin restriction (Case #${restriction.caseId || 'N/A'}). Auto-kicked.`
            });
        }
    });
}

module.exports = {
    setupRejoinHandler
};
