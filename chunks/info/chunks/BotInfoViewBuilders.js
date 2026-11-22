const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EMBED_COLOR, discordJsVersion } = require('./BotInfoConstants');
const { formatUptime } = require('./BotInfoHelpers');

function buildNavigationRow(active = 'overview') {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_botinfo_overview')
            .setLabel('ℹ️ Overview')
            .setStyle(active === 'overview' ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(active === 'overview'),
        new ButtonBuilder()
            .setCustomId('btn_botinfo_tech')
            .setLabel('🛠️ Tech Stack')
            .setStyle(active === 'tech' ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(active === 'tech'),
        new ButtonBuilder()
            .setCustomId('btn_botinfo_features')
            .setLabel('🚀 Features')
            .setStyle(active === 'features' ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(active === 'features'),
        new ButtonBuilder()
            .setCustomId('btn_botinfo_stats')
            .setLabel('📊 Live Stats')
            .setStyle(active === 'stats' ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(active === 'stats')
    );
}

function buildBotInfoOverviewView(client) {
    const avatar = client.user?.displayAvatarURL({ dynamic: true }) || null;
    const botTag = client.user?.tag || 'The Lines Bot';

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle(`🤖 Hello! I am ${botTag}`)
        .setDescription(
            `I am the **official multi-purpose automation and music bot** for **The Lines** community!\n\n` +
            `I handle everything from automated song submissions across our YouTube network to 24/7 radio streaming, ` +
            `personalized channel routing, automated transactional emails, and active community moderation.`
        )
        .addFields(
            {
                name: '👨‍💻 Developer & Creator',
                value: `• Built & Developed with passion by **Jhon**\n• Development Environment: **Visual Studio Code (VS Code)**`,
                inline: false
            },
            {
                name: '🛠️ Core Tech Stack',
                value:
                    `• **Language**: JavaScript (ES6+ / Asynchronous)\n` +
                    `• **Runtime**: Node.js\n` +
                    `• **Database**: MongoDB (Mongoose ODM)\n` +
                    `• **Email Service**: Brevo (Sendinblue API v3)\n` +
                    `• **Framework**: Discord.js v${discordJsVersion}`,
                inline: false
            },
            {
                name: '⚡ Highlights & Capabilities',
                value:
                    `• 🎵 **7-Step Music Submission & Review Pipeline** (with DM support)\n` +
                    `• 📧 **Automated Status Email Notifications via Brevo**\n` +
                    `• 📻 **24/7 Voice Radio Player** with live stream looping\n` +
                    `• 📂 **Custom Channel & Category Visibility Engine**\n` +
                    `• 🛡️ **Verification, Role Management & Community Governance**`,
                inline: false
            },
            {
                name: '📊 Quick System Diagnostics',
                value:
                    `• **Latency**: \`${client.ws.ping >= 0 ? client.ws.ping : 0}ms\`\n` +
                    `• **Uptime**: \`${formatUptime(process.uptime())}\`\n` +
                    `• **Node Version**: \`${process.version}\``,
                inline: false
            }
        )
        .setFooter({ text: 'Created by Jhon • Built in Visual Studio Code • Click buttons below for details' })
        .setTimestamp();

    if (avatar) embed.setThumbnail(avatar);

    return {
        embeds: [embed],
        components: [buildNavigationRow('overview')]
    };
}

function buildBotInfoTechView(client) {
    const avatar = client.user?.displayAvatarURL({ dynamic: true }) || null;

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle('🛠️ Architecture & Tech Stack Details')
        .setDescription(
            `Here is an in-depth look at the technology stack architected by **Jhon** to power this bot:`
        )
        .addFields(
            {
                name: '💻 Visual Studio Code (IDE)',
                value:
                    `• Crafted and maintained inside **Visual Studio Code**.\n` +
                    `• Leverages modular code chunk architecture (\`/chunks\`), unified configuration, and environment isolation.`,
                inline: false
            },
            {
                name: '📜 JavaScript (ES6+)',
                value:
                    `• Written in modern, asynchronous **JavaScript**.\n` +
                    `• Uses clean async/await patterns, Map caching, Promise concurrency, and event-driven modular design.`,
                inline: false
            },
            {
                name: '⚡ Node.js Runtime',
                value:
                    `• Powered by the high-performance **Node.js** engine (\`${process.version}\`).\n` +
                    `• Drives real-time Discord Gateway WebSockets, an internal **Express** health-check web server, and asynchronous background tasks.`,
                inline: false
            },
            {
                name: '🍃 MongoDB & Mongoose',
                value:
                    `• Backed by **MongoDB** cloud database with structured schemas.\n` +
                    `• Reliably persists song submissions, reviewer decisions, ticket state, and per-user category/channel visibility routing preferences.`,
                inline: false
            },
            {
                name: '✉️ Brevo (Sendinblue API v3)',
                value:
                    `• Integrated with **Brevo's transactional email service**.\n` +
                    `• Automatically dispatches branded HTML email notifications to artists with approval status, feedback, and YouTube release destination.`,
                inline: false
            },
            {
                name: '🎧 Discord.js & Audio Streaming Engine',
                value:
                    `• Built with **Discord.js v${discordJsVersion}** utilizing Discord API v10.\n` +
                    `• Uses **@discordjs/voice** and **ffmpeg-static** for resilient 24/7 internet audio stream decoding and voice playback.`,
                inline: false
            }
        )
        .setFooter({ text: 'Developed by Jhon • Tech Stack & Architecture' })
        .setTimestamp();

    if (avatar) embed.setThumbnail(avatar);

    return {
        embeds: [embed],
        components: [buildNavigationRow('tech')]
    };
}

function buildBotInfoFeaturesView(client) {
    const avatar = client.user?.displayAvatarURL({ dynamic: true }) || null;

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle('🚀 Key Features & Capabilities')
        .setDescription(
            `Designed specifically for **The Lines** music network to streamline curation, engagement, and administration:`
        )
        .addFields(
            {
                name: '🎵 Song Submissions & Moderation Portal',
                value:
                    `• Interactive 7-step modal submission workflow.\n` +
                    `• Direct Message (DM) submission mode with auto-tagging.\n` +
                    `• Dedicated curator review panel with 1-click Approve / Disapprove.\n` +
                    `• Instant artist updates delivered simultaneously via Discord DM and Brevo Email.`,
                inline: false
            },
            {
                name: '📻 24/7 Voice Radio Player',
                value:
                    `• Broadcasts live music streams into server voice channels.\n` +
                    `• Interactive control panel with Play, Stop, and Looping modes.`,
                inline: false
            },
            {
                name: '📂 Dynamic Channel & Category Visibility Router',
                value:
                    `• Allows server members to customize their sidebar view.\n` +
                    `• Hide or show individual channels and entire categories with persistent MongoDB storage.`,
                inline: false
            },
            {
                name: '🛡️ Server Onboarding & Moderation',
                value:
                    `• Automated welcome and goodbye announcements with custom banners.\n` +
                    `• Rules agreement verification checkpoint.\n` +
                    `• Self-assignable reaction roles and invite tracking.`,
                inline: false
            },
            {
                name: '🎮 Community Entertainment & Utilities',
                value:
                    `• Dank-style meme generator fetching fresh community humor.\n` +
                    `• Interactive trivia challenges, Dad jokes, Would You Rather, and 8-ball fortunes.`,
                inline: false
            }
        )
        .setFooter({ text: 'Developed by Jhon • Features Overview' })
        .setTimestamp();

    if (avatar) embed.setThumbnail(avatar);

    return {
        embeds: [embed],
        components: [buildNavigationRow('features')]
    };
}

function buildBotInfoStatsView(client) {
    const avatar = client.user?.displayAvatarURL({ dynamic: true }) || null;
    const memory = process.memoryUsage();
    const heapUsedMB = (memory.heapUsed / 1024 / 1024).toFixed(2);
    const heapTotalMB = (memory.heapTotal / 1024 / 1024).toFixed(2);
    const rssMB = (memory.rss / 1024 / 1024).toFixed(2);

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle('📊 Live Diagnostics & System Metrics')
        .setDescription(
            `Current real-time operational metrics for **${client.user?.tag || 'The Lines Bot'}**:`
        )
        .addFields(
            {
                name: '⚡ Performance & Gateway',
                value:
                    `• **WebSocket Latency**: \`${client.ws.ping >= 0 ? client.ws.ping : 0}ms\`\n` +
                    `• **Uptime**: \`${formatUptime(process.uptime())}\`\n` +
                    `• **Process ID (PID)**: \`${process.pid}\``,
                inline: true
            },
            {
                name: '💻 Environment & Runtime',
                value:
                    `• **Node.js**: \`${process.version}\`\n` +
                    `• **Discord.js**: \`v${discordJsVersion}\`\n` +
                    `• **Platform**: \`${process.platform} (${process.arch})\``,
                inline: true
            },
            {
                name: '💾 Memory Allocation',
                value:
                    `• **Heap Used**: \`${heapUsedMB} MB\`\n` +
                    `• **Heap Total**: \`${heapTotalMB} MB\`\n` +
                    `• **Resident Set (RSS)**: \`${rssMB} MB\``,
                inline: false
            },
            {
                name: '🌐 Network & Guild Reach',
                value:
                    `• **Guilds Cached**: \`${client.guilds.cache.size}\`\n` +
                    `• **Channels Cached**: \`${client.channels.cache.size}\`\n` +
                    `• **Users Cached**: \`${client.users.cache.size}\``,
                inline: false
            }
        )
        .setFooter({ text: 'Developed by Jhon • Live System Metrics' })
        .setTimestamp();

    if (avatar) embed.setThumbnail(avatar);

    return {
        embeds: [embed],
        components: [buildNavigationRow('stats')]
    };
}

module.exports = {
    buildNavigationRow,
    buildBotInfoOverviewView,
    buildBotInfoTechView,
    buildBotInfoFeaturesView,
    buildBotInfoStatsView
};
