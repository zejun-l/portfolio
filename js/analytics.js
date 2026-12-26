// Microsoft Clarity analytics without analytics or advertising cookies.
// The protected case study is excluded by the build and this path guard.
(() => {
    'use strict';
    const root = new URL('../', document.currentScript.src);
    const relativePath = location.pathname.slice(root.pathname.length);
    if (!/^https?:$/.test(location.protocol) || /^projects\/snap-finance(?:\/|$)/.test(relativePath)) return;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    // Queue the denied consent state before downloading the Clarity script.
    window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/zywwwngisg';
    script.id = 'portfolio-clarity-tag';
    document.head.append(script);

    const pageNames = new Set(['home', 'projects', 'tackle-box', 'about', 'resume']);
    let previousRoute = '';
    function trackRoute(route) {
        if (!pageNames.has(route) || route === previousRoute) return;
        previousRoute = route;
        window.clarity('event', 'portfolio_view_' + route.replaceAll('-', '_'));
    }
    document.addEventListener('portfolio:route', event => trackRoute(event.detail));
    const parts = relativePath.split('/').filter(Boolean);
    if (!parts.length || parts[0] === 'index.html') trackRoute('home');
    else if (parts.length === 1 || (parts.length === 2 && parts[1] === 'index.html')) trackRoute(parts[0]);
})();
