const fs = require('fs');
const path = require('path');
const InviteOwner = require('../models/InviteOwner');

const inviteOwners = new Map();
let isInitialized = false;

const LEGACY_JSON_PATH = path.join(__dirname, '../../../static/InviteData.json');

async function initInviteOwners() {
    try {
        const count = await InviteOwner.countDocuments();

        if (count === 0 && fs.existsSync(LEGACY_JSON_PATH)) {
            try {
                const raw = fs.readFileSync(LEGACY_JSON_PATH, 'utf-8');
                const data = JSON.parse(raw);
                if (data && Object.keys(data).length > 0) {
                    console.log(`[Invite] Migrating ${Object.keys(data).length} invite owners from JSON to MongoDB...`);
                    for (const [code, owner] of Object.entries(data)) {
                        await InviteOwner.findOneAndUpdate(
                            { code },
                            {
                                code,
                                userId: owner.userId,
                                username: owner.username || 'Unknown'
                            },
                            { upsert: true, returnDocument: 'after' }
                        );
                    }
                }
            } catch (jsonErr) {
                console.warn('[Invite] Could not parse legacy InviteData.json:', jsonErr.message);
            }
        }

        const allDocs = await InviteOwner.find({}).lean();
        inviteOwners.clear();
        for (const doc of allDocs) {
            inviteOwners.set(doc.code, {
                userId: doc.userId,
                username: doc.username,
                showInviterName: doc.showInviterName !== false,
                isPermanent: doc.isPermanent ?? true,
                maxAge: doc.maxAge ?? 0,
                maxUses: doc.maxUses ?? 0,
                expiresAt: doc.expiresAt || null,
                channelId: doc.channelId || null,
                guildId: doc.guildId || null,
                uses: doc.uses || 0
            });
        }

        isInitialized = true;
        console.log(`[Invite] Loaded ${inviteOwners.size} invite owners from MongoDB into cache.`);
    } catch (error) {
        console.error('[Invite] Error initializing invite owners from MongoDB:', error.message);
    }
}

async function saveInviteOwner(code, owner) {
    if (!code || !owner) return;

    const ownerData = {
        code,
        userId: owner.userId,
        username: owner.username,
        showInviterName: owner.showInviterName !== false,
        isPermanent: owner.isPermanent ?? true,
        maxAge: owner.maxAge ?? 0,
        maxUses: owner.maxUses ?? 0,
        expiresAt: owner.expiresAt || null,
        channelId: owner.channelId || null,
        guildId: owner.guildId || null,
        uses: owner.uses || 0
    };

    inviteOwners.set(code, ownerData);

    try {
        await InviteOwner.findOneAndUpdate(
            { code },
            ownerData,
            { upsert: true, returnDocument: 'after' }
        );
        console.log(`[Invite] Saved invite code "${code}" for user "${owner.username}" (${owner.userId}) to MongoDB. (showName: ${ownerData.showInviterName})`);
    } catch (error) {
        console.error(`[Invite] Failed to save invite "${code}" to MongoDB:`, error.message);
    }
}

async function deleteInviteOwner(code) {
    if (!code) return;

    inviteOwners.delete(code);

    try {
        await InviteOwner.deleteOne({ code });
        console.log(`[Invite] Deleted invite code "${code}" from MongoDB.`);
    } catch (error) {
        console.error(`[Invite] Failed to delete invite "${code}" from MongoDB:`, error.message);
    }
}

function getInviteOwner(code) {
    if (!code) return null;
    return inviteOwners.get(code) || null;
}

function getInviteOwnersMap() {
    return inviteOwners;
}

function findInviteCodeByUserId(userId) {
    if (!userId) return null;
    for (const [code, owner] of inviteOwners) {
        if (owner.userId === userId) {
            return code;
        }
    }
    return null;
}

async function recordMemberJoinInvite(code, member, inviterInfo = {}) {
    if (!code || !member) return null;
    const inviteLink = `https://discord.gg/${code}`;
    const inviterId = inviterInfo.userId || 'unknown';
    const inviterName = inviterInfo.username || 'Unknown';
    const showInviterName = inviterInfo.showInviterName !== false;

    if (!inviteOwners.has(code)) {
        inviteOwners.set(code, {
            userId: inviterId,
            username: inviterName,
            showInviterName: showInviterName
        });
    }

    try {
        const joinEntry = {
            userId: member.id,
            username: member.user?.username || member.displayName || 'Unknown',
            tag: member.user?.tag || member.user?.username || member.id,
            joinedAt: member.joinedAt || new Date()
        };

        const updatedDoc = await InviteOwner.findOneAndUpdate(
            { code },
            {
                $setOnInsert: {
                    code,
                    userId: inviterId,
                    username: inviterName,
                    showInviterName: showInviterName,
                    channelId: member.guild?.systemChannelId || null,
                    guildId: member.guild?.id || null
                },
                $inc: { uses: 1 },
                $push: { joinedMembers: joinEntry }
            },
            { upsert: true, returnDocument: 'after' }
        );

        console.log(`[Invite] Stored join in MongoDB: ${member.user?.tag || member.id} joined via ${inviteLink} (Inviter: ${inviterName} [${inviterId}])`);
        return updatedDoc;
    } catch (error) {
        console.error(`[Invite] Failed to record join for code "${code}" in MongoDB:`, error.message);
        return null;
    }
}

module.exports = {
    initInviteOwners,
    saveInviteOwner,
    deleteInviteOwner,
    getInviteOwner,
    getInviteOwnersMap,
    findInviteCodeByUserId,
    recordMemberJoinInvite
};
