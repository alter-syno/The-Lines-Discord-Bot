const mongoose = require('mongoose');

const ModerationCaseSchema = new mongoose.Schema({
    caseId: {
        type: Number,
        required: true
    },
    guildId: {
        type: String,
        required: true
    },
    userId: {
        type: String,
        required: true
    },
    userTag: {
        type: String,
        default: ''
    },
    username: {
        type: String,
        default: ''
    },
    userAvatar: {
        type: String,
        default: null
    },
    moderatorId: {
        type: String,
        required: true
    },
    moderatorTag: {
        type: String,
        default: ''
    },
    moderatorUsername: {
        type: String,
        default: ''
    },
    moderatorDisplayName: {
        type: String,
        default: ''
    },
    moderatorAvatar: {
        type: String,
        default: null
    },
    moderatorHighestRole: {
        id: { type: String, default: null },
        name: { type: String, default: null },
        color: { type: String, default: null }
    },
    moderatorRoles: [{
        id: { type: String },
        name: { type: String },
        hexColor: { type: String }
    }],
    action: {
        type: String,
        required: true,
        enum: ['ban', 'mute', 'kick', 'unban', 'unmute', 'unrestrict', 'restrict']
    },
    scope: {
        type: String,
        required: true,
        enum: ['channel', 'server'],
        default: 'server'
    },
    channelId: {
        type: String,
        default: null
    },
    channelName: {
        type: String,
        default: null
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
    expiresAt: {
        type: Date,
        default: null
    },
    reason: {
        type: String,
        required: true,
        default: 'No reason provided'
    },
    active: {
        type: Boolean,
        default: true
    },
    restrictedRejoin: {
        type: Boolean,
        default: false
    },
    unactionedAt: {
        type: Date,
        default: null
    },
    unactionedBy: {
        type: String,
        default: null
    },
    unactionedByTag: {
        type: String,
        default: null
    },
    unactionedByDisplayName: {
        type: String,
        default: null
    },
    unactionedByAvatar: {
        type: String,
        default: null
    },
    unactionedByHighestRole: {
        type: String,
        default: null
    },
    unactionReason: {
        type: String,
        default: null
    },
    auditMessageId: {
        type: String,
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

ModerationCaseSchema.index({ guildId: 1, userId: 1, action: 1, active: 1 });
ModerationCaseSchema.index({ guildId: 1, userId: 1, channelId: 1, active: 1 });
ModerationCaseSchema.index({ guildId: 1, userId: 1, restrictedRejoin: 1, active: 1 });
ModerationCaseSchema.index({ active: 1, isPermanent: 1, expiresAt: 1 });
ModerationCaseSchema.index({ guildId: 1, createdAt: -1 });
ModerationCaseSchema.index({ guildId: 1, moderatorId: 1 });
ModerationCaseSchema.index({ moderatorId: 1, createdAt: -1 });
ModerationCaseSchema.index({ caseId: -1 });

module.exports = mongoose.model('ModerationCase', ModerationCaseSchema);
