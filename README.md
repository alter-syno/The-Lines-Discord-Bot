# The Lines Discord Bot

A comprehensive Discord bot for "The Lines" - a creative community built around music, production, and collaboration. This bot provides song submissions, member verification, moderation tools, radio streaming, YouTube notifications, and much more.

## 🎵 Server Overview

**The Lines** is a creative community for artists, producers, songwriters, and music enthusiasts. The server features:

- **Music First**: Submit your tracks, get reviewed by the team, and earn a spot on curated channels
- **Live Radio**: Community radio with continuous mixes of handpicked tracks
- **Collaboration**: Find producers, vocalists, and creatives to work with
- **Roles & Identity**: Pick roles to showcase your skills and interests

## 🚀 Features

### Core Features

- **Song Submission System**: Interactive multi-step form for submitting music tracks
- **Member Verification**: Required verification system to unlock server access
- **Welcome/Goodbye Messages**: Automated member join/leave notifications
- **Reaction Roles**: Self-assignable roles through emoji reactions
- **Rules Channel**: Automated rule display with acknowledgment system
- **Announcement System**: Staff announcements with target role pings

### Moderation & Administration

- **Admin Commands**: Comprehensive admin dashboard and controls
- **Moderation Tools**: Ban tracking, moderation logging, and audit trails
- **Channel Configuration**: Dynamic channel management via web dashboard
- **Protected Channels**: Category and channel protection systems
- **Member Count Tracking**: Real-time member count displays

### Media & Entertainment

- **Radio System**: Voice channel radio streaming
- **YouTube Notifications**: Automatic notifications for new uploads from tracked channels
- **Meme Generation**: Random meme fetching from Reddit
- **Bot Info**: Display bot statistics and information

### Communication & Engagement

- **DM Welcome**: Personalized welcome messages via DM
- **General Chat**: Interactive chat with dad jokes, facts, and trivia
- **Clear Messages**: Bulk message clearing with password protection
- **Bio System**: User biography/profile system

### Infrastructure

- **Web Dashboard**: Express.js web interface for bot management
- **MongoDB Database**: Persistent data storage for submissions, members, and configurations
- **Keep-Alive System**: Automatic health checks for deployment platforms
- **Email Integration**: Brevo API for email notifications
- **Invite Tracking**: Server invite link monitoring

## 📋 Server Rules

The server enforces the following rules:

1. **Respect Everyone**: No harassment, hate speech, or discrimination
2. **No Spam or Self-Promotion**: Use designated channels for sharing
3. **Keep It Clean**: No NSFW content or graphic imagery
4. **Stay On Topic**: Use channels for their intended purpose
5. **No Impersonation**: Be genuine and use your own identity
6. **Respect Intellectual Property**: No pirated content, credit creators
7. **Listen to Staff**: Moderators have the final say
8. **No Drama or Toxicity**: Handle conflicts privately
9. **English Only in Main Channels**: Keep conversations accessible
10. **Have Fun & Create**: Contribute positively to the community

## 🛠️ Setup

### Prerequisites

- Node.js (v16 or higher)
- MongoDB database
- Discord Bot Token
- Discord Application ID

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd discord-bot
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in the required values:
   ```bash
   cp .env.example .env
   ```

### Environment Variables

#### Required Variables

- `TOKEN`: Your Discord bot token
- `CLIENT_ID`: Your Discord application ID
- `MONGODB_URI`: MongoDB connection string
- `MONGODB_USERNAME`: MongoDB username
- `MONGODB_PASSWORD`: MongoDB password

#### Channel IDs

- `ADMIN_CHANNEL_ID`: Admin-only channel
- `WELCOME_CHANNEL_ID`: Welcome messages channel
- `VERIFY_CHANNEL_ID`: Verification channel
- `GENERAL_CHAT_CHANNEL_ID`: General chat channel
- `ANNOUNCEMENT_CHANNEL_ID`: Announcements channel
- `RADIO_CHANNEL_ID`: Radio voice channel
- `TICKET_CHANNEL_ID`: Song submission ticket channel
- `REVIEW_CHANNEL_ID`: Song review channel
- And more (see `.env.example` for full list)

#### Role IDs

- `ADMIN_ROLE_ID`: Administrator role
- `MODERATOR_ROLE_1_ID`: Moderator role
- `VERIFIED_ROLE_ID`: Verified member role
- `PING_ROLE_ID`: Pingable role

#### Reaction Roles

Configure self-assignable roles for:
- Identity (Male, Female, Age groups)
- Skills (Producer, Curator, Graphic Designer, Developer, Artist)
- Software (FL Studio, Photoshop, Illustrator, After Effects, Avee Player, Vizzy)
- Social Media (YouTube, SoundCloud, Spotify, Instagram, Twitter, etc.)
- Gaming (Roblox, Minecraft, Call of Duty, PUBG)

#### YouTube Channels

Configure tracking for multiple YouTube channels with:
- Channel handle
- Channel ID
- Channel URL
- Avatar URL

#### API Configuration

- `BREVO_API_KEY`: Brevo email API key
- `YOUTUBE_OEMBED_BASE`: YouTube oEmbed API endpoint
- `MEME_API_BASE`: Meme generation API endpoints
- `RADIO_API_DEFAULT_URL`: Radio streaming URL

### Running the Bot

**Development**:
```bash
npm start
```

**Production**:
The bot is designed to run on platforms like Render with automatic keep-alive functionality.

## 🎯 How It Works

### Song Submission Flow

1. Bot posts an embed in the ticket channel with a "Get a Ticket" button
2. Users click to start a 5-step submission form:
   - Step 1: Song name and main artist
   - Step 2: Featuring artists (multiple, with optional links)
   - Step 3: Remix or original selection
   - Step 4: Google Drive or SoundCloud link
   - Step 5: Target upload channel
3. Submission is sent to review channel
4. Admins approve/reject via buttons
5. Users are DM'd with the decision

### Verification Flow

1. New members join the server
2. Welcome message is posted in welcome channel
3. User must verify in the verification channel
4. Upon verification, user receives the verified role
5. Notification is sent to staff

### Reaction Roles

1. Users react to messages in the pick-roles channel
2. Bot assigns corresponding roles based on emoji
3. Roles can be removed by removing the reaction

### YouTube Notifications

1. Bot monitors configured YouTube channels
2. When a new video is uploaded, bot posts notification
3. Notification includes video thumbnail, title, and link
4. Notifications are posted in the designated YouTube channel

### Radio System

1. Bot joins the configured voice channel
2. Streams audio from the configured radio URL
3. Uses @discordjs/voice for audio playback
4. Supports play/stop controls

## 🌐 Web Dashboard

The bot includes an Express.js web server that provides:

- **Channel Configuration Dashboard**: Manage channel settings via web UI
- **Health Endpoint**: `/health` for keep-alive monitoring
- **Static File Serving**: Serves bot-related web assets

Access the dashboard at the configured port (default: 3000).

## 📊 Database Schema

The bot uses MongoDB with the following models:

- **Announcement**: Server announcements
- **BanRecord**: Ban tracking and history
- **ChannelConfig**: Channel configuration settings
- **ChannelRoute**: Channel routing rules
- **Invite**: Server invite tracking
- **MemberCount**: Member count statistics
- **MemberRecord**: Member join/leave records
- **Moderation**: Moderation actions log
- **ReactionRole**: Reaction role configurations
- **Submission**: Song submission records
- **Verification**: User verification records
- **YouTubeTracker**: YouTube channel tracking
- **YouTubeUpload**: YouTube upload notifications

## 🔒 Bot Permissions

The bot requires the following Discord permissions:

- **Guilds**: Server management
- **GuildMessages**: Send and read messages
- **MessageContent**: Read message content
- **GuildVoiceStates**: Join voice channels
- **GuildMessageReactions**: Manage reactions
- **GuildMembers**: Manage members
- **GuildBans**: Manage bans
- **GuildInvites**: Manage invites
- **DirectMessages**: Send DMs

## 🛡️ Security Features

- **Password Protection**: Clear message command requires password
- **Protected Channels**: Category and channel protection
- **Admin-only Commands**: Restricted to admin roles
- **Audit Logging**: All moderation actions logged
- **MongoDB Authentication**: Secure database connections

## 📝 Important Notes

- Only Google Drive and SoundCloud links are accepted for music submissions
- Admin permissions required for approval/rejection actions
- Bot attempts to DM users on submission review
- Ensure bot has permissions to:
  - Send messages in all configured channels
  - Create and use modals/buttons
  - Read message history
  - Join voice channels (for radio)
  - Manage roles (for reaction roles)

## 🐛 Troubleshooting

### Bot won't start
- Check that `TOKEN` is set in `.env`
- Verify MongoDB connection string is correct
- Ensure all required environment variables are configured

### Commands not responding
- Verify bot has proper permissions
- Check that channel IDs are correct
- Ensure role IDs are properly configured

### Radio not playing
- Verify voice channel ID
- Check radio URL is accessible
- Ensure bot has permission to join voice channels

### YouTube notifications not working
- Verify YouTube channel IDs are correct
- Check YouTube API configuration
- Ensure bot has permission to post in YouTube channel

## 📦 Dependencies

- **discord.js**: Discord API wrapper
- **@discordjs/voice**: Voice support for Discord
- **mongoose**: MongoDB ODM
- **express**: Web server framework
- **dotenv**: Environment variable management
- **ffmpeg-static**: FFmpeg for audio processing
- **libsodium-wrappers**: Sodium cryptography
- **opusscript**: Opus audio codec
- **undici**: HTTP/1.1 client

## 💻 Tech Stack

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web server framework
- **MongoDB**: NoSQL database
- **Mongoose**: MongoDB object modeling

### Discord Integration
- **discord.js v14**: Discord API wrapper
- **@discordjs/voice**: Voice connection support
- **ffmpeg-static**: Audio processing
- **opusscript**: Opus audio codec

### Utilities
- **dotenv**: Environment variable management
- **libsodium-wrappers**: Cryptography library
- **undici**: HTTP/1.1 client

### APIs & Services
- **Brevo API**: Email notifications
- **YouTube API**: Video tracking and notifications
- **Reddit API**: Meme fetching
- **Google Drive**: File storage integration
- **SoundCloud API**: Music streaming integration

### Deployment
- **Render**: Cloud hosting platform
- **Keep-alive system**: Automated health monitoring

## 👨‍💻 Credits

**Development**
- **Jhon**: Lead Developer & Bot Creator (2026)

**The Lines Community**
- A creative community built around music, production, and collaboration
- Visit: https://thelines.top/
- Join: https://discord.gg/PY94yDC7cd

**Special Thanks**
- Discord.js team for the amazing library
- The Lines community for feedback and support
- All contributors who helped improve the bot

## 🤝 Contributing

This is a private bot for The Lines community. For feature requests or bug reports, contact the server administration.

## 📄 License

MIT License

Copyright (c) 2026 Syno

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 🔗 Links

- **Discord Server**: https://discord.gg/PY94yDC7cd
- **Website**: https://thelines.top/
- **Support**: Join our Discord server for support
