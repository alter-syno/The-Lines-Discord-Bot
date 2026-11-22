const { setupBotPresence, getBotPresence } = require('./PresenceSetup');
const { updateBotPresence } = require('./PresenceLogic');
const { getCurrentHour } = require('./PresenceHelpers');
const { RANDOM_ENTERTAINING_STATUSES } = require('./PresenceConstants');

module.exports = {
    setupBotPresence,
    setupPresence: setupBotPresence,
    updateBotPresence,
    getBotPresence,
    getCurrentHour,
    RANDOM_ENTERTAINING_STATUSES
};
