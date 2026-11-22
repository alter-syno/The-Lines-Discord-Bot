const mongoose = require('mongoose');

const YouTubeUploadSchema = new mongoose.Schema({
    videoId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    channelId: {
        type: String,
        required: true,
        index: true
    },
    channelName: {
        type: String,
        default: ''
    },
    channelHandle: {
        type: String,
        default: ''
    },
    channelUrl: {
        type: String,
        default: ''
    },
    title: {
        type: String,
        default: ''
    },
    videoUrl: {
        type: String,
        default: ''
    },
    thumbnail: {
        type: String,
        default: ''
    },
    authorName: {
        type: String,
        default: ''
    },
    detectedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    notifiedToDiscord: {
        type: Boolean,
        default: false,
        index: true
    },
    notifiedAt: {
        type: Date,
        default: null
    },
    source: {
        type: String,
        enum: ['worker', 'main', 'test'],
        default: 'worker'
    }
}, {
    timestamps: true
});

YouTubeUploadSchema.index({ channelId: 1, detectedAt: -1 });
YouTubeUploadSchema.index({ channelId: 1, videoId: 1 }, { unique: true });
YouTubeUploadSchema.index({ createdAt: -1 });
YouTubeUploadSchema.index({ notifiedToDiscord: 1, detectedAt: -1 });

module.exports = mongoose.model('YouTubeUpload', YouTubeUploadSchema);
