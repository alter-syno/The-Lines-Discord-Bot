const { EmbedBuilder } = require('discord.js');
const {
    upsertReactionRoleMessage,
    getReactionRoleMessageByMessageId,
    getAllReactionRoleMessages,
    recordRoleAssignment,
    recordRoleRemoval,
    deleteRoleAssignment
} = require('../../database/controllers/ReactionRoleController');
const { REACTION_ROLES } = require('../../data/roles');

const ROLE_CHANNEL_ID = process.env.ROLE_CHANNEL_ID || '1571734749288865913';

const EMBED_COLOR = 0x2b2d31;

const categories = [
    {
        id: 'pings',
        keySearch: 'ping',
        title: '🔔 Ping or No Ping?',
        description: 'Configure your notification preferences on the server.',
        mutuallyExclusive: true,
        roles: [
            { name: 'Ping', roleId: REACTION_ROLES.PING, emoji: '🔵', color: 'Blue' },
            { name: 'Muted', roleId: REACTION_ROLES.MUTED, emoji: '🔘', color: 'Gray' }
        ]
    },
    {
        id: 'gender',
        keySearch: 'gender',
        title: '👤 Gender',
        description: 'Select your gender identity to display on your profile.',
        mutuallyExclusive: true,
        roles: [
            { name: 'Male', roleId: REACTION_ROLES.MALE, emoji: '🟦', color: 'Blue' },
            { name: 'Female', roleId: REACTION_ROLES.FEMALE, emoji: '🩷', color: 'Pink' }
        ]
    },
    {
        id: 'age',
        keySearch: 'age',
        title: '🎂 Age',
        description: 'Select your age bracket to tailor your community experience.',
        mutuallyExclusive: true,
        roles: [
            { name: '18 - 40', roleId: REACTION_ROLES.AGE_18_40, emoji: '🟦', color: 'Blue' },
            { name: '13 - 17', roleId: REACTION_ROLES.AGE_13_17, emoji: '🔹', color: 'Blue' }
        ]
    },
    {
        id: 'are_you',
        keySearch: 'are you',
        title: '💼 Are you?',
        description: 'Select the roles that best represent your craft, skills, and focus.',
        roles: [
            { name: 'Producer', roleId: REACTION_ROLES.PRODUCER, emoji: '🟩', color: 'Green' },
            { name: 'Curator', roleId: REACTION_ROLES.CURATOR, emoji: '🟦', color: 'Blue' },
            { name: 'Graphic Designer', roleId: REACTION_ROLES.GRAPHIC_DESIGNER, emoji: '🟢', color: 'Light Green' },
            { name: 'Gamer', roleId: REACTION_ROLES.GAMER, emoji: '🟪', color: 'Purple' },
            { name: 'Artist', roleId: REACTION_ROLES.ARTIST, emoji: '🔵', color: 'Blue' },
            { name: 'Developer', roleId: REACTION_ROLES.DEVELOPER, emoji: '🟣', color: 'Light Purple' }
        ]
    },
    {
        id: 'software',
        keySearch: 'software',
        title: '🛠️ Software / App',
        description: 'Select the digital workstations, editors, and tools you use.',
        roles: [
            { name: 'After Effects', roleId: REACTION_ROLES.AFTER_EFFECTS, emoji: '🟪', color: 'Purple' },
            { name: 'Avee Player', roleId: REACTION_ROLES.AVEE_PLAYER, emoji: '🟦', color: 'Blue' },
            { name: 'Vizzy', roleId: REACTION_ROLES.VIZZY, emoji: '◽', color: 'Gray' },
            { name: 'FL Studio', roleId: REACTION_ROLES.FL_STUDIO, emoji: '🟧', color: 'Orange' },
            { name: 'Photoshop', roleId: REACTION_ROLES.PHOTOSHOP, emoji: '🔵', color: 'Blue' },
            { name: 'Illustrator', roleId: REACTION_ROLES.ILLUSTRATOR, emoji: '🟫', color: 'Brown' }
        ]
    },
    {
        id: 'streaming',
        keySearch: 'streaming',
        title: '🎧 Streaming platform',
        description: 'Select the platforms where you release, stream, or listen to music.',
        roles: [
            { name: 'YouTube', roleId: REACTION_ROLES.YOUTUBE, emoji: '🟥', color: 'Red' },
            { name: 'SoundCloud', roleId: REACTION_ROLES.SOUNDCLOUD, emoji: '🟧', color: 'Orange' },
            { name: 'Spotify', roleId: REACTION_ROLES.SPOTIFY, emoji: '🟩', color: 'Green' }
        ]
    },
    {
        id: 'socials',
        keySearch: 'social',
        title: '🌐 Socials',
        description: 'Connect with other members across various social networks.',
        roles: [
            { name: 'Instagram', roleId: REACTION_ROLES.INSTAGRAM, emoji: '🩷', color: 'Pink' },
            { name: 'Facebook', roleId: REACTION_ROLES.FACEBOOK, emoji: '🟦', color: 'Blue' },
            { name: 'X', roleId: REACTION_ROLES.X_TWITTER, emoji: '⬛', color: 'Gray' },
            { name: 'Snapchat', roleId: REACTION_ROLES.SNAPCHAT, emoji: '🟨', color: 'Yellow' },
            { name: 'TikTok', roleId: REACTION_ROLES.TIKTOK, emoji: '🔘', color: 'Gray' },
            { name: 'GitHub', roleId: REACTION_ROLES.GITHUB, emoji: '⚪', color: 'Gray' }
        ]
    },
    {
        id: 'games',
        keySearch: 'game',
        title: '🎮 Games',
        description: 'Select the games you play to find teammates and fellow players.',
        roles: [
            { name: 'Roblox', roleId: REACTION_ROLES.ROBLOX, emoji: '◽', color: 'Gray' },
            { name: 'Minecraft', roleId: REACTION_ROLES.MINECRAFT, emoji: '🟩', color: 'Green' },
            { name: 'Call of Duty', roleId: REACTION_ROLES.CALL_OF_DUTY, emoji: '⬛', color: 'Gray' },
            { name: 'Call of Duty: Mobile', roleId: REACTION_ROLES.CALL_OF_DUTY_MOBILE, emoji: '🟨', color: 'Yellow' },
            { name: 'PUBG', roleId: REACTION_ROLES.PUBG, emoji: '🟦', color: 'Blue' }
        ]
    }
];

const roleMessageMap = new Map();

module.exports = {
    EmbedBuilder,
    upsertReactionRoleMessage,
    getReactionRoleMessageByMessageId,
    getAllReactionRoleMessages,
    recordRoleAssignment,
    recordRoleRemoval,
    deleteRoleAssignment,
    ROLE_CHANNEL_ID,
    EMBED_COLOR,
    categories,
    roleMessageMap
};
