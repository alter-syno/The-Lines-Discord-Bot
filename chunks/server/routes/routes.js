const express = require('express');
const { getHome } = require('../controller/HomeController');
const { getHealth, getApiHealth, setGetClient: setHealthGetClient } = require('../controller/HealthController');
const { getApiPresence, setGetClient: setPresenceGetClient } = require('../controller/PresenceController');
const { getApiUploads, getApiChannelPage, getApiChannelItems, getApiVideoDetails } = require('../controller/UploadsController');
const { getSitemap } = require('../controller/SitemapController');
const { getRobots } = require('../controller/RobotsController');

function createRoutes(getClient) {
    const router = express.Router();

    // Set getClient function in controllers
    setHealthGetClient(getClient);
    setPresenceGetClient(getClient);

    router.get('/', getHome);
    router.get('/health', getHealth);
    router.get('/api/health', getApiHealth);
    router.get('/api/presence', getApiPresence);
    router.get('/api/uploads', getApiUploads);
    router.get('/api/channel/:slugOrId', getApiChannelPage);
    router.get('/api/channel/:slugOrId/items', getApiChannelItems);
    router.get('/api/video/:videoId', getApiVideoDetails);
    router.get('/sitemap.xml', getSitemap);
    router.get('/robots.txt', getRobots);

    return router;
}

module.exports = { createRoutes };
