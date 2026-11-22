const { updateServerMemberCount } = require('./MemberCountConstants');

async function handleGuildMemberAdd(member) {
    try {
        await updateServerMemberCount({
            guildId: member.guild.id,
            guildName: member.guild.name,
            guildIconUrl: member.guild.iconURL?.({ dynamic: true, size: 128 }) || null,
            memberCount: member.guild.memberCount,
            event: 'join',
            userId: member.id,
            username: member.user?.username || member.displayName || 'Unknown'
        });
    } catch (error) {
        console.error('[MemberCount] Error updating count on guildMemberAdd:', error);
    }
}

async function handleGuildMemberRemove(member) {
    try {
        await updateServerMemberCount({
            guildId: member.guild.id,
            guildName: member.guild.name,
            guildIconUrl: member.guild.iconURL?.({ dynamic: true, size: 128 }) || null,
            memberCount: member.guild.memberCount,
            event: 'leave',
            userId: member.id,
            username: member.user?.username || member.displayName || 'Unknown'
        });
    } catch (error) {
        console.error('[MemberCount] Error updating count on guildMemberRemove:', error);
    }
}

async function handleGuildBanAdd(ban) {
    try {
        await updateServerMemberCount({
            guildId: ban.guild.id,
            guildName: ban.guild.name,
            guildIconUrl: ban.guild.iconURL?.({ dynamic: true, size: 128 }) || null,
            memberCount: ban.guild.memberCount,
            event: 'ban',
            userId: ban.user.id,
            username: ban.user.username || 'Unknown'
        });
    } catch (error) {
        console.error('[MemberCount] Error updating count on guildBanAdd:', error);
    }
}

module.exports = {
    handleGuildMemberAdd,
    handleGuildMemberRemove,
    handleGuildBanAdd
};
