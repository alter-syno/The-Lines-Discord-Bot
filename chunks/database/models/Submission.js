const mongoose = require('mongoose');

const FeaturingArtistSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true
    },
    link: {
        type: String,
        trim: true
    }
}, { _id: false });

const SubmissionSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    userTag: {
        type: String,
        default: ''
    },
    songName: {
        type: String,
        required: true,
        trim: true
    },
    artistName: {
        type: String,
        required: true,
        trim: true
    },
    artistLink: {
        type: String,
        required: true,
        trim: true
    },
    streamingLink: {
        type: String,
        required: true,
        trim: true
    },
    featuring: [FeaturingArtistSchema],
    isRemix: {
        type: Boolean,
        default: false
    },
    musicLink: {
        type: String,
        required: true,
        trim: true
    },
    coverPhoto: {
        type: String,
        required: true,
        trim: true
    },
    uploadChannel: {
        type: String,
        required: true,
        trim: true
    },
    uploadChannelHandle: {
        type: String,
        default: null,
        trim: true
    },
    uploadChannelId: {
        type: String,
        default: null,
        trim: true
    },
    uploadChannelUrl: {
        type: String,
        default: null,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    fromDM: {
        type: Boolean,
        default: false
    },
    joinedServer: {
        type: Boolean,
        default: false
    },
    isServerMember: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'disapproved'],
        default: 'pending'
    },
    reviewMessageId: {
        type: String,
        default: null
    },
    reviewChannelId: {
        type: String,
        default: null
    },
    reviewedBy: {
        type: String,
        default: null
    },
    reviewReason: {
        type: String,
        default: null
    },
    reviewedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

SubmissionSchema.index({ userId: 1, createdAt: -1 });
SubmissionSchema.index({ userId: 1, status: 1, createdAt: -1 });
SubmissionSchema.index({ reviewMessageId: 1 });
SubmissionSchema.index({ status: 1, reviewedAt: -1, createdAt: -1 });

module.exports = mongoose.model('Submission', SubmissionSchema);
