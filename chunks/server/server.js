const express = require('express');
const path = require('path');
const { createRoutes } = require('./routes/routes');

function startKeepAlive() {
    const base = process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL;
    if (!base) return;

    const healthUrl = `${String(base).replace(/\/$/, '')}/health`;
    const ping = () => {
        fetch(healthUrl)
            .then((r) => {
                if (!r.ok) console.warn(`[KeepAlive] Health ping returned ${r.status}`);
            })
            .catch((err) => console.warn('[KeepAlive] Ping failed:', err.message));
    };

    setTimeout(ping, 10000);
    setInterval(ping, 4 * 60 * 1000);
}

function startServer(clientOrGetter) {
    const app = express();
    const getClient = typeof clientOrGetter === 'function' ? clientOrGetter : () => clientOrGetter;

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(express.static('public'));
    app.use(express.static(path.join(__dirname, 'views')));
    app.use(express.static(path.join(__dirname, 'views/public')));
    app.use('/public', express.static(path.join(__dirname, 'views/public')));

    app.use('/api', (req, res, next) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        if (req.method === 'OPTIONS') {
            return res.sendStatus(204);
        }
        next();
    });

    app.use('/', createRoutes(getClient));

    const PORT = process.env.PORT || 3000;
    const server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`Web server running on port ${PORT}`);
    });

    startKeepAlive();

    return { app, server };
}

module.exports = { startServer, setupServer: startServer };
