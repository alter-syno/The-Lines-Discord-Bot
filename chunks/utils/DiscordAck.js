const { MessageFlags } = require('discord.js');

const EPHEMERAL = MessageFlags.Ephemeral;

function isUnknownInteraction(err) {
    return err?.code === 10062 || err?.status === 404;
}

async function rawCallback(interaction, payload) {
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

async function deferEphemeral(interaction) {
    if (interaction.deferred || interaction.replied) return true;
    try {
        const ok = await rawCallback(interaction, {
            type: 5,
            data: { flags: EPHEMERAL }
        });
        if (ok) {
            interaction.deferred = true;
            interaction.ephemeral = true;
            return true;
        }
    } catch (err) {
        console.warn('[Interaction] Fast ephemeral ACK failed:', err.message);
    }
    try {
        await interaction.deferReply({ flags: EPHEMERAL });
        return true;
    } catch (err) {
        if (isUnknownInteraction(err)) {
            console.warn('[Interaction] Expired before ephemeral ACK (10062).');
            return false;
        }
        console.warn('[Interaction] deferReply failed:', err.message);
        return false;
    }
}

async function deferPublic(interaction) {
    if (interaction.deferred || interaction.replied) return true;
    try {
        const ok = await rawCallback(interaction, { type: 5 });
        if (ok) {
            interaction.deferred = true;
            return true;
        }
    } catch (err) {
        console.warn('[Interaction] Fast public ACK failed:', err.message);
    }
    try {
        await interaction.deferReply();
        return true;
    } catch (err) {
        if (isUnknownInteraction(err)) {
            console.warn('[Interaction] Expired before public ACK (10062).');
            return false;
        }
        console.warn('[Interaction] deferReply failed:', err.message);
        return false;
    }
}

async function deferUpdate(interaction) {
    if (interaction.deferred || interaction.replied) return true;
    try {
        const ok = await rawCallback(interaction, { type: 6 });
        if (ok) {
            interaction.deferred = true;
            return true;
        }
    } catch (err) {
        if (!String(err.message || '').includes('HTTP')) {
            console.warn('[Interaction] Fast component ACK failed:', err.message);
        }
    }
    try {
        await interaction.deferUpdate();
        return true;
    } catch (err) {
        if (isUnknownInteraction(err)) {
            console.warn('[Interaction] Expired before component ACK (10062).');
            return false;
        }
        console.warn('[Interaction] deferUpdate failed:', err.message);
        return interaction.deferred || interaction.replied;
    }
}

function withEphemeralFlags(payload = {}) {
    const data = { ...payload };
    if (data.ephemeral) {
        delete data.ephemeral;
        data.flags = (data.flags || 0) | EPHEMERAL;
    }
    return data;
}

async function safeReply(interaction, payload) {
    const data = withEphemeralFlags(payload);
    try {
        if (interaction.deferred || interaction.replied) {
            return await interaction.followUp({ ...data, flags: data.flags ?? EPHEMERAL });
        }
        return await interaction.reply(data);
    } catch (err) {
        if (isUnknownInteraction(err)) return null;
        console.warn('[Interaction] reply failed:', err.message);
        return null;
    }
}

async function safeUpdate(interaction, payload) {
    try {
        if (interaction.deferred || interaction.replied) {
            return await interaction.editReply(payload);
        }
        return await interaction.update(payload);
    } catch (err) {
        if (isUnknownInteraction(err)) return null;
        console.warn('[Interaction] update failed:', err.message);
        return null;
    }
}

async function safeFollowUp(interaction, payload) {
    const data = withEphemeralFlags(payload);
    try {
        return await interaction.followUp(data);
    } catch (err) {
        if (isUnknownInteraction(err)) return null;
        console.warn('[Interaction] followUp failed:', err.message);
        return null;
    }
}

module.exports = {
    EPHEMERAL,
    isUnknownInteraction,
    deferEphemeral,
    deferPublic,
    deferUpdate,
    safeReply,
    safeUpdate,
    safeFollowUp,
    withEphemeralFlags
};
