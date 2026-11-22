const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType
} = require('discord.js');
const {
    deferPublic,
    safeReply,
    safeUpdate
} = require('../../utils/DiscordAck');
const { GENERAL_CHAT_CHANNEL_ID } = require('../../data/channels');

const GENERAL_CHAT_ID = GENERAL_CHAT_CHANNEL_ID;

const BACKUP_JOKES = [
    "Why do audio engineers make terrible comedians? Their timing is always off by a few milliseconds.",
    "My producer told me to stop playing 'Wonderwall'. I said maybe...",
    "What's a pirate's favorite musical chord? You'd think it's RRR, but it's the high Cs.",
    "Why was the musician arrested? He got caught in treble.",
    "What kind of music do balloons hate? Pop music.",
    "Why did the 808 kick drum break up with the snare? Too much high-end drama.",
    "How do you fix a brass instrument? With a tuba toothpaste.",
    "Why did Mozart kill his chickens? Because when he asked them what their favorite composer was, they all said: 'Bach, Bach, Bach!'"
];

const BACKUP_FACTS = [
    "Humans can hear frequencies between roughly 20 Hz and 20,000 Hz, but cats can hear up to 64,000 Hz.",
    "The world's quietest room, at Microsoft's headquarters, has a background noise of -20.6 decibels — so quiet you can hear your own blood pumping.",
    "The Finnish word 'revontulet' (aurora borealis) translates to 'fox fires', inspired by an old myth of a celestial fox running across the snow.",
    "Listening to music triggers dopamine release in your brain similar to eating your favorite food or falling in love.",
    "The longest recorded pop song to ever hit the US Billboard Hot 100 is Taylor Swift's 'All Too Well (10 Minute Version)' at 10 minutes and 13 seconds.",
    "A single cloud can weigh more than 1 million pounds (approx. 500,000 kg).",
    "Octopuses have three hearts, nine brains, and blue copper-based blood."
];

const WOULD_YOU_RATHER = [
    {
        a: "Have every track you produce become an instant platinum hit, but you can never claim credit",
        b: "Get full credit and fame for tracks, but they only ever get moderate underground recognition"
    },
    {
        a: "Only be able to listen to music at 1.5x speed forever",
        b: "Only be able to listen to music with the bass completely muted forever"
    },
    {
        a: "Have perfect pitch and identify any frequency instantly",
        b: "Be able to play every musical instrument in the world with zero practice"
    },
    {
        a: "Have unlimited studio gear budget, but only 1 hour a week to create",
        b: "Only have a budget laptop and free stock plugins, but unlimited free time"
    },
    {
        a: "Live in a world where headphones don't exist (speakers only)",
        b: "Live in a world where live concerts and speakers don't exist (headphones only)"
    }
];

const EIGHT_BALL_ANSWERS = [
    "🔥 Without a doubt.",
    "✨ Absolutely yes. The stars are aligned.",
    "🎧 It is decidedly so.",
    "💎 Most likely.",
    "👀 You may rely on it.",
    "🤔 Ask again later — vibes are currently buffering.",
    "⏳ Better not tell you now.",
    "📡 Cannot predict now, try again in a bit.",
    "⚠️ Don't count on it.",
    "❌ My sources say no.",
    "💀 Outlook not so good.",
    "🥶 Very doubtful."
];

const CREATOR_QUOTES = [
    { quote: "Music produces a kind of pleasure which human nature cannot do without.", author: "Confucius" },
    { quote: "Without music, life would be a mistake.", author: "Friedrich Nietzsche" },
    { quote: "One good thing about music, when it hits you, you feel no pain.", author: "Bob Marley" },
    { quote: "The only thing better than singing is more singing.", author: "Ella Fitzgerald" },
    { quote: "Creativity is intelligence having fun.", author: "Albert Einstein" },
    { quote: "Don't write what you think people want to hear. Write what you need to say.", author: "The Lines" }
];

const activeTrivia = new Map();
const activeWyr = new Map();

module.exports = {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType,
    deferPublic,
    safeReply,
    safeUpdate,
    GENERAL_CHAT_ID,
    BACKUP_JOKES,
    BACKUP_FACTS,
    WOULD_YOU_RATHER,
    EIGHT_BALL_ANSWERS,
    CREATOR_QUOTES,
    activeTrivia,
    activeWyr
};
