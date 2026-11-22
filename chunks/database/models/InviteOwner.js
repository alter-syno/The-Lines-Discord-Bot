const mongoose = require('mongoose');

const InviteOwnerSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: true
    },
    showInviterName: {
        type: Boolean,
        default: true
    },
    isPermanent: {
        type: Boolean,
        default: true
    },
    maxAge: {
        type: Number,
        default: 0
    },
    maxUses: {
        type: Number,
        default: 0
    },
    expiresAt: {
        type: Date,
        default: null
    },
    channelId: {
        type: String,
        default: null
    },
    guildId: {
        type: String,
        default: null
    },
    uses: {
        type: Number,
        default: 0
    },
    joinedMembers: [{
        userId: {
            type: String,
            required: true
        },
        username: {
            type: String,
            default: ''
        },
        tag: {
            type: String,
            default: ''
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

InviteOwnerSchema.index({ code: 1 }, { unique: true });
InviteOwnerSchema.index({ userId: 1, createdAt: -1 });
InviteOwnerSchema.index({ username: 1 });
InviteOwnerSchema.index({ code: 1, userId: 1 });
InviteOwnerSchema.index({ showInviterName: 1 });
InviteOwnerSchema.index({ 'joinedMembers.userId': 1 });
InviteOwnerSchema.index({ createdAt: -1 });

module.exports = mongoose.model('InviteOwner', InviteOwnerSchema);
