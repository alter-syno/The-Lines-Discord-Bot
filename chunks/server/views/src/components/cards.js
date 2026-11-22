function StatCard({ label, value, subtext, icon, delay = 0 }) {
    const delayClass = delay > 0 ? `animate-in-delay-${delay}` : 'animate-in';
    
    return `
    <div class="card-surface stat-card rounded-lg p-4 ${delayClass}">
        <div class="flex items-center justify-between mb-2.5">
            <span class="stat-label">${label}</span>
            ${icon}
        </div>
        <div class="text-xl font-semibold text-white">${value}</div>
        ${subtext ? `
        <div class="mt-2.5 pt-2.5 border-t border-zinc-800/60 flex items-center justify-between text-xs text-zinc-600">
            ${subtext}
        </div>` : ''}
    </div>`;
}

function FeatureCard({ icon, title, description }) {
    return `
    <div class="feature-card">
        <div class="flex items-center gap-2 mb-1.5">
            ${icon}
            <span class="text-sm font-medium text-white">${title}</span>
        </div>
        <p class="text-xs text-zinc-500 leading-relaxed">
            ${description}
        </p>
    </div>`;
}

function DetailCard({ title, subtitle, children, delay = 0 }) {
    const delayClass = delay > 0 ? `animate-in-delay-${delay}` : 'animate-in';
    
    return `
    <div class="card-surface rounded-xl p-5 space-y-4 ${delayClass}">
        <div class="flex items-center gap-2.5">
            ${children.header}
            <div>
                <h3 class="text-sm font-medium text-white">${title}</h3>
                <p class="text-xs text-zinc-600">${subtitle}</p>
            </div>
        </div>
        ${children.content}
    </div>`;
}

function DetailRow({ label, value, valueClass = 'font-medium text-zinc-300' }) {
    return `
    <div class="detail-row">
        <span class="text-zinc-500">${label}</span>
        <span class="${valueClass}">${value}</span>
    </div>`;
}

module.exports = { StatCard, FeatureCard, DetailCard, DetailRow };
