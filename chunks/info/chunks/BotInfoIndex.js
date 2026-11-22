const { setupBotInfo } = require('./BotInfoSetup');
const { isWhoAreYouQuery } = require('./BotInfoHelpers');
const {
    buildBotInfoOverviewView,
    buildBotInfoTechView,
    buildBotInfoFeaturesView,
    buildBotInfoStatsView
} = require('./BotInfoViewBuilders');
const { ALLOWED_INFO_CHANNELS } = require('./BotInfoConstants');

module.exports = {
    setupBotInfo,
    isWhoAreYouQuery,
    buildBotInfoOverviewView,
    buildBotInfoTechView,
    buildBotInfoFeaturesView,
    buildBotInfoStatsView,
    ALLOWED_INFO_CHANNELS
};
