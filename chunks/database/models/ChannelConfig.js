const mongoose = require('mongoose');

const ChannelConfigSchema = new mongoose.Schema({
    channelId: {
        type: String,
        required: true,
        unique: true
    },
    channelName: {
        type: String,
        default: 'channel'
    },
    mode: {
        type: String,
        enum: ['text', 'media', 'both'],
        default: 'both'
    },
    targetType: {
        type: String,
        enum: ['all', 'roles'],
        default: 'all'
    },
    roleIds: {
        type: [String],
        default: []
    },
    updatedBy: {
        type: String,
        default: 'admin'
    }
}, {
    timestamps: true
});

ChannelConfigSchema.index({ mode: 1, targetType: 1 });
ChannelConfigSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('ChannelConfig', ChannelConfigSchema);
