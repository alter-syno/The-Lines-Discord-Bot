const mongoose = require('mongoose');

const RoleItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    roleId: {
        type: String,
        required: true,
        trim: true
    },
    emoji: {
        type: String,
        required: true,
        trim: true
    },
    color: {
        type: String,
        default: 'Default'
    }
}, { _id: false });

const ReactionRoleMessageSchema = new mongoose.Schema({
    categoryId: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    channelId: {
        type: String,
        required: true,
        trim: true
    },
    messageId: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    mutuallyExclusive: {
        type: Boolean,
        default: false
    },
    roles: [RoleItemSchema],
    lastSyncedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

ReactionRoleMessageSchema.index({ channelId: 1, messageId: 1 });
ReactionRoleMessageSchema.index({ lastSyncedAt: -1 });

module.exports = mongoose.model('ReactionRoleMessage', ReactionRoleMessageSchema);
