function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getSubmissionEmailTemplate({
    songName = 'Your Track',
    artistName = 'Artist',
    status = 'approved',
    reason = '',
    toName = 'Artist',
    uploadChannel = '',
    songType = 'Original',
    reviewer = 'The Lines Team'
} = {}) {
    const isApproved = status.toLowerCase() === 'approved';
    const statusText = isApproved ? 'APPROVED' : 'DISAPPROVED';
    const statusColor = isApproved ? '#10b981' : '#ef4444';
    const statusBg = isApproved ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)';
    
    const subject = isApproved
        ? `🎉 Submission Approved: "${songName}" by ${artistName} - The Lines`
        : `Update on your music submission: "${songName}" - The Lines`;

    const headline = isApproved
        ? 'Your Song Submission Has Been Approved 🎉'
        : 'Update on Your Music Submission';

    const greetingName = escapeHtml(toName);
    const safeSong = escapeHtml(songName);
    const safeArtist = escapeHtml(artistName);
    const safeReviewer = escapeHtml(reviewer);
    const safeUploadChannel = escapeHtml(uploadChannel);
    const safeSongType = escapeHtml(songType);
    const safeReason = escapeHtml(reason);

    const mainMessage = isApproved
        ? `We are pleased to inform you that your song submission <strong>"${safeSong}"</strong> by <strong>${safeArtist}</strong> has been reviewed and <span style="color: #10b981; font-weight: bold;">APPROVED</span> by our moderation team.`
        : `Thank you for submitting your song <strong>"${safeSong}"</strong> by <strong>${safeArtist}</strong> to The Lines. After review, our team has decided <span style="color: #ef4444; font-weight: bold;">not to approve</span> this submission at this time.`;

    const subMessage = isApproved
        ? `Your track is now queued for upload. If you have any further questions or extra details to provide, feel free to reply directly to this email or reach out to us on Discord.`
        : `We receive many submissions and adhere to specific release standards. Please feel welcome to submit future projects!`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0; -webkit-font-smoothing: antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #0f1117; padding: 35px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #171a23; border-radius: 12px; overflow: hidden; border: 1px solid #282d3b; box-shadow: 0 8px 24px rgba(0,0,0,0.45);">
                    
                    <tr>
                        <td style="padding: 24px 32px; background-color: #13151d; border-bottom: 1px solid #282d3b;">
                            <div style="font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: 1.5px; text-transform: uppercase;">
                                THE LINES
                            </div>
                            <div style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-top: 3px;">
                                Music Submission Notification
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 30px 32px 25px 32px;">
                            <div style="background-color: #1e2230; border-radius: 8px; padding: 18px 20px; border-left: 4px solid ${statusColor}; margin-bottom: 24px;">
                                <div style="font-size: 18px; color: #ffffff; font-weight: 700; margin-bottom: 6px;">
                                    ${headline}
                                </div>
                                <span style="display: inline-block; padding: 3px 12px; font-size: 12px; font-weight: 700; border-radius: 16px; background-color: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusColor}; letter-spacing: 0.8px;">
                                    ${statusText}
                                </span>
                            </div>

                            <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1; margin-top: 0;">
                                Hello <strong>${greetingName}</strong>,
                            </p>
                            <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">
                                ${mainMessage}
                            </p>

                            ${!isApproved && safeReason ? `
                            <div style="margin: 22px 0; background-color: #20171d; border-radius: 8px; border: 1px solid #4a1d24; border-left: 4px solid #ef4444; padding: 16px 20px;">
                                <div style="color: #ef4444; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
                                    Reason for Disapproval
                                </div>
                                <div style="color: #f1f5f9; font-size: 14px; line-height: 1.5;">
                                    ${safeReason}
                                </div>
                            </div>
                            ` : ''}

                            <p style="font-size: 14px; line-height: 1.6; color: #94a3b8;">
                                ${subMessage}
                            </p>

                            <div style="margin: 26px 0 16px 0; background-color: #1b1e2a; border-radius: 8px; border: 1px solid #282d3b; overflow: hidden;">
                                <div style="background-color: #222635; padding: 10px 16px; border-bottom: 1px solid #282d3b;">
                                    <strong style="font-size: 13px; color: #f8fafc; text-transform: uppercase; letter-spacing: 0.8px;">Submission Summary</strong>
                                </div>
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="padding: 12px 16px; font-size: 14px;">
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8; width: 40%;">Song Name:</td>
                                        <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safeSong}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8;">Main Artist:</td>
                                        <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safeArtist}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8;">Type:</td>
                                        <td style="padding: 6px 0; color: #cbd5e1;">${safeSongType}</td>
                                    </tr>
                                    ${safeUploadChannel ? `
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8;">Upload Channel:</td>
                                        <td style="padding: 6px 0; color: #cbd5e1;">${safeUploadChannel}</td>
                                    </tr>` : ''}
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8;">Reviewed By:</td>
                                        <td style="padding: 6px 0; color: #cbd5e1;">${safeReviewer}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 6px 0; color: #94a3b8;">Decision:</td>
                                        <td style="padding: 6px 0; color: ${statusColor}; font-weight: 700;">${statusText}</td>
                                    </tr>
                                </table>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 0 32px;">
                            <hr style="border: 0; border-top: 1px solid #252a37; margin: 0;" />
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 22px 32px 26px 32px; text-align: center;">
                            <p style="margin: 0 0 6px 0; font-size: 13px; color: #94a3b8;">
                                Contact support: <a href="mailto:thelinesmoderator@gmail.com" style="color: #38bdf8; text-decoration: none;">thelinesmoderator@gmail.com</a>
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #64748b;">
                                &copy; The Lines. All rights reserved.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

    return { subject, html };
}

module.exports = {
    getSubmissionEmailTemplate
};
