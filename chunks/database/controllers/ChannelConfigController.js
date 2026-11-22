const fs = require('fs');
const path = require('path');
const ChannelConfig = require('../models/ChannelConfig');

const configCache = new Map();
let isInitialized = false;

const LEGACY_JSON_PATH = path.join(__dirname, '../../channels/disabledChannels.json');

async function initChannelConfigs() {
    try {
        const count = await ChannelConfig.countDocuments();

        if (count === 0 && fs.existsSync(LEGACY_JSON_PATH)) {
            try {
                const raw = fs.readFileSync(LEGACY_JSON_PATH, 'utf8');
                const data = JSON.parse(raw);
                if (data.channels && Object.keys(data.channels).length > 0) {
                    console.log(`[ChannelConfig] Migrating ${Object.keys(data.channels).length} channels from JSON to MongoDB...`);
                    for (const [chId, chData] of Object.entries(data.channels)) {
                        await ChannelConfig.findOneAndUpdate(
                            { channelId: chId },
                            {
                                channelId: chId,
                                channelName: chData.channelName || 'channel',
                                mode: chData.mode || 'both',
                                targetType: chData.targetType || 'all',
                                roleIds: Array.isArray(chData.roleIds) ? chData.roleIds : [],
                                updatedBy: chData.updatedBy || 'migration'
                            },
                            { upsert: true, returnDocument: 'after' }
                        );
                    }
                }
            } catch (jsonErr) {
                console.warn('[ChannelConfig] Could not parse legacy JSON:', jsonErr.message);
            }
        }

        const allDocs = await ChannelConfig.find({}).lean();
        configCache.clear();
        for (const doc of allDocs) {
            configCache.set(doc.channelId, {
                channelId: doc.channelId,
                channelName: doc.channelName,
                mode: doc.mode,
                targetType: doc.targetType,
                roleIds: doc.roleIds || [],
                updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : new Date().toISOString(),
                updatedBy: doc.updatedBy
            });
        }

        isInitialized = true;
        console.log(`[ChannelConfig] Loaded ${configCache.size} restricted channels from MongoDB into cache.`);
    } catch (error) {
        console.error('[ChannelConfig] Error initializing from MongoDB:', error.message);
    }
}

function isChannelDisabled(channelId) {
    if (!channelId) return false;
    return configCache.has(channelId);
}

function getDisabledChannel(channelId) {
    if (!channelId) return null;
    return configCache.get(channelId) || null;
}

function getAllDisabledChannels() {
    return Array.from(configCache.values());
}

async function setDisabledChannel(channelId, channelData) {
    const dataToSave = {
        channelId,
        channelName: channelData.channelName || 'channel',
        mode: channelData.mode || 'both',
        targetType: channelData.targetType || 'all',
        roleIds: Array.isArray(channelData.roleIds) ? channelData.roleIds : [],
        updatedAt: new Date().toISOString(),
        updatedBy: channelData.updatedBy || 'admin'
    };

    configCache.set(channelId, dataToSave);

    try {
        await ChannelConfig.findOneAndUpdate(
            { channelId },
            {
                channelId,
                channelName: dataToSave.channelName,
                mode: dataToSave.mode,
                targetType: dataToSave.targetType,
                roleIds: dataToSave.roleIds,
                updatedBy: dataToSave.updatedBy
            },
            { upsert: true, returnDocument: 'after' }
        );
        console.log(`[ChannelConfig] Channel restriction saved to MongoDB for #${dataToSave.channelName} (${channelId})`);
    } catch (error) {
        console.error(`[ChannelConfig] Failed to save restriction to MongoDB for channel ${channelId}:`, error.message);
    }

    return dataToSave;
}

async function removeDisabledChannel(channelId) {
    const existed = configCache.delete(channelId);

    try {
        await ChannelConfig.deleteOne({ channelId });
        console.log(`[ChannelConfig] Restriction removed from MongoDB for channel ${channelId}`);
    } catch (error) {
        console.error(`[ChannelConfig] Failed to delete channel ${channelId} from MongoDB:`, error.message);
    }

    return existed;
}

async function clearAllDisabledChannels() {
    configCache.clear();

    try {
        await ChannelConfig.deleteMany({});
        console.log('[ChannelConfig] Cleared all channel restrictions in MongoDB.');
    } catch (error) {
        console.error('[ChannelConfig] Failed to clear all channel restrictions in MongoDB:', error.message);
    }

    return true;
}

module.exports = {
    initChannelConfigs,
    isChannelDisabled,
    getDisabledChannel,
    getAllDisabledChannels,
    setDisabledChannel,
    removeDisabledChannel,
    clearAllDisabledChannels
};
