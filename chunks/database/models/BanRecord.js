const mongoose = require('mongoose');

const BanRecordSchema = new mongoose.Schema({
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
    bannedAt: {
        type: Date,
        default: Date.now
    },
    reason: {
        type: String,
        default: 'No reason provided'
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

BanRecordSchema.index({ userId: 1, createdAt: -1 });
BanRecordSchema.index({ guildId: 1, createdAt: -1 });
BanRecordSchema.index({ userId: 1, inviter: 1, createdAt: -1 });
BanRecordSchema.index({ inviterId: 1 });
BanRecordSchema.index({ inviter: 1, inviterId: 1 });
BanRecordSchema.index({ inviteCode: 1 });
BanRecordSchema.index({ showInviterName: 1 });

module.exports = mongoose.model('BanRecord', BanRecordSchema);
