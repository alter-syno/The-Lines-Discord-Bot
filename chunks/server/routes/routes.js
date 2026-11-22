const express = require('express');
const { getHome } = require('../controller/HomeController');
const { getHealth, getApiHealth, setGetClient: setHealthGetClient } = require('../controller/HealthController');
const { getApiPresence, setGetClient: setPresenceGetClient } = require('../controller/PresenceController');

function createRoutes(getClient) {
    const router = express.Router();

    // Set getClient function in controllers
    setHealthGetClient(getClient);
    setPresenceGetClient(getClient);

    router.get('/', getHome);
    router.get('/health', getHealth);
    router.get('/api/health', getApiHealth);
    router.get('/api/presence', getApiPresence);

    return router;
}

module.exports = { createRoutes };
