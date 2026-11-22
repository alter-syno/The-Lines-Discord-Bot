const mongoose = require('mongoose');

const COLLECTION_MODELS = [
    require('../models/Announcement'),
    require('../models/BanRecord'),
    require('../models/ChannelConfig'),
    require('../models/ChannelRoutesConfig'),
    require('../models/EventLock'),
    require('../models/GoodbyeRecord'),
    require('../models/InviteOwner'),
    require('../models/MemberReactionRole'),
    require('../models/ReactionRoleMessage'),
    require('../models/Submission'),
    require('../models/UserChannelPreference'),
    require('../models/WelcomeRecord'),
    require('../models/YouTubeNotification'),
    require('../models/ServerMemberCount'),
    require('../models/ModerationCase'),
    require('../models/ModerationSession'),
    require('../models/VerificationRecord'),
    require('../models/YouTubeUpload')
];

async function ensureCollectionIndexes() {
    await Promise.all(COLLECTION_MODELS.map(async (model) => {
        try {
            await model.createIndexes();
        } catch (err) {
            console.warn(`[Database] Index sync skipped for ${model.modelName}: ${err.message}`);
        }
    }));
    console.log(`[Database] Indexes ready on ${COLLECTION_MODELS.length} collections.`);
}

/**
 * Connects to MongoDB database using Mongoose.
 */
async function connectDB() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error('[Database] MONGODB_URI is not defined in environment variables.');
        return;
    }

    try {
        mongoose.set('strictQuery', false);
        mongoose.set('autoIndex', false);

        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 10000,
            dbName: 'thelines',
            family: 4
        });

        console.log('[Database] MongoDB connected successfully.');
        await ensureCollectionIndexes();
    } catch (error) {
        console.error('[Database] MongoDB connection error:', error.message);
    }
}

mongoose.connection.on('disconnected', () => {
    console.warn('[Database] MongoDB disconnected.');
});

mongoose.connection.on('error', (err) => {
    console.error('[Database] MongoDB connection error:', err);
});

module.exports = {
    connectDB,
    mongoose
};
