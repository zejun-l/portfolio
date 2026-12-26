// Optional Microsoft Clarity analytics; the protected case study is excluded.
(() => {
    'use strict';
    const root = new URL('../', document.currentScript.src);
    const relativePath = location.pathname.slice(root.pathname.length);
    if (!/^https?:$/.test(location.protocol) || /^projects\/snap-finance(?:\/|$)/.test(relativePath)) return;
    const key = 'portfolio-analytics-consent-v1';
    let choice = '';
    try {
        const saved = JSON.parse(localStorage.getItem(key) || 'null');
        if (saved && Date.now() - saved.at < 180 * 86400000 && ['accepted', 'declined'].includes(saved.choice)) choice = saved.choice;
    } catch {}
    let started = false;
    let previousRoute = '';
    const pageNames = new Set(['home', 'projects', 'tackle-box', 'about', 'resume']);
    function currentRoute() {
        const parts = location.pathname.slice(root.pathname.length).split('/').filter(Boolean);
        if (!parts.length || parts[0] === 'index.html') return 'home';
        if (parts.length === 1 || (parts.length === 2 && parts[1] === 'index.html')) return parts[0];
        return '';
    }
    function trackRoute(route) {
        if (!started || choice !== 'accepted' || !pageNames.has(route) || route === previousRoute) return;
        previousRoute = route;
        window.clarity('event', 'portfolio_view_' + route.replaceAll('-', '_'));
    }
    function start() {
        if (started || choice !== 'accepted') return;
        started = true;
        window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
        window.clarity('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' });
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.clarity.ms/tag/zywwwngisg';
        script.id = 'portfolio-clarity-tag';
        document.head.append(script);
        trackRoute(currentRoute());
    }
    if (choice === 'accepted') start();
    document.addEventListener('portfolio:route', event => trackRoute(event.detail));
    function mount() {
        const style = document.createElement('style');
        style.textContent = `
            .analytics-prefs { display:inline; margin-top:8px; padding:0; border:0; background:none; color:inherit; font:inherit; text-decoration:underline; cursor:pointer; }
            .analytics-prefs:focus-visible, .analytics-choice button:focus-visible { outline:2px solid #4285f4; outline-offset:3px; }
            .analytics-choice { position:fixed; right:16px; bottom:max(16px, env(safe-area-inset-bottom)); z-index:2000; width:min(360px, calc(100% - 32px)); padding:16px; color:#202124; background:#fff; border:1px solid #dadce0; border-radius:12px; box-shadow:0 4px 20px rgba(0,0,0,.14); font:14px/1.5 Roboto,Arial,sans-serif; }
            .analytics-choice[hidden] { display:none; }
            .analytics-choice h2 { margin:0 0 6px; font-size:16px; font-weight:600; line-height:1.4; color:inherit; }
            .analytics-choice p { margin:0 0 12px; color:inherit; font:inherit; }
            .analytics-actions { display:flex; flex-wrap:wrap; gap:8px; }
            .analytics-choice button { flex:1; min-height:44px; padding:8px 12px; border:1px solid #5f6368; border-radius:8px; color:inherit; background:transparent; font:inherit; font-weight:500; cursor:pointer; }
            body.dark-mode .analytics-choice { color:#f1f3f4; background:#242424; border-color:#555; }
            body.dark-mode .analytics-choice button { border-color:#aeb4ba; }
        `;
        document.head.append(style);
        const panel = document.createElement('section');
        panel.className = 'analytics-choice';
        panel.id = 'portfolio-analytics-choice';
        panel.setAttribute('aria-labelledby', 'analytics-title');
        panel.setAttribute('data-clarity-mask', 'true');
        panel.hidden = choice === 'accepted' || choice === 'declined';
        panel.innerHTML = '<h2 id="analytics-title">Analytics cookies</h2><p>Allow optional cookies and session recordings from Microsoft Clarity to help me improve this portfolio.</p><div class="analytics-actions"><button type="button" data-choice="declined">Decline</button><button type="button" data-choice="accepted">Allow cookies</button></div>';
        document.body.append(panel);
        const settings = document.createElement('button');
        settings.type = 'button';
        settings.className = 'analytics-prefs';
        settings.textContent = 'Cookie preferences';
        settings.setAttribute('aria-expanded', String(!panel.hidden));
        settings.setAttribute('aria-controls', panel.id);
        (document.querySelector('footer') || document.body).append(settings);
        function setVisible(visible) {
            panel.hidden = !visible;
            settings.setAttribute('aria-expanded', String(visible));
        }
        settings.addEventListener('click', () => {
            setVisible(panel.hidden);
            if (!panel.hidden) panel.querySelector('button').focus();
        });
        panel.addEventListener('click', event => {
            const next = event.target.closest('button[data-choice]')?.dataset.choice;
            if (next !== 'accepted' && next !== 'declined') return;
            choice = next;
            try { localStorage.setItem(key, JSON.stringify({ choice, at: Date.now() })); } catch {}
            setVisible(false);
            if (next === 'accepted') start();
            else if (started) {
                // Withdraw consent and stop the running tag by reloading without it.
                window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
                location.reload();
            }
            settings.focus({ preventScroll: true });
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
})();
