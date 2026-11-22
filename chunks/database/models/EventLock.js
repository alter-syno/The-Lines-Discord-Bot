const mongoose = require('mongoose');

const EventLockSchema = new mongoose.Schema({
    lockKey: {
        type: String,
        required: true,
        unique: true
    },
    action: {
        type: String,
        required: true
    },
    userId: {
        type: String,
        required: true
    },
    guildId: {
        type: String,
        required: true
    },
    expiresAt: {
        type: Date,
        required: true,
        expires: 0
    }
}, {
    timestamps: true
});

EventLockSchema.index({ action: 1, guildId: 1, userId: 1 });

module.exports = mongoose.model('EventLock', EventLockSchema);
