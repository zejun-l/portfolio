// Optional Google Analytics and Microsoft Clarity; the protected case study is excluded.
(() => {
    'use strict';
    const root = new URL('../', document.currentScript.src);
    const relativePath = location.pathname.slice(root.pathname.length);
    if (!/^https?:$/.test(location.protocol) || /^projects\/snap-finance(?:\.html|\/|$)/.test(relativePath)) return;
    const key = 'portfolio-analytics-consent-v2';
    const googleId = 'G-DD4DJT12K6';
    const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    let choice = '';
    try {
        const saved = JSON.parse(localStorage.getItem(key) || 'null');
        if (saved && Date.now() - saved.at < 180 * 86400000 && ['accepted', 'declined'].includes(saved.choice)) choice = saved.choice;
        // Respect existing opt-outs, but ask previous opt-ins about the new provider.
        if (!saved) {
            const old = JSON.parse(localStorage.getItem('portfolio-analytics-consent-v1') || 'null');
            if (old?.choice === 'declined' && Date.now() - old.at < 180 * 86400000) choice = 'declined';
        }
    } catch {}
    let started = false;
    let previousRoute = '';
    let previousPage = '';
    const pageNames = new Set(['home', 'projects', 'tackle-box', 'about', 'resume']);
    function currentRoute() {
        const parts = location.pathname.slice(root.pathname.length).split('/').filter(Boolean);
        if (!parts.length || parts[0] === 'index.html') return 'home';
        if (parts.length === 1 || (parts.length === 2 && parts[1] === 'index.html')) return parts[0];
        return '';
    }
    function cleanReferrer(value) {
        if (!value) return '';
        try {
            const url = new URL(value);
            if (url.origin === root.origin && /^projects\/snap-finance(?:\.html|\/|$)/.test(url.pathname.slice(root.pathname.length))) return '';
            return url.origin + url.pathname;
        } catch { return ''; }
    }
    function trackPage(route = currentRoute()) {
        if (!started || choice !== 'accepted') return;
        const isRoute = pageNames.has(route);
        const path = isRoute
            ? root.pathname + (route === 'home' ? '' : route + '/')
            : location.pathname.replace(/index\.html$/, '');
        const page = location.origin + path;
        if (page === previousPage) return;
        const title = isRoute && route !== 'home'
            ? ({ projects: 'Projects', 'tackle-box': 'Tackle Box', about: 'About', resume: 'Resume' }[route] + ' — Zejun Li')
            : document.title;
        const referrer = previousPage || cleanReferrer(document.referrer);
        previousPage = page;
        const fields = { page_location: page, page_title: title, page_referrer: referrer };
        // Never send portfolio search terms or URL fragments with these page views.
        window.gtag('set', fields);
        window.gtag('event', 'page_view', { ...fields, send_to: googleId });
    }
    function trackRoute(route) {
        if (!started || choice !== 'accepted' || !pageNames.has(route) || route === previousRoute) return;
        previousRoute = route;
        window.clarity('event', 'portfolio_view_' + route.replaceAll('-', '_'));
    }
    function start(trackNow = false) {
        if (started || choice !== 'accepted') return;
        started = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        window.gtag('consent', 'default', denied);
        window.gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
        window.gtag('js', new Date());
        window.gtag('set', { page_location: location.origin + location.pathname, page_referrer: cleanReferrer(document.referrer) });
        window.gtag('config', googleId, {
            send_page_view: false,
            allow_google_signals: false,
            allow_ad_personalization_signals: false
        });
        const googleScript = document.createElement('script');
        googleScript.async = true;
        googleScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + googleId;
        googleScript.id = 'portfolio-google-analytics-tag';
        document.head.append(googleScript);
        // The app restores its current route before DOMContentLoaded.
        if (trackNow || document.readyState === 'complete') trackPage();
        else document.addEventListener('DOMContentLoaded', () => trackPage(), { once: true });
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
    document.addEventListener('portfolio:route', event => {
        trackRoute(event.detail);
        trackPage(event.detail);
    });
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
        panel.innerHTML = '<h2 id="analytics-title">Analytics cookies</h2><p>Allow optional analytics cookies from Google Analytics and session recordings from Microsoft Clarity to help me improve this portfolio.</p><div class="analytics-actions"><button type="button" data-choice="declined">Decline</button><button type="button" data-choice="accepted">Allow cookies</button></div>';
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
            if (next === 'accepted') start(true);
            else if (started) {
                // Withdraw consent and stop the running tag by reloading without it.
                window['ga-disable-' + googleId] = true;
                window.gtag('consent', 'update', denied);
                window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
                location.reload();
            }
            settings.focus({ preventScroll: true });
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
})();
