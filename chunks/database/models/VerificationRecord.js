const mongoose = require('mongoose');

const VerificationRecordSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        index: true
    },
    guildId: {
        type: String,
        required: true,
        index: true
    },
    username: {
        type: String,
        default: ''
    },
    discriminator: {
        type: String,
        default: ''
    },
    tag: {
        type: String,
        default: ''
    },
    isVerified: {
        type: Boolean,
        default: true,
        index: true
    },
    verifiedAt: {
        type: Date,
        default: Date.now
    },
    unverifiedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

VerificationRecordSchema.index({ guildId: 1, userId: 1 }, { unique: true });
VerificationRecordSchema.index({ guildId: 1, isVerified: 1 });

module.exports = mongoose.model('VerificationRecord', VerificationRecordSchema);
