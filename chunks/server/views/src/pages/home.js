const { Nav } = require('../components/nav');
const { Hero } = require('../components/hero');
const { StatCard, FeatureCard, DetailCard, DetailRow } = require('../components/cards');
const { SkeletonStat, SkeletonHero, SkeletonCard } = require('../components/skeleton');

async function HomePage(data = {}) {
    const {
        status = 'connecting',
        statusText = 'Connecting',
        botName = 'The Lines Bot',
        presenceStatus = 'Idle',
        presenceNote = 'Vibing to the beats 🎧🎶',
        description = 'Multi-purpose automation, 24/7 radio streaming & music submission portal for The Lines network.',
        discordStatus = 'Starting',
        stats = {},
        worker = {},
        architecture = {},
        lastUpdated = 'Just now'
    } = data;

    const membersIcon = `<svg class="w-4 h-4 text-zinc-600" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
    </svg>`;

    const latencyIcon = `<svg class="w-4 h-4 text-zinc-600" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
    </svg>`;

    const uptimeIcon = `<svg class="w-4 h-4 text-zinc-600" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
    </svg>`;

    const memoryIcon = `<svg class="w-4 h-4 text-zinc-600" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect>
        <rect x="9" y="9" width="6" height="6"></rect>
        <line x1="9" y1="1" x2="9" y2="4"></line>
        <line x1="15" y1="1" x2="15" y2="4"></line>
        <line x1="9" y1="20" x2="9" y2="23"></line>
        <line x1="15" y1="20" x2="15" y2="23"></line>
        <line x1="20" y1="9" x2="23" y2="9"></line>
        <line x1="20" y1="14" x2="23" y2="14"></line>
        <line x1="1" y1="9" x2="4" y2="9"></line>
        <line x1="1" y1="14" x2="4" y2="14"></line>
    </svg>`;

    const monitorIcon = `<svg class="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
        <line x1="8" y1="21" x2="16" y2="21"></line>
        <line x1="12" y1="17" x2="12" y2="21"></line>
    </svg>`;

    const infoIcon = `<svg class="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="16" x2="12" y2="12"></line>
        <line x1="12" y1="8" x2="12.01" y2="8"></line>
    </svg>`;

    const starIcon = `<svg class="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>`;

    const musicIcon = `<svg class="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 18V5l12-2v13"></path>
        <circle cx="6" cy="18" r="3"></circle>
        <circle cx="18" cy="16" r="3"></circle>
    </svg>`;

    const micIcon = `<svg class="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
        <line x1="12" y1="19" x2="12" y2="23"></line>
        <line x1="8" y1="23" x2="16" y2="23"></line>
    </svg>`;

    const emailIcon = `<svg class="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
        <polyline points="22,6 12,13 2,6"></polyline>
    </svg>`;

    const folderIcon = `<svg class="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
    </svg>`;

    const clockIcon = `<svg class="w-3 h-3 text-zinc-700" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
    </svg>`;

    const isLoading = status === 'connecting' || discordStatus === 'Starting';

    return `
    ${Nav({ status, statusText })}

    <main class="max-w-5xl mx-auto px-5 py-6 flex-grow w-full space-y-5">

        ${isLoading ? SkeletonHero() : Hero({ botName, presenceStatus, presenceNote, description, discordStatus })}

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            ${isLoading ? SkeletonStat(1) : StatCard({ 
                label: 'Members', 
                value: stats.members || '--', 
                subtext: `<span>Reach</span><span id="guilds-count-value" class="text-zinc-400">${stats.guilds || 'Community Guild'}</span>`,
                icon: membersIcon,
                delay: 1
            })}
            ${isLoading ? SkeletonStat(2) : StatCard({ 
                label: 'Latency', 
                value: stats.ping ? `${stats.ping} ms` : '-- ms', 
                subtext: `<span id="ping-status" class="text-zinc-600">${stats.pingStatus || 'Measuring...'}</span><span class="text-zinc-700">WebSocket</span>`,
                icon: latencyIcon,
                delay: 2
            })}
            ${isLoading ? SkeletonStat(3) : StatCard({ 
                label: 'Uptime', 
                value: stats.uptime || '0s', 
                subtext: 'Continuous runtime',
                icon: uptimeIcon,
                delay: 3
            })}
            ${isLoading ? SkeletonStat(4) : StatCard({ 
                label: 'Memory', 
                value: stats.memory || '-- MB', 
                subtext: 'Heap / Resident Set',
                icon: memoryIcon,
                delay: 4
            })}
        </div>

        ${isLoading ? SkeletonCard({ height: 'h-auto', className: 'p-5 space-y-4' }) : DetailCard({
            title: 'Worker Thread',
            subtitle: 'Background YouTube monitor',
            delay: 2,
            children: {
                header: monitorIcon,
                content: `
                    <div class="flex items-center justify-between">
                        <span id="worker-status-chip" class="status-chip ${worker.status === 'running' ? 'status-chip--emerald' : 'status-chip--amber'} whitespace-nowrap">${worker.status || 'Stopped'}</span>
                    </div>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div class="card-surface stat-card rounded-lg p-3">
                            <span class="stat-label">Uptime</span>
                            <div id="worker-uptime" class="text-base font-semibold text-white mt-1.5">${worker.uptime || '--'}</div>
                        </div>
                        <div class="card-surface stat-card rounded-lg p-3">
                            <span class="stat-label">Channels</span>
                            <div id="worker-channels" class="text-base font-semibold text-white mt-1.5">${worker.channels || '--'}</div>
                        </div>
                        <div class="card-surface stat-card rounded-lg p-3">
                            <span class="stat-label">Checks</span>
                            <div id="worker-checks" class="text-base font-semibold text-white mt-1.5">${worker.checks || '--'}</div>
                        </div>
                        <div class="card-surface stat-card rounded-lg p-3">
                            <span class="stat-label">Drops</span>
                            <div id="worker-drops" class="text-base font-semibold text-white mt-1.5">${worker.drops || '--'}</div>
                        </div>
                    </div>

                    <div class="space-y-1.5 text-xs">
                        ${DetailRow({ label: 'Status', value: worker.statusText || '--' })}
                        ${DetailRow({ label: 'Database', value: worker.db || '--' })}
                        ${DetailRow({ label: 'Poll Interval', value: worker.pollInterval || '--', valueClass: 'font-mono text-zinc-400' })}
                        ${DetailRow({ label: 'Memory (Heap / RSS)', value: worker.memory || '--', valueClass: 'font-mono text-zinc-400' })}
                        ${DetailRow({ label: 'Restarts', value: worker.restarts || '--', valueClass: 'font-mono text-zinc-400' })}
                        ${DetailRow({ label: 'Last Heartbeat', value: worker.lastHeartbeat || '--', valueClass: 'font-mono text-zinc-400' })}
                        ${DetailRow({ label: 'Last Check', value: worker.lastCheck || '--', valueClass: 'font-mono text-zinc-400' })}
                    </div>
                `
            }
        })}

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            ${isLoading ? SkeletonCard({ height: 'h-auto', className: 'p-5 space-y-4' }) : DetailCard({
                title: 'Architecture',
                subtitle: 'Stack & environment',
                delay: 2,
                children: {
                    header: infoIcon,
                    content: `
                        <div class="space-y-1.5 text-xs">
                            ${DetailRow({ label: 'Developer', value: architecture.developer || 'Jhon', valueClass: 'font-medium text-white' })}
                            ${DetailRow({ label: 'IDE', value: architecture.ide || 'Visual Studio Code' })}
                            ${DetailRow({ label: 'Node.js', value: architecture.nodeVersion || 'v18+', valueClass: 'font-mono text-zinc-400' })}
                            ${DetailRow({ label: 'Discord.js', value: architecture.discordjsVersion || 'v14', valueClass: 'font-mono text-zinc-400' })}
                            ${DetailRow({ 
                                label: 'Presence Status', 
                                value: `<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full ${presenceStatus === 'online' ? 'bg-emerald-400' : presenceStatus === 'idle' ? 'bg-amber-400' : 'bg-zinc-400'}"></span><span>${presenceStatus}</span></span>`,
                                valueClass: 'font-medium text-amber-400'
                            })}
                            ${DetailRow({ label: 'Status Note', value: presenceNote || '--', valueClass: 'font-medium text-zinc-300 truncate max-w-[180px] sm:max-w-[220px]' })}
                            ${DetailRow({ label: 'Database', value: 'MongoDB' })}
                            ${DetailRow({ label: 'Email API', value: 'Brevo v3' })}
                        </div>
                    `
                }
            })}

            ${isLoading ? SkeletonCard({ height: 'h-auto', className: 'p-5 flex flex-col justify-between space-y-4' }) : `
            <div class="lg:col-span-2 card-surface rounded-xl p-5 flex flex-col justify-between space-y-4 animate-in animate-in-delay-3">
                <div>
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center gap-2.5">
                            ${starIcon}
                            <div>
                                <h3 class="text-sm font-medium text-white">Core Modules</h3>
                                <p class="text-xs text-zinc-600">Systems running 24/7</p>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        ${FeatureCard({
                            icon: musicIcon,
                            title: 'Song Submissions',
                            description: '7-step modal submission workflow with curator review panel and YouTube release routing.'
                        })}
                        ${FeatureCard({
                            icon: micIcon,
                            title: '24/7 Voice Radio',
                            description: 'High-fidelity audio playback with continuous looping in dedicated voice channels.'
                        })}
                        ${FeatureCard({
                            icon: emailIcon,
                            title: 'Email Notifications',
                            description: 'Automated artist status emails via Brevo upon submission review completion.'
                        })}
                        ${FeatureCard({
                            icon: folderIcon,
                            title: 'Channel Router',
                            description: 'Personalized sidebar visibility with persistent MongoDB preference storage.'
                        })}
                    </div>
                </div>

                <div class="pt-3 border-t border-zinc-800/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-600">
                    <div class="flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>Auto-syncing Discord Gateway metrics</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${clockIcon}
                        <span>Last updated: <span id="last-updated" class="font-mono text-zinc-400">${lastUpdated}</span></span>
                    </div>
                </div>
            </div>
            `}
        </div>
    </main>

    <footer class="border-t border-zinc-800/50 py-4 text-center text-xs text-zinc-700">
        <p>&copy; The Lines Network &middot; Built by Jhon</p>
    </footer>`;
}

module.exports = { HomePage };
