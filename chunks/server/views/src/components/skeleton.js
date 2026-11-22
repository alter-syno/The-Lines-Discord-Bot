function SkeletonCard({ height = 'h-20', className = '' }) {
    return `
    <div class="card-surface rounded-lg ${height} ${className}">
        <div class="animate-pulse flex space-x-4 h-full">
            <div class="flex-1 space-y-4 py-4">
                <div class="h-4 bg-zinc-800 rounded w-3/4"></div>
                <div class="space-y-2">
                    <div class="h-4 bg-zinc-800 rounded"></div>
                    <div class="h-4 bg-zinc-800 rounded w-5/6"></div>
                </div>
            </div>
        </div>
    </div>`;
}

function SkeletonStat({ delay = 0 }) {
    const delayClass = delay > 0 ? `animate-in-delay-${delay}` : 'animate-in';
    
    return `
    <div class="card-surface stat-card rounded-lg p-4 ${delayClass}">
        <div class="animate-pulse">
            <div class="h-4 bg-zinc-800 rounded w-1/3 mb-2.5"></div>
            <div class="h-6 bg-zinc-800 rounded w-1/2 mb-2.5"></div>
            <div class="h-4 bg-zinc-800 rounded w-2/3"></div>
        </div>
    </div>`;
}

function SkeletonHero() {
    return `
    <div class="card-surface rounded-xl overflow-hidden animate-in">
        <div class="h-32 sm:h-40 w-full bg-zinc-800 animate-pulse"></div>
        <div class="px-5 pb-5 relative flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-10 sm:-mt-12">
            <div class="flex flex-col sm:flex-row items-center sm:items-end gap-3.5">
                <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-zinc-800 animate-pulse border-2 border-zinc-950"></div>
                <div class="space-y-2">
                    <div class="h-5 bg-zinc-800 rounded w-32 animate-pulse"></div>
                    <div class="h-4 bg-zinc-800 rounded w-48 animate-pulse"></div>
                    <div class="h-3 bg-zinc-800 rounded w-64 animate-pulse"></div>
                </div>
            </div>
            <div class="h-6 bg-zinc-800 rounded w-20 animate-pulse"></div>
        </div>
    </div>`;
}

function SkeletonLoader({ count = 1, type = 'card' }) {
    const skeletons = [];
    for (let i = 0; i < count; i++) {
        if (type === 'stat') {
            skeletons.push(SkeletonStat(i + 1));
        } else if (type === 'hero') {
            skeletons.push(SkeletonHero());
        } else {
            skeletons.push(SkeletonCard());
        }
    }
    return skeletons.join('');
}

module.exports = { SkeletonCard, SkeletonStat, SkeletonHero, SkeletonLoader };
