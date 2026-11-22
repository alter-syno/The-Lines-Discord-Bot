const mongoose = require('mongoose');

const WelcomeRecordSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: true
    },
    discriminator: {
        type: String,
        default: '0'
    },
    tag: {
        type: String,
        default: ''
    },
    globalName: {
        type: String,
        default: null
    },
    displayName: {
        type: String,
        default: ''
    },
    avatarUrl: {
        type: String,
        default: null
    },
    isBot: {
        type: Boolean,
        default: false
    },
    accountCreatedAt: {
        type: Date,
        default: null
    },
    joinedAt: {
        type: Date,
        default: null
    },
    guildId: {
        type: String,
        required: true
    },
    guildName: {
        type: String,
        default: ''
    },
    guildIconUrl: {
        type: String,
        default: null
    },
    memberCount: {
        type: Number,
        default: 0
    },
    inviter: {
        type: String,
        default: null
    },
    inviterId: {
        type: String,
        default: null
    },
    inviteCode: {
        type: String,
        default: null
    },
    inviteLink: {
        type: String,
        default: null
    },
    showInviterName: {
        type: Boolean,
        default: true
    },
    channelId: {
        type: String,
        default: null
    },
    messageId: {
        type: String,
        default: null
    },
    rawDetails: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

WelcomeRecordSchema.index({ userId: 1, createdAt: -1 });
WelcomeRecordSchema.index({ guildId: 1, createdAt: -1 });
WelcomeRecordSchema.index({ userId: 1, inviter: 1, createdAt: -1 });
WelcomeRecordSchema.index({ inviterId: 1 });
WelcomeRecordSchema.index({ inviter: 1, inviterId: 1 });
WelcomeRecordSchema.index({ inviteCode: 1 });
WelcomeRecordSchema.index({ userId: 1, inviteCode: 1 });
WelcomeRecordSchema.index({ showInviterName: 1 });

module.exports = mongoose.model('WelcomeRecord', WelcomeRecordSchema);
