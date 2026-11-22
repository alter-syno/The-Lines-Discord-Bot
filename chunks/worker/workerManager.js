const { Worker } = require('worker_threads');
const path = require('path');
const { EventEmitter } = require('events');

class WorkerManager extends EventEmitter {
    constructor() {
        super();
        this.worker = null;
        this.isExplicitlyStopped = false;
        this.restartAttempts = 0;
        this.maxRestartBackoff = 30000;
        this.pendingRequests = new Map();
        this.stats = {
            status: 'stopped',
            startedAt: null,
            restarts: 0,
            lastHeartbeat: null,
            workerUptime: 0,
            channelsTracked: 10,
            memory: null
        };
    }

    start() {
        if (this.worker) return;
        this.isExplicitlyStopped = false;

        const workerScriptPath = path.join(__dirname, 'backgroundWorker.js');
        const mongoUri = process.env.MONGODB_URI;

        this.stats.status = 'starting';
        this.stats.startedAt = new Date().toISOString();

        try {
            this.worker = new Worker(workerScriptPath, {
                workerData: {
                    mongoUri,
                    pollIntervalMs: 40 * 1000
                }
            });

            console.log('[WorkerManager] ✓ Dedicated background worker thread initialized successfully.');

            this.worker.on('message', (message) => {
                this.handleWorkerMessage(message);
            });

            this.worker.on('error', (err) => {
                console.error('[WorkerManager] Worker thread encountered error:', err.message);
                this.stats.status = 'error';
            });

            this.worker.on('exit', (code) => {
                this.stats.status = 'exited';
                this.worker = null;
                console.warn(`[WorkerManager] Worker thread exited with code ${code}.`);

                if (!this.isExplicitlyStopped) {
                    this.stats.restarts++;
                    const backoff = Math.min(1000 * Math.pow(2, this.restartAttempts), this.maxRestartBackoff);
                    this.restartAttempts++;
                    console.log(`[WorkerManager] Auto-restarting worker in ${backoff / 1000}s...`);
                    setTimeout(() => {
                        this.start();
                    }, backoff);
                }
            });

            this.stats.status = 'running';
            this.restartAttempts = 0;
        } catch (err) {
            this.stats.status = 'failed';
            console.error('[WorkerManager] Failed to spawn worker thread:', err);
        }
    }

    handleWorkerMessage(msg) {
        if (!msg || !msg.type) return;

        switch (msg.type) {
            case 'YOUTUBE_NEW_VIDEO':
                this.emit('newVideo', msg.payload);
                break;

            case 'WORKER_HEARTBEAT':
                this.stats.status = 'healthy';
                this.stats.lastHeartbeat = new Date().toISOString();
                this.stats.workerUptime = msg.payload?.uptimeSeconds || 0;
                this.stats.channelsTracked = msg.payload?.channelsTracked || 10;
                this.stats.memory = msg.payload?.memory;
                this.stats.payload = msg.payload;
                break;

            case 'TEST_YOUTUBE_RESULT': {
                const { requestId, success, video, error, channel } = msg;
                const resolver = this.pendingRequests.get(requestId);
                if (resolver) {
                    this.pendingRequests.delete(requestId);
                    if (success) {
                        resolver.resolve(video);
                    } else {
                        resolver.reject(new Error(error || `Could not fetch video for ${channel?.name}`));
                    }
                }
                break;
            }

            default:
                break;
        }
    }

    testChannel(channel, timeoutMs = 12000) {
        return new Promise((resolve, reject) => {
            if (!this.worker) {
                return reject(new Error('Worker thread is not running.'));
            }

            const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            const timer = setTimeout(() => {
                if (this.pendingRequests.has(requestId)) {
                    this.pendingRequests.delete(requestId);
                    reject(new Error(`Timeout waiting for worker to fetch ${channel?.name}`));
                }
            }, timeoutMs);

            this.pendingRequests.set(requestId, {
                resolve: (res) => {
                    clearTimeout(timer);
                    resolve(res);
                },
                reject: (err) => {
                    clearTimeout(timer);
                    reject(err);
                }
            });

            this.worker.postMessage({
                type: 'TEST_YOUTUBE',
                channel,
                requestId
            });
        });
    }

    onNewVideo(callback) {
        this.on('newVideo', callback);
    }

    getStats() {
        const payload = this.stats.payload || {};
        return {
            status: this.stats.status,
            restarts: this.stats.restarts,
            lastHeartbeat: this.stats.lastHeartbeat,
            workerUptime: this.stats.workerUptime,
            channelsTracked: this.stats.channelsTracked,
            memory: this.stats.memory,
            details: this.stats.payload,
            channels: this.stats.channelsTracked,
            checks: payload.totalChecksCount,
            drops: payload.totalDropsDetected,
            statusText: this.stats.status === 'healthy' ? 'Healthy' : this.stats.status,
            db: payload.dbConnected ? 'Connected' : 'Disconnected',
            pollInterval: payload.pollIntervalSec ? `${payload.pollIntervalSec}s` : '--',
            lastCheck: payload.lastCheckTimestamp
        };
    }

    stop() {
        this.isExplicitlyStopped = true;
        if (this.worker) {
            this.worker.postMessage({ type: 'STOP' });
            setTimeout(() => {
                if (this.worker) {
                    this.worker.terminate();
                    this.worker = null;
                }
            }, 1000);
        }
        this.stats.status = 'stopped';
    }
}

const manager = new WorkerManager();

module.exports = {
    workerManager: manager,
    startWorker: () => manager.start(),
    stopWorker: () => manager.stop(),
    getWorkerStats: () => manager.getStats(),
    onNewVideo: (cb) => manager.onNewVideo(cb),
    testChannel: (ch) => manager.testChannel(ch)
};
