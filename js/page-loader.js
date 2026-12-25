// Shared loading indicator for document navigation. Never delays page readiness.
(() => {
    const root = new URL('../', document.currentScript.src);
    if (document.readyState !== 'loading') return;
    let theme = 'light';
    try { if (localStorage.getItem('theme') === 'dark') theme = 'dark'; } catch {}
    const dark = theme === 'dark';
    const fish = new URL('assets/images/' + (dark ? 'favicon-dark.png' : 'favicon.png') + '?v=20261225-2', root);
    const style = document.createElement('style');
    style.textContent = `
        .portfolio-page-loader {
            position: fixed; inset: 0; z-index: 2147483647;
            display: flex; align-items: center; justify-content: center;
            background: ${dark ? '#121212' : '#ffffff'};
            visibility: hidden;
            animation: portfolio-loader-show 0s 120ms both;
        }
        .portfolio-loader-fish-row { display: flex; align-items: center; gap: 12px; }
        .portfolio-loader-fish {
            width: 56px; height: 26px; flex: 0 0 auto;
            background: url("${fish.href}") center / 100% auto no-repeat;
            opacity: 0;
            animation: portfolio-fish-first 1.5s 120ms linear infinite;
        }
        .portfolio-loader-fish:nth-child(2) { animation-name: portfolio-fish-second; }
        .portfolio-loader-fish:nth-child(3) { animation-name: portfolio-fish-third; }
        @keyframes portfolio-loader-show { to { visibility: visible; } }
        @keyframes portfolio-fish-first { 0% { opacity: 0; } 10%, 76% { opacity: 1; } 92%, 100% { opacity: 0; } }
        @keyframes portfolio-fish-second { 0%, 20% { opacity: 0; } 30%, 76% { opacity: 1; } 92%, 100% { opacity: 0; } }
        @keyframes portfolio-fish-third { 0%, 40% { opacity: 0; } 50%, 76% { opacity: 1; } 92%, 100% { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
            .portfolio-loader-fish { animation: none; opacity: 1; }
        }
    `;
    document.head.append(style);
    let loader;
    let observer;
    let finished = false;
    let timeout;
    function mount() {
        if (finished || loader || !document.body) return;
        loader = document.createElement('div');
        loader.className = 'portfolio-page-loader';
        loader.setAttribute('role', 'status');
        loader.setAttribute('aria-label', 'Loading page');
        const row = document.createElement('div');
        row.className = 'portfolio-loader-fish-row';
        row.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 3; i++) {
            const fish = document.createElement('span');
            fish.className = 'portfolio-loader-fish';
            row.append(fish);
        }
        loader.append(row);
        document.body.prepend(loader);
        observer?.disconnect();
    }
    function finish() {
        finished = true;
        observer?.disconnect();
        clearTimeout(timeout);
        loader?.remove();
        style.remove();
    }
    document.addEventListener('DOMContentLoaded', finish, { once: true });
    window.addEventListener('pageshow', finish, { once: true });
    timeout = setTimeout(finish, 10000); // Fail open if a resource hangs.
    observer = new MutationObserver(mount);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    mount();
})();
