const { Submission, getReviewedSubmissions, SUBMISSION_LOG_CHANNEL_ID, COLOR_HUB, isRefreshing } = require('./SubmissionLogConstants');
const { buildHubEmbed, buildHubControlRow, buildSubmissionEmbed } = require('./SubmissionLogViewBuilders');

async function clearLogChannel(channel) {
    try {
        let attempts = 0;
        while (attempts < 3) {
            attempts++;
            const messages = await channel.messages.fetch({ limit: 100 }).catch(() => null);
            if (!messages || messages.size === 0) break;

            const now = Date.now();
            const twoWeeks = 14 * 24 * 60 * 60 * 1000;
            const youngMessages = [];
            const oldMessages = [];

            for (const [, msg] of messages) {
                if (msg.author.id === channel.client.user.id || msg.content.startsWith('/')) {
                    if (now - msg.createdTimestamp < twoWeeks) {
                        youngMessages.push(msg);
                    } else {
                        oldMessages.push(msg);
                    }
                }
            }

            if (youngMessages.length === 0 && oldMessages.length === 0) {
                break;
            }

            if (youngMessages.length >= 2) {
                await channel.bulkDelete(youngMessages).catch(async () => {
                    for (const m of youngMessages) {
                        await m.delete().catch(() => null);
                    }
                });
            } else if (youngMessages.length === 1) {
                await youngMessages[0].delete().catch(() => null);
            }

            for (const m of oldMessages) {
                await m.delete().catch(() => null);
            }

            if (messages.size < 5) break;
        }
    } catch (err) {
        console.warn('[SubmissionLog] Channel purge warning:', err.message);
    }
}

async function postSubmissionLog(channel, filterStatus, triggeredBy) {
    if (isRefreshing) {
        console.log('[SubmissionLog] Refresh already in progress, skipping duplicate call.');
        return;
    }

    isRefreshing = true;

    try {
        const [totalApproved, totalDisapproved, totalPending, submissions] = await Promise.all([
            Submission.countDocuments({ status: 'approved' }),
            Submission.countDocuments({ status: 'disapproved' }),
            Submission.countDocuments({ status: 'pending' }),
            getReviewedSubmissions({
                status: filterStatus || undefined,
                limit: 50
            })
        ]);

        await clearLogChannel(channel);

        const hubEmbed = buildHubEmbed({
            totalApproved,
            totalDisapproved,
            totalPending,
            filterStatus,
            resultCount: submissions.length,
            triggeredBy
        });
        const controlRow = buildHubControlRow(filterStatus);

        await channel.send({ embeds: [hubEmbed], components: [controlRow] });

        if (submissions.length === 0) {
            const emptyEmbed = new EmbedBuilder()
                .setColor(COLOR_HUB)
                .setDescription(
                    `📭 **No matching records found.**\n` +
                    `There are currently no **${filterStatus || 'reviewed'}** submissions stored in the database.`
                );
            await channel.send({ embeds: [emptyEmbed] });
        } else {
            for (let i = 0; i < submissions.length; i += 5) {
                const batch = submissions.slice(i, i + 5);
                const embeds = batch.map(buildSubmissionEmbed);
                await channel.send({ embeds });
            }
        }

        console.log(`[SubmissionLog] Successfully rendered 1 Hub + ${submissions.length} submission cards for filter: ${filterStatus || 'all'}`);
    } catch (error) {
        console.error('[SubmissionLog] Error rendering submission log:', error);
    } finally {
        isRefreshing = false;
    }
}

module.exports = {
    postSubmissionLog
};
