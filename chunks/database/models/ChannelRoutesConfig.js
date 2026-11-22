const mongoose = require('mongoose');

const ChannelRoutesConfigSchema = new mongoose.Schema({
    guildId: {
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
    lastSyncedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

ChannelRoutesConfigSchema.index({ channelId: 1, messageId: 1 });
ChannelRoutesConfigSchema.index({ lastSyncedAt: -1 });

module.exports = mongoose.model('ChannelRoutesConfig', ChannelRoutesConfigSchema);
