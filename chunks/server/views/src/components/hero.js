function Hero({ 
    botName = 'The Lines Bot',
    presenceStatus = 'Idle',
    presenceNote = 'Vibing to the beats 🎧🎶',
    description = 'Multi-purpose automation, 24/7 radio streaming & music submission portal for The Lines network.',
    discordStatus = 'Starting'
}) {
    const presenceColors = {
        online: 'bg-emerald-400 text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
        idle: 'bg-amber-400 text-amber-400 border-amber-500/20 bg-amber-500/10',
        dnd: 'bg-red-400 text-red-400 border-red-500/20 bg-red-500/10',
        offline: 'bg-zinc-400 text-zinc-400 border-zinc-500/20 bg-zinc-500/10'
    };

    const presenceColor = presenceColors[presenceStatus] || presenceColors.idle;
    const avatarColor = presenceColors[presenceStatus]?.split(' ')[0] || 'bg-amber-400';

    const statusChipClass = discordStatus === 'Online' ? 'status-chip--emerald' :
                            discordStatus === 'Offline' ? 'status-chip--red' :
                            'status-chip--amber';

    return `
    <div class="card-surface rounded-xl overflow-hidden animate-in">
        <div class="h-32 sm:h-40 w-full relative overflow-hidden select-none">
            <img src="/TL-Banner-YT.jpg" alt="Banner" class="w-full h-full object-cover protected-image no-save pointer-events-none select-none" draggable="false" oncontextmenu="return false;">
            <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent"></div>
        </div>

        <div class="px-5 pb-5 relative flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-10 sm:-mt-12">
            <div class="flex flex-col sm:flex-row items-center sm:items-end gap-3.5 text-center sm:text-left">
                <div class="relative flex-shrink-0">
                    <div id="hero-avatar" class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 border-zinc-950 bg-zinc-900">
                        <img src="/TL-Logo-YT.jpg" alt="Bot Logo" class="w-full h-full object-cover protected-image no-save pointer-events-none select-none" draggable="false" oncontextmenu="return false;">
                    </div>
                    <span id="avatar-presence-indicator" class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-zinc-950 ${avatarColor} z-10 transition-colors" title="Status: ${presenceStatus}"></span>
                </div>
                <div class="space-y-1 pb-0.5">
                    <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h2 id="bot-title-tag" class="text-lg font-semibold text-white">${botName}</h2>
                        <span id="bot-presence-pill" class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${presenceColor} transition-colors">
                            <span id="bot-presence-dot" class="w-1.5 h-1.5 rounded-full ${avatarColor}"></span>
                            <span id="bot-presence-status">${presenceStatus}</span>
                        </span>
                    </div>
                    <div id="bot-presence-note-container" class="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-zinc-300">
                        <span class="text-amber-400 text-xs">💬</span>
                        <span id="bot-presence-text" class="italic truncate max-w-xs sm:max-w-md text-zinc-300">${presenceNote}</span>
                    </div>
                    <p id="hero-desc" class="text-xs text-zinc-500 max-w-md leading-relaxed">
                        ${description}
                    </p>
                </div>
            </div>

            <span id="discord-status" class="status-chip ${statusChipClass} whitespace-nowrap">
                ${discordStatus}
            </span>
        </div>
    </div>`;
}

module.exports = { Hero };
