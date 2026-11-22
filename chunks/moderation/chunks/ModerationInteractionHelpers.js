const { MessageFlags, SESSION_EXPIRED_TEXT } = require('./ModerationConstants');

async function fastInteractionCallback(interaction, payload) {
    const res = await fetch(
        `https://discord.com/api/v10/interactions/${interaction.id}/${interaction.token}/callback`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }
    );
    if (res.ok || res.status === 204) return true;
    if (res.status === 404) return false;
    throw new Error(`HTTP ${res.status}`);
}

async function fastDeferEphemeral(interaction) {
    if (interaction.deferred || interaction.replied) return true;
    try {
        const ok = await fastInteractionCallback(interaction, {
            type: 5,
            data: { flags: MessageFlags.Ephemeral }
        });
        if (ok) {
            interaction.deferred = true;
            interaction.ephemeral = true;
            return true;
        }
    } catch (err) {
        console.warn('[Moderation] Fast ephemeral ACK failed:', err.message);
    }
    try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        return true;
    } catch (err) {
        if (err.code === 10062 || err.status === 404) {
            console.warn('[Moderation] Interaction expired before ACK (10062).');
            return false;
        }
        console.warn('[Moderation] deferReply failed:', err.message);
        return false;
    }
}

async function ackComponent(interaction) {
    if (interaction.deferred || interaction.replied) return true;
    try {
        const ok = await fastInteractionCallback(interaction, { type: 6 });
        if (ok) {
            interaction.deferred = true;
            return true;
        }
    } catch (err) {
        if (!String(err.message).includes('HTTP')) {
            console.warn('[Moderation] Fast component ACK failed:', err.message);
        }
    }
    try {
        await interaction.deferUpdate();
        return true;
    } catch (err) {
        if (err.code === 10062 || err.status === 404) {
            console.warn('[Moderation] Interaction expired before ACK (10062).');
        } else {
            console.warn('[Moderation] deferUpdate failed:', err.message);
        }
        return interaction.deferred || interaction.replied;
    }
}

async function replyExpired(interaction) {
    const payload = {
        content: SESSION_EXPIRED_TEXT,
        embeds: [],
        components: []
    };
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(payload);
            return;
        }
        if (interaction.isMessageComponent()) {
            await interaction.update(payload);
            return;
        }
        await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
    } catch {
        await interaction.followUp({ content: SESSION_EXPIRED_TEXT, flags: MessageFlags.Ephemeral }).catch(() => { });
    }
}

module.exports = {
    fastDeferEphemeral,
    ackComponent,
    replyExpired
};
