// ============================================================================
// THE CRITICS' CLUB — Barre de navigation, pied de page et utilitaires partagés
// ============================================================================

function getActivePageKey() {
    const path = window.location.pathname.toLowerCase();
    if (path.endsWith('write.html')) return 'write';
    if (path.endsWith('howto.html')) return 'howto';
    if (path.endsWith('teacher.html')) return 'teacher';
    if (path.endsWith('corsair.html')) return 'corsair';
    return 'wall';
}

function renderSharedLayout() {
    const activePage = getActivePageKey();

    if (!document.getElementById('toast-container')) {
        const toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.className = 'fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0';
        document.body.appendChild(toastContainer);
    }

    const headerSlot = document.getElementById('app-header');
    if (headerSlot) {
        const navItems = [
            { key: 'wall', href: 'index.html', icon: 'layout-grid', desktop: 'Reviews Wall', mobile: 'Wall' },
            { key: 'write', href: 'write.html', icon: 'pen-tool', desktop: 'Write a Review', mobile: 'Write' },
            { key: 'howto', href: 'howto.html', icon: 'book-open-check', desktop: 'How to Write', mobile: 'Guide' },
            { key: 'teacher', href: 'teacher.html', icon: 'shield-check', desktop: 'Teacher Space', mobile: 'Prof', hasBadge: true }
        ];

        headerSlot.innerHTML = `
            <header class="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
                <div class="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <a href="index.html" class="flex items-center gap-2.5 text-left group focus:outline-none shrink-0">
                        <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-600 transition-colors shrink-0">
                            <i data-lucide="feather" class="w-4 h-4 sm:w-5 sm:h-5"></i>
                        </div>
                        <div>
                            <span class="font-display font-extrabold text-base sm:text-xl tracking-tight text-slate-900 block leading-none">The Critics' Club</span>
                            <span class="text-[10px] sm:text-[11px] font-medium text-slate-500 uppercase tracking-wider block mt-0.5">LP Marc Gordrie Students Reviews</span>
                        </div>
                    </a>

                    <nav class="grid grid-cols-4 sm:flex sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                        ${navItems.map(item => {
                            const isActive = activePage === item.key;
                            const activeClasses = isActive
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100';
                            return `
                                <a href="${item.href}" class="px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${activeClasses}">
                                    <i data-lucide="${item.icon}" class="w-4 h-4 shrink-0"></i>
                                    <span class="hidden md:inline">${item.desktop}</span>
                                    <span class="md:hidden">${item.mobile}</span>
                                    ${item.hasBadge ? `<span id="pending-badge" class="hidden ml-0.5 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-amber-500 text-white shadow-xs">0</span>` : ''}
                                </a>
                            `;
                        }).join('')}
                    </nav>
                </div>
            </header>
        `;
    }

    const footerSlot = document.getElementById('app-footer');
    if (footerSlot) {
        footerSlot.innerHTML = `
            <footer class="border-t border-slate-200 bg-white mt-12 py-6">
                <div class="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                    <p><strong class="text-slate-700">The Critics' Club</strong> — LP Marc Gordrie Students Reviews</p>
                    <span>All student submissions are proofread by the teacher before publication.</span>
                </div>
            </footer>
        `;
    }

    updatePendingBadge();
    consumeFlashToast();

    if (window.lucide) {
        lucide.createIcons();
    }
}

async function updatePendingBadge() {
    const badge = document.getElementById('pending-badge');
    if (!badge || typeof CriticsAPI === 'undefined') return;
    if (!CriticsAPI.isTeacherAuthenticated()) {
        badge.classList.add('hidden');
        return;
    }
    const pendingCount = await CriticsAPI.getPendingCountForTeacher();
    badge.textContent = pendingCount;
    badge.classList.toggle('hidden', pendingCount === 0);
}

function setFlashToast(message, type = 'success') {
    try {
        sessionStorage.setItem(APP_CONFIG.storageKeys.flashToast, JSON.stringify({ message, type }));
    } catch (e) {}
}

function consumeFlashToast() {
    try {
        const raw = sessionStorage.getItem(APP_CONFIG.storageKeys.flashToast);
        if (!raw) return;
        sessionStorage.removeItem(APP_CONFIG.storageKeys.flashToast);
        const data = JSON.parse(raw);
        if (data && data.message) {
            showToast(data.message, data.type || 'success');
        }
    } catch (e) {}
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const styles = {
        success: 'bg-slate-900 text-white border-slate-700',
        error: 'bg-rose-600 text-white border-rose-500',
        info: 'bg-indigo-600 text-white border-indigo-500'
    };

    const icons = {
        success: 'check-circle-2',
        error: 'alert-circle',
        info: 'info'
    };

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all duration-300 transform translate-y-2 opacity-0 ${styles[type] || styles.success}`;
    toast.innerHTML = `
        <i data-lucide="${icons[type] || 'info'}" class="w-4 h-4 shrink-0"></i>
        <span>${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();

    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3400);
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
    return escapeHtml(str);
}

window.addEventListener('DOMContentLoaded', renderSharedLayout);