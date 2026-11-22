const { parentPort, workerData } = require('worker_threads');
const mongoose = require('mongoose');
const {
    MONITORED_CHANNELS,
    initTracker,
    runYouTubeCheck,
    getChannelLatestVideo
} = require('./tasks/youtubeTask');

let isDBConnected = false;
let isPollingActive = true;
let isCheckInProgress = false;
let lastCheckTimestamp = null;
let totalChecksCount = 0;
let totalDropsDetected = 0;

const POLL_INTERVAL_MS = workerData?.pollIntervalMs || 45 * 1000;
const MONGO_URI = workerData?.mongoUri || process.env.MONGODB_URI;

async function connectWorkerDB() {
    if (!MONGO_URI) {
        console.warn('[Worker] No MongoDB URI provided in workerData or process.env.');
        return;
    }

    try {
        mongoose.set('strictQuery', false);
        mongoose.set('autoIndex', false);

        await mongoose.connect(MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
            dbName: 'thelines',
            family: 4,
            maxPoolSize: 2
        });

        isDBConnected = true;
        console.log('[Worker] Connected to MongoDB in worker thread successfully.');
        await initTracker();
    } catch (err) {
        console.error('[Worker] MongoDB connection error in worker:', err.message);
    }
}

async function pollCycle() {
    if (!isPollingActive) return;
    if (isCheckInProgress) return;

    isCheckInProgress = true;
    try {
        const drops = await runYouTubeCheck();
        lastCheckTimestamp = new Date().toISOString();
        totalChecksCount++;

        if (drops && drops.length > 0) {
            totalDropsDetected += drops.length;
            for (const drop of drops) {
                parentPort?.postMessage({
                    type: 'YOUTUBE_NEW_VIDEO',
                    payload: drop
                });
            }
        }
    } catch (err) {
        console.error('[Worker] Error during YouTube poll cycle:', err.message);
    } finally {
        isCheckInProgress = false;
        if (isPollingActive) {
            setTimeout(pollCycle, POLL_INTERVAL_MS);
        }
    }
}

function sendHeartbeat() {
    if (!parentPort) return;
    const memory = process.memoryUsage();
    parentPort.postMessage({
        type: 'WORKER_HEARTBEAT',
        payload: {
            status: 'online',
            dbConnected: isDBConnected,
            channelsTracked: MONITORED_CHANNELS.length,
            pollIntervalSec: POLL_INTERVAL_MS / 1000,
            lastCheckTimestamp,
            totalChecksCount,
            totalDropsDetected,
            uptimeSeconds: Math.floor(process.uptime()),
            memory: {
                rssMB: (memory.rss / 1024 / 1024).toFixed(1),
                heapUsedMB: (memory.heapUsed / 1024 / 1024).toFixed(1)
            }
        }
    });
}

if (parentPort) {
    parentPort.on('message', async (message) => {
        if (!message || !message.type) return;

        switch (message.type) {
            case 'PING':
                sendHeartbeat();
                break;

            case 'FORCE_POLL':
                pollCycle();
                break;

            case 'TEST_YOUTUBE': {
                const { channel, requestId } = message;
                try {
                    const video = await getChannelLatestVideo(channel);
                    parentPort.postMessage({
                        type: 'TEST_YOUTUBE_RESULT',
                        requestId,
                        success: Boolean(video),
                        video,
                        channel
                    });
                } catch (err) {
                    parentPort.postMessage({
                        type: 'TEST_YOUTUBE_RESULT',
                        requestId,
                        success: false,
                        error: err.message,
                        channel
                    });
                }
                break;
            }

            case 'STOP':
                isPollingActive = false;
                console.log('[Worker] Worker thread received stop command.');
                break;

            default:
                break;
        }
    });
}

(async () => {
    console.log(`[Worker] Background worker thread started (PID: ${process.pid}). Offloading YouTube & data tasks.`);
    await connectWorkerDB();

    setInterval(sendHeartbeat, 60 * 1000);
    sendHeartbeat();

    setTimeout(pollCycle, 3000);
})();

process.on('uncaughtException', (err) => {
    console.error('[Worker] Uncaught exception in worker thread:', err);
});

process.on('unhandledRejection', (reason) => {
    console.error('[Worker] Unhandled rejection in worker thread:', reason);
});
