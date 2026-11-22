const mongoose = require('mongoose');

const MemberCountHistoryEntrySchema = new mongoose.Schema({
    count: {
        type: Number,
        required: true
    },
    event: {
        type: String,
        enum: ['join', 'leave', 'ban', 'sync', 'unban'],
        required: true
    },
    userId: {
        type: String,
        default: null
    },
    username: {
        type: String,
        default: null
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, { _id: false });

const ServerMemberCountSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        unique: true
    },
    guildName: {
        type: String,
        default: ''
    },
    guildIconUrl: {
        type: String,
        default: null
    },

    currentCount: {
        type: Number,
        required: true,
        default: 0
    },
    lastEvent: {
        type: String,
        enum: ['join', 'leave', 'ban', 'sync', 'unban'],
        default: 'sync'
    },
    lastEventUserId: {
        type: String,
        default: null
    },
    lastEventUsername: {
        type: String,
        default: null
    },
    lastUpdatedAt: {
        type: Date,
        default: Date.now
    },

    peakCount: {
        type: Number,
        default: 0
    },
    peakCountAt: {
        type: Date,
        default: null
    },
    lowestCount: {
        type: Number,
        default: 0
    },
    lowestCountAt: {
        type: Date,
        default: null
    },
    totalJoins: {
        type: Number,
        default: 0
    },
    totalLeaves: {
        type: Number,
        default: 0
    },
    totalBans: {
        type: Number,
        default: 0
    },

    history: {
        type: [MemberCountHistoryEntrySchema],
        default: []
    }
}, {
    timestamps: true
});

ServerMemberCountSchema.index({ currentCount: -1 });
ServerMemberCountSchema.index({ lastUpdatedAt: -1 });
ServerMemberCountSchema.index({ guildId: 1, lastUpdatedAt: -1 });
ServerMemberCountSchema.index({ 'history.timestamp': -1 });

module.exports = mongoose.model('ServerMemberCount', ServerMemberCountSchema);
