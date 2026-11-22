const mongoose = require('mongoose');

const MemberReactionRoleSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        trim: true
    },
    userTag: {
        type: String,
        default: ''
    },
    guildId: {
        type: String,
        required: true,
        trim: true
    },
    categoryId: {
        type: String,
        required: true,
        trim: true
    },
    roleId: {
        type: String,
        required: true,
        trim: true
    },
    roleName: {
        type: String,
        default: ''
    },
    emoji: {
        type: String,
        default: ''
    },
    active: {
        type: Boolean,
        default: true
    },
    assignedAt: {
        type: Date,
        default: Date.now
    },
    removedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

MemberReactionRoleSchema.index({ userId: 1, roleId: 1, guildId: 1 }, { unique: true });
MemberReactionRoleSchema.index({ userId: 1, categoryId: 1, active: 1 });
MemberReactionRoleSchema.index({ userId: 1, guildId: 1, active: 1 });
MemberReactionRoleSchema.index({ guildId: 1, roleId: 1, active: 1 });
MemberReactionRoleSchema.index({ assignedAt: -1 });

module.exports = mongoose.model('MemberReactionRole', MemberReactionRoleSchema);
