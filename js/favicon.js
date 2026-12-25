// Use one active PNG icon rather than leaving browser-specific icon selection
// to competing link elements or media rules inside an SVG.
(() => {
    const icon = document.getElementById('portfolio-favicon');
    if (!icon) return;
    const root = new URL('../assets/images/', document.currentScript.src);
    const browserTheme = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
        let siteDark = document.body?.classList.contains('dark-mode') || false;
        try { siteDark = siteDark || localStorage.getItem('theme') === 'dark'; } catch {}
        // Some browser-only themes do not expose a dark color-scheme preference.
        // In that case the portfolio dark-mode setting can still select white.
        const filename = browserTheme.matches || siteDark ? 'favicon-dark.png' : 'favicon.png';
        const url = new URL(filename + '?v=5', root).href;
        if (icon.href !== url) icon.href = url;
    };
    update();
    if (browserTheme.addEventListener) browserTheme.addEventListener('change', update);
    else browserTheme.addListener(update);
    window.addEventListener('storage', event => {
        if (event.key === 'theme' || event.key === null) update();
    });
    const observeBody = () => {
        update();
        if (document.body) new MutationObserver(update).observe(document.body, {attributes: true, attributeFilter: ['class']});
    };
    if (document.body) observeBody();
    else document.addEventListener('DOMContentLoaded', observeBody, {once: true});
})();
