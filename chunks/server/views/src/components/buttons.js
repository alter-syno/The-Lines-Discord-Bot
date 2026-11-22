function RefreshButton({ onClick = '' }) {
    return `
    <button id="refresh-btn" class="p-1.5 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors" title="Refresh" ${onClick}>
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
        </svg>
    </button>`;
}

function StatusChip({ status = 'Starting', variant = 'amber' }) {
    const variantClass = variant === 'emerald' ? 'status-chip--emerald' :
                         variant === 'red' ? 'status-chip--red' :
                         'status-chip--amber';
    
    return `
    <span class="status-chip ${variantClass} whitespace-nowrap">
        ${status}
    </span>`;
}

function IconButton({ icon, onClick = '', title = '', className = '' }) {
    return `
    <button class="p-1.5 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors ${className}" title="${title}" ${onClick}>
        ${icon}
    </button>`;
}

module.exports = { RefreshButton, StatusChip, IconButton };
