const mongoose = require('mongoose');

const YouTubeNotificationSchema = new mongoose.Schema({
    channelId: {
        type: String,
        required: true,
        unique: true
    },
    channelName: {
        type: String,
        default: ''
    },
    lastVideoId: {
        type: String,
        default: ''
    },
    seenVideoIds: {
        type: [String],
        default: []
    }
}, {
    timestamps: true
});

YouTubeNotificationSchema.index({ lastVideoId: 1 });
YouTubeNotificationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('YouTubeNotification', YouTubeNotificationSchema);
