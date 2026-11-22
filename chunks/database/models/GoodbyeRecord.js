const mongoose = require('mongoose');

const GoodbyeRecordSchema = new mongoose.Schema({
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
    leftAt: {
        type: Date,
        default: Date.now
    },
    roles: [{
        id: String,
        name: String,
        color: Number
    }],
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

GoodbyeRecordSchema.index({ userId: 1, createdAt: -1 });
GoodbyeRecordSchema.index({ guildId: 1, createdAt: -1 });
GoodbyeRecordSchema.index({ userId: 1, inviter: 1, createdAt: -1 });
GoodbyeRecordSchema.index({ inviterId: 1 });
GoodbyeRecordSchema.index({ inviter: 1, inviterId: 1 });
GoodbyeRecordSchema.index({ inviteCode: 1 });
GoodbyeRecordSchema.index({ showInviterName: 1 });

module.exports = mongoose.model('GoodbyeRecord', GoodbyeRecordSchema);
