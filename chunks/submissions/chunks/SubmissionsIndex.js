const { setupSubmissions } = require('./SubmissionsSetup');
const { createTicketEmbed, createTicketRow } = require('./SubmissionsViewBuilders');
const { submitForReview } = require('./SubmissionsReview');
const { UPLOAD_CHANNELS, CHANNEL_OWNER_MAP } = require('./SubmissionsConstants');

module.exports = {
    setupSubmissions,
    createTicketEmbed,
    createTicketRow,
    submitForReview,
    UPLOAD_CHANNELS,
    CHANNEL_OWNER_MAP
};
