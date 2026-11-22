const { getBotPresence } = require('../../bot/presence');

let getClient;

function setGetClient(fn) {
    getClient = fn;
}

function getApiPresence(req, res) {
    const client = typeof getClient === 'function' ? getClient() : getClient;
    res.status(200).json({
        status: 'ok',
        presence: getBotPresence(client)
    });
}

module.exports = { getApiPresence, setGetClient };
