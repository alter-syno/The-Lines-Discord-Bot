function Nav({ status = 'connecting', statusText = 'Connecting' }) {
    const statusColors = {
        online: 'bg-emerald-400',
        idle: 'bg-amber-400',
        dnd: 'bg-red-400',
        offline: 'bg-zinc-500',
        connecting: 'bg-amber-400'
    };

    const statusColor = statusColors[status] || statusColors.connecting;
    const textColor = status === 'online' ? 'text-emerald-400' : 
                      status === 'dnd' ? 'text-red-400' : 
                      status === 'offline' ? 'text-zinc-400' : 'text-amber-400';

    return `
    <header class="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-50">
        <div class="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
                <div class="w-7 h-7 rounded-md overflow-hidden flex-shrink-0">
                    <img src="/TL-Logo-YT.jpg" alt="Logo" class="w-full h-full object-cover protected-image no-save pointer-events-none select-none" draggable="false" oncontextmenu="return false;">
                </div>
                <span class="text-sm font-semibold text-zinc-100 tracking-tight">The Lines</span>
            </div>

            <div class="flex items-center gap-3">
                <div class="flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800">
                    <span id="status-dot" class="w-1.5 h-1.5 rounded-full ${statusColor}"></span>
                    <span id="status-text" class="text-xs ${textColor} font-medium">${statusText}</span>
                </div>
                <button id="refresh-btn" class="p-1.5 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors" title="Refresh">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="23 4 23 10 17 10"></polyline>
                        <polyline points="1 20 1 14 7 14"></polyline>
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                    </svg>
                </button>
            </div>
        </div>
    </header>`;
}

module.exports = { Nav };
