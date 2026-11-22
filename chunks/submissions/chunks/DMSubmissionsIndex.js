const { setupDMSubmissions } = require('./DMSubmissionsSetup');
const { sendDMPrompt, createDMSubmissionEmbed, createDMSubmissionRow } = require('./DMSubmissionsUI');
const { checkUserInServer, getServerInviteLink } = require('./DMSubmissionsHelpers');
const { convinceUserToJoinServer } = require('./DMSubmissionsConvince');

module.exports = {
    setupDMSubmissions,
    setupDMMusicSubmission: setupDMSubmissions,
    sendDMPrompt,
    createDMSubmissionEmbed,
    createDMSubmissionRow,
    checkUserInServer,
    getServerInviteLink,
    convinceUserToJoinServer
};
