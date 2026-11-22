const { getSubmissionEmailTemplate } = require('./EmailTemplate');
const { EMAIL_API } = require('../api/api');

const BREVO_API_KEY = EMAIL_API.BREVO_API_KEY;
const SENDER_NAME = process.env.BREVO_SENDER_NAME || EMAIL_API.DEFAULT_SENDER_NAME;
const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || EMAIL_API.DEFAULT_SENDER_EMAIL;
const BREVO_API_URL = EMAIL_API.BREVO_BASE;

async function sendSubmissionEmail({
    toEmail,
    toName = 'Artist',
    songName,
    artistName,
    status = 'approved',
    reason = '',
    uploadChannel = '',
    songType = 'Original',
    reviewer = 'The Lines Team'
}) {
    if (!toEmail) {
        console.warn('[Brevo] No recipient email specified. Skipping email dispatch.');
        return { success: false, error: 'Recipient email is missing' };
    }

    const { subject, html } = getSubmissionEmailTemplate({
        songName,
        artistName,
        status,
        reason,
        toName,
        uploadChannel,
        songType,
        reviewer
    });

    const payload = {
        sender: {
            name: SENDER_NAME,
            email: SENDER_EMAIL
        },
        to: [
            {
                email: toEmail.trim(),
                name: toName || toEmail
            }
        ],
        subject: subject,
        htmlContent: html
    };

    try {
        const response = await fetch(EMAIL_API.BREVO_BASE, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'api-key': BREVO_API_KEY,
                'content-type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorDetails = await response.json().catch(() => ({ statusText: response.statusText }));
            console.error(`[Brevo] Failed to send email to ${toEmail}. Status: ${response.status}`, errorDetails);
            return {
                success: false,
                status: response.status,
                error: errorDetails
            };
        }

        const data = await response.json().catch(() => ({}));
        console.log(`[Brevo] Email successfully sent to ${toEmail}. Message ID: ${data.messageId || 'N/A'}`);
        return {
            success: true,
            messageId: data.messageId,
            data
        };
    } catch (err) {
        console.error('[Brevo] Network/runtime error while sending email:', err);
        return {
            success: false,
            error: err.message
        };
    }
}

async function sendApprovalEmail(params) {
    return sendSubmissionEmail({ ...params, status: 'approved' });
}

async function sendDisapprovalEmail(params) {
    return sendSubmissionEmail({ ...params, status: 'disapproved' });
}

module.exports = {
    sendSubmissionEmail,
    sendApprovalEmail,
    sendDisapprovalEmail,
    BREVO_API_KEY,
    SENDER_NAME,
    SENDER_EMAIL
};
