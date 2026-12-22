'use strict';

/**
 * Shared Lightweight Server-Rendered HTML Shell for SEO Park & Property Pages
 *
 * Designed for ultra-fast LCP (<300ms), zero CLS, full Googlebot & AI crawler visibility,
 * clean mobile UX, and consistent MyFactorySpace branding pulled live from Supabase.
 */

const { SITE_ORIGIN, escapeHtml, safeJsonLd } = require('./_supabase');

const FOOTER_FEATURED_PARKS = [
    { label: 'i-Parc 2 @ Shah Alam', href: '/parks/i-parc-2-shah-alam' },
    { label: 'Sekitar 26 Business Park', href: '/parks/sekitar-26-shah-alam' },
    { label: 'Ace Industrial Park', href: '/parks/ace-industrial-park-shah-alam' },
    { label: 'Tiong Nam Industrial Park', href: '/parks/tiong-nam-industrial-park-shah-alam' },
    { label: 'Hicom-Glenmarie', href: '/parks/hicom-glenmarie-shah-alam' },
    { label: 'SIME UEP Subang Jaya', href: '/parks/sime-uep-industrial-park-subang-jaya' },
    { label: 'Subang Hi-Tech Park', href: '/parks/subang-hi-tech-industrial-park-subang-jaya' },
    { label: 'PJ 51 Petaling Jaya', href: '/parks/pj-51-business-centre-petaling-jaya' },
    { label: 'Bandar Bukit Raja Klang', href: '/parks/bandar-bukit-raja-industrial-park-klang' }
];

function buildCriticalCss(branding) {
    const primary = branding.primaryColor || '#059669';
    const primaryDark = branding.primaryDarkColor || '#064e3b';
    const accent = branding.accentColor || '#dcfce7';
    return `
:root{--brand:${primary};--brand-dark:${primaryDark};--brand-soft:${accent};--ink:#0f172a;--muted:#475569;--line:#e2e8f0;--bg:#f8fafc;--card:#ffffff;--wa:#16a34a;}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:var(--ink);background:var(--bg);line-height:1.6}
h1,h2,h3,h4{font-family:'Outfit','Inter',-apple-system,sans-serif;line-height:1.2;margin:0;color:var(--ink)}
a{color:inherit;text-decoration:none}
img{max-width:100%;height:auto;display:block}
.wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.site-header{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav-row{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:68px}
.brand-link{display:inline-flex;align-items:center;gap:10px;font-weight:800;font-size:1.1rem;color:var(--ink)}
.brand-link img{height:44px;width:auto;max-width:185px;object-fit:contain}
.nav-links{display:flex;align-items:center;gap:18px;font-size:.9rem;font-weight:600;color:#334155}
.nav-links a:hover{color:var(--brand)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 18px;border-radius:10px;font-weight:700;font-size:.9rem;border:1px solid transparent;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,background .15s ease}
.btn:hover{transform:translateY(-1px)}
.btn-primary{background:var(--brand);color:#fff;box-shadow:0 4px 14px rgba(5,150,105,.22)}
.btn-primary:hover{background:var(--brand-dark)}
.btn-wa{background:var(--wa);color:#fff;box-shadow:0 4px 14px rgba(22,163,74,.25)}
.btn-wa:hover{background:#15803d}
.btn-outline{background:#fff;color:var(--ink);border-color:#cbd5e1}
.btn-outline:hover{border-color:var(--brand);color:var(--brand)}
.btn-sm{padding:8px 14px;font-size:.82rem;border-radius:8px}
.breadcrumb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:.82rem;color:#cbd5e1;margin-bottom:14px}
.breadcrumb a{color:#e2e8f0}
.breadcrumb a:hover{text-decoration:underline;color:#fff}
.hero{background:linear-gradient(135deg,#0f172a 0%,var(--brand-dark) 100%);color:#fff;padding:42px 0 46px;position:relative;overflow:hidden}
.hero h1{color:#fff;font-size:clamp(1.75rem,3.4vw,2.65rem);font-weight:800;letter-spacing:-.02em;margin-bottom:12px}
.hero-sub{color:#e2e8f0;font-size:1.02rem;max-width:780px;margin:0 0 22px}
.hero-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.85fr);gap:28px;align-items:center}
.hero-media{border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.16);background:#1e293b;aspect-ratio:16/10;box-shadow:0 18px 40px rgba(0,0,0,.32)}
.hero-media img{width:100%;height:100%;object-fit:cover}
.pill-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-size:.76rem;font-weight:700;letter-spacing:.02em;background:rgba(255,255,255,.13);color:#f8fafc;border:1px solid rgba(255,255,255,.18)}
.pill-accent{background:var(--brand);border-color:transparent;color:#fff}
.hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.kpi-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:-24px 0 32px;position:relative;z-index:5}
.kpi-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;box-shadow:0 8px 24px rgba(15,23,42,.06)}
.kpi-label{font-size:.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b;margin-bottom:4px}
.kpi-val{font-family:'Outfit',sans-serif;font-size:1.12rem;font-weight:800;color:var(--ink)}
.section{padding:26px 0}
.section-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px}
.section-head h2{font-size:1.45rem;font-weight:800;letter-spacing:-.01em}
.section-head p{margin:4px 0 0;color:var(--muted);font-size:.92rem}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px;box-shadow:0 4px 16px rgba(15,23,42,.04)}
.grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.prop-card{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;transition:box-shadow .18s ease,transform .18s ease}
.prop-card:hover{box-shadow:0 14px 32px rgba(15,23,42,.1);transform:translateY(-2px)}
.prop-thumb{position:relative;aspect-ratio:16/10;background:#e2e8f0;overflow:hidden}
.prop-thumb img{width:100%;height:100%;object-fit:cover}
.badge-row{position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;gap:6px;pointer-events:none}
.badge{padding:4px 9px;border-radius:7px;font-size:.7rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:#0f172a}
.badge-sale{background:#dc2626}
.badge-rent{background:#d97706}
.badge-tenure{background:rgba(15,23,42,.82)}
.prop-body{padding:16px;display:flex;flex-direction:column;flex:1;gap:8px}
.prop-price{font-family:'Outfit',sans-serif;font-size:1.25rem;font-weight:800;color:var(--brand-dark)}
.prop-title{font-size:1.02rem;font-weight:700;color:var(--ink)}
.prop-meta{font-size:.83rem;color:var(--muted)}
.prop-specs{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.spec-chip{background:#f1f5f9;color:#334155;font-size:.76rem;font-weight:600;padding:4px 9px;border-radius:7px}
.prop-footer{display:flex;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid #f1f5f9}
.prop-footer .btn{flex:1}
.spec-table{width:100%;border-collapse:collapse;font-size:.92rem}
.spec-table tr{border-bottom:1px solid #f1f5f9}
.spec-table tr:last-child{border-bottom:none}
.spec-table th{text-align:left;padding:11px 12px 11px 0;color:#475569;font-weight:600;width:38%;vertical-align:top}
.spec-table td{padding:11px 0;color:var(--ink);font-weight:600}
.tag-list{display:flex;flex-wrap:wrap;gap:8px}
.tag{background:var(--brand-soft);color:var(--brand-dark);font-size:.82rem;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid rgba(5,150,105,.18)}
.bullet-list{margin:0;padding-left:18px;display:grid;gap:8px;color:#334155;font-size:.93rem}
.faq-list{display:grid;gap:10px}
.faq-item{background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.faq-item summary{padding:15px 18px;font-weight:700;font-size:.96rem;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:12px}
.faq-item summary::-webkit-details-marker{display:none}
.faq-item summary::after{content:'+';font-size:1.2rem;font-weight:700;color:var(--brand);flex-shrink:0}
.faq-item[open] summary::after{content:'−'}
.faq-body{padding:0 18px 16px;color:#334155;font-size:.92rem;border-top:1px solid #f8fafc}
.agent-box{background:linear-gradient(135deg,#0f172a 0%,var(--brand-dark) 100%);color:#fff;border-radius:18px;padding:24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px}
.agent-box h2,.agent-box h3{color:#fff}
.agent-box p{color:#e2e8f0;margin:6px 0 0;font-size:.93rem;max-width:620px}
.agent-id{display:flex;align-items:center;gap:14px}
.agent-avatar{width:60px;height:60px;border-radius:999px;object-fit:cover;border:2px solid rgba(255,255,255,.35);background:#fff}
.cluster-links{display:flex;flex-wrap:wrap;gap:9px}
.cluster-link{background:#fff;border:1px solid var(--line);padding:8px 14px;border-radius:10px;font-size:.85rem;font-weight:600;color:#1e293b}
.cluster-link:hover{border-color:var(--brand);color:var(--brand)}
.gallery-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}
.gallery-item{border-radius:10px;overflow:hidden;aspect-ratio:4/3;background:#e2e8f0;border:1px solid var(--line)}
.gallery-item img{width:100%;height:100%;object-fit:cover}
.bm-note{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:15px 18px;margin-top:14px;font-size:.91rem;color:#14532d}
.site-footer{background:#0f172a;color:#cbd5e1;padding:44px 0 28px;margin-top:40px;font-size:.88rem}
.footer-grid{display:grid;grid-template-columns:1.3fr 1fr 1.2fr 1fr;gap:26px}
.site-footer h4{color:#fff;font-size:.95rem;margin-bottom:12px}
.site-footer ul{list-style:none;margin:0;padding:0;display:grid;gap:7px}
.site-footer a:hover{color:#fff;text-decoration:underline}
.footer-bottom{margin-top:28px;padding-top:18px;border-top:1px solid rgba(255,255,255,.1);font-size:.8rem;color:#94a3b8;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px}
@media(max-width:960px){.hero-grid,.grid-3,.footer-grid{grid-template-columns:1fr}.kpi-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.nav-links{display:none}}
@media(max-width:640px){.grid-2,.gallery-grid{grid-template-columns:1fr}.kpi-strip{grid-template-columns:1fr 1fr;gap:10px}.hero{padding:28px 0 34px}.card{padding:18px}.wrap{padding:0 15px}}
`.trim();
}

function renderSsrPage(opts) {
    const {
        title,
        description,
        canonicalUrl,
        ogImage,
        ogType = 'website',
        robots = 'index, follow, max-image-preview:large, max-snippet:-1',
        jsonLdGraph = [],
        branding,
        bodyHtml,
        whatsappUrl = 'https://wa.me/60163117162'
    } = opts;

    const cleanOgImage = ogImage || `${SITE_ORIGIN}/assets/images/hero.jpg`;
    const companyName = (branding && branding.companyName) || 'MyFactorySpace';
    const logoUrl = (branding && branding.logoUrl) || `${SITE_ORIGIN}/assets/branding/company_logo.png`;
    const year = new Date().getUTCFullYear();

    const jsonLdBlock = jsonLdGraph.length > 0
        ? `<script type="application/ld+json">${safeJsonLd({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>`
        : '';

    return `<!DOCTYPE html>
<html lang="en-MY">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta name="theme-color" content="#0f172a">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="${escapeHtml(robots)}">
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <link rel="alternate" type="text/markdown" title="LLM Context (llms.txt)" href="${SITE_ORIGIN}/llms.txt">
    <link rel="alternate" type="text/markdown" title="LLM Full Dataset (llms-full.txt)" href="${SITE_ORIGIN}/llms-full.txt">
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <meta property="og:type" content="${escapeHtml(ogType)}">
    <meta property="og:site_name" content="${escapeHtml(companyName)}">
    <meta property="og:locale" content="en_MY">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
    <meta property="og:image" content="${escapeHtml(cleanOgImage)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${escapeHtml(cleanOgImage)}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Outfit:wght@600;700;800&display=swap" rel="stylesheet">
    ${jsonLdBlock}
    <style>${buildCriticalCss(branding || {})}</style>
</head>
<body>
    <header class="site-header">
        <div class="wrap nav-row">
            <a href="/" class="brand-link" aria-label="${escapeHtml(companyName)} Home">
                <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyName)}" width="180" height="44">
            </a>
            <nav class="nav-links" aria-label="Main navigation">
                <a href="/">Home</a>
                <a href="/properties.html">All Listings</a>
                <a href="/location.html?city=shah-alam">Shah Alam</a>
                <a href="/location.html?city=subang-jaya">Subang Jaya</a>
                <a href="/location.html?city=petaling-jaya">Petaling Jaya</a>
                <a href="/location.html?city=klang">Klang</a>
                <a href="/insights.html">Insights</a>
            </nav>
            <a href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">WhatsApp Specialist</a>
        </div>
    </header>

    <main>
        ${bodyHtml}
    </main>

    <footer class="site-footer">
        <div class="wrap">
            <div class="footer-grid">
                <div>
                    <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyName)}" width="180" height="44" style="height:44px;width:auto;filter:brightness(0) invert(1);margin-bottom:12px" loading="lazy">
                    <p style="margin:0;color:#94a3b8">Verified industrial real estate specialists for factories, Grade-A warehouses, and industrial land across Shah Alam, Subang Jaya, Petaling Jaya, and Klang.</p>
                </div>
                <div>
                    <h4>Coverage Hubs</h4>
                    <ul>
                        <li><a href="/location.html?city=shah-alam">Shah Alam Factories &amp; Warehouses</a></li>
                        <li><a href="/location.html?city=subang-jaya">Subang Jaya Industrial Parks</a></li>
                        <li><a href="/location.html?city=petaling-jaya">Petaling Jaya Industrial Space</a></li>
                        <li><a href="/location.html?city=klang">Klang &amp; Port Klang Logistics</a></li>
                        <li><a href="/properties.html">Browse All Verified Listings</a></li>
                    </ul>
                </div>
                <div>
                    <h4>Popular Industrial Parks</h4>
                    <ul>
                        ${FOOTER_FEATURED_PARKS.map(p => `<li><a href="${escapeHtml(p.href)}">${escapeHtml(p.label)}</a></li>`).join('')}
                    </ul>
                </div>
                <div>
                    <h4>Contact Advisory Desk</h4>
                    <ul>
                        <li><a href="mailto:${escapeHtml(branding.contactEmail || 'info@MyFactorySpace.com')}">${escapeHtml(branding.contactEmail || 'info@MyFactorySpace.com')}</a></li>
                        <li><a href="tel:${escapeHtml(String(branding.contactPhone || '+60390548582').replace(/[^\d+]/g, ''))}">${escapeHtml(branding.contactPhone || '+60 3-9054 8582')}</a></li>
                        <li style="color:#94a3b8">${escapeHtml(branding.contactAddress || 'No. 2-3, Jalan Radin Anum 2, Bandar Baru Sri Petaling, 57000 Kuala Lumpur')}</li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <span>&copy; ${year} ${escapeHtml(companyName)} Real Estate. All rights reserved.</span>
                <span><a href="/sitemap.xml">XML Sitemap</a> &middot; <a href="/insights.html">Market Insights</a> &middot; <a href="/#contact">List Your Property</a></span>
            </div>
        </div>
    </footer>
    <script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <script defer src="/js/supabase-client.js?v=53"></script>
    <script defer src="/js/visit-tracker.js?v=4"></script>
</body>
</html>`;
}

module.exports = {
    FOOTER_FEATURED_PARKS,
    renderSsrPage
};
