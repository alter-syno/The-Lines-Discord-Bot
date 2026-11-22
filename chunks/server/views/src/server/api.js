const { getHealthData } = require('../../controller/HealthController');
const { getWorkerStats } = require('../../../worker');

class BotAPI {
    constructor() {
    }

    async fetchStatus() {
        try {
            const response = getHealthData();
            return response;
        } catch (error) {
            console.error('Failed to fetch status:', error.message);
            return this._getDefaultStatus();
        }
    }

    async fetchWorkerStatus() {
        try {
            const response = getWorkerStats();
            return response;
        } catch (error) {
            console.error('Failed to fetch worker status:', error.message);
            return this._getDefaultWorkerStatus();
        }
    }

    _getDefaultStatus() {
        return {
            status: 'offline',
            ping: '--',
            uptime: '0s',
            members: '--',
            guilds: '--',
            memory: '-- MB',
            presence: {
                status: 'offline',
                activity: null
            }
        };
    }

    _getDefaultWorkerStatus() {
        return {
            status: 'stopped',
            uptime: '--',
            channels: '--',
            checks: '--',
            drops: '--',
            memory: '--',
            restarts: '--',
            lastHeartbeat: '--',
            lastCheck: '--'
        };
    }
}

module.exports = { BotAPI };
