const mongoose = require('mongoose');

const DMConvinceRecordSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true
    },
    userTag: {
        type: String,
        default: ''
    },
    sentAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

DMConvinceRecordSchema.index({ userId: 1 }, { unique: true });

module.exports = mongoose.model('DMConvinceRecord', DMConvinceRecordSchema);
