const mongoose = require('mongoose');

const AttachmentSchema = new mongoose.Schema({
    name: {
        type: String,
        default: 'attachment',
        trim: true
    },
    url: {
        type: String,
        required: true,
        trim: true
    },
    contentType: {
        type: String,
        default: null
    },
    size: {
        type: Number,
        default: 0
    }
}, { _id: false });

const TargetChannelSchema = new mongoose.Schema({
    channelId: {
        type: String,
        required: true
    },
    channelName: {
        type: String,
        default: ''
    },
    messageId: {
        type: String,
        default: null
    },
    threadId: {
        type: String,
        default: null
    },
    threadName: {
        type: String,
        default: null
    }
}, { _id: false });

const AnnouncementSchema = new mongoose.Schema({
    isExistingThread: {
        type: Boolean,
        default: false
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxLength: 256
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxLength: 4000
    },
    authorId: {
        type: String,
        required: true
    },
    authorTag: {
        type: String,
        default: ''
    },
    includeName: {
        type: Boolean,
        default: false
    },
    pingRole: {
        type: Boolean,
        default: false
    },
    targetChannels: [TargetChannelSchema],
    attachments: {
        type: [AttachmentSchema],
        validate: [
            val => val.length <= 5,
            '{PATH} exceeds the limit of 5 attachments'
        ],
        default: []
    },
    attachmentCount: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    sentAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

AnnouncementSchema.index({ sentAt: -1 });
AnnouncementSchema.index({ authorId: 1, sentAt: -1 });
AnnouncementSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Announcement', AnnouncementSchema);
