const mongoose = require('mongoose');

const UserChannelPreferenceSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        trim: true
    },
    guildId: {
        type: String,
        required: true,
        trim: true
    },
    channelId: {
        type: String,
        required: true,
        trim: true
    },
    channelName: {
        type: String,
        default: ''
    },
    type: {
        type: String,
        enum: ['channel', 'category'],
        default: 'channel'
    },
    preference: {
        type: String,
        enum: ['hidden', 'visible'],
        required: true
    },
    isExclusive: {
        type: Boolean,
        default: false
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

UserChannelPreferenceSchema.index({ userId: 1, guildId: 1, channelId: 1 }, { unique: true });
UserChannelPreferenceSchema.index({ userId: 1, guildId: 1, preference: 1 });
UserChannelPreferenceSchema.index({ userId: 1, guildId: 1, type: 1 });
UserChannelPreferenceSchema.index({ guildId: 1, channelId: 1 });
UserChannelPreferenceSchema.index({ userId: 1, guildId: 1, updatedAt: -1 });

module.exports = mongoose.model('UserChannelPreference', UserChannelPreferenceSchema);
