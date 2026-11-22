const { ChannelType } = require('./Constants');

async function fetchAllGuildChannels(guild) {
    const allChannelsMap = await guild.channels.fetch().catch(() => guild.channels.cache);
    const channels = [];

    for (const [, ch] of allChannelsMap) {
        if (!ch) continue;
        if (ch.type === ChannelType.GuildCategory || ch.type === ChannelType.GuildDirectory) {
            continue;
        }
        channels.push(ch);
    }

    channels.sort((a, b) => {
        const parentA = a.parent ? (a.parent.rawPosition ?? a.parent.position ?? 0) : -1;
        const parentB = b.parent ? (b.parent.rawPosition ?? b.parent.position ?? 0) : -1;
        if (parentA !== parentB) return parentA - parentB;
        return (a.rawPosition ?? a.position ?? 0) - (b.rawPosition ?? b.position ?? 0);
    });

    return channels;
}

module.exports = {
    fetchAllGuildChannels
};
