const mongoose = require('mongoose');

const ModerationSessionSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    moderatorId: {
        type: String,
        required: true
    },
    targetUserId: {
        type: String,
        required: true
    },
    targetUserTag: {
        type: String,
        default: ''
    },
    targetUserAvatar: {
        type: String,
        default: null
    },
    channelId: {
        type: String,
        default: null
    },
    guildId: {
        type: String,
        required: true
    },
    action: {
        type: String,
        required: true
    },
    step: {
        type: String,
        default: 'scope'
    },
    scope: {
        type: String,
        default: 'server'
    },
    isPermanent: {
        type: Boolean,
        default: true
    },
    durationMs: {
        type: Number,
        default: null
    },
    durationFormatted: {
        type: String,
        default: 'Permanent'
    },
    actionExpiresAt: {
        type: Date,
        default: null
    },
    reason: {
        type: String,
        default: ''
    },
    restrictedRejoin: {
        type: Boolean,
        default: false
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

ModerationSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
ModerationSessionSchema.index({ moderatorId: 1, guildId: 1 });

module.exports = mongoose.model('ModerationSession', ModerationSessionSchema);
