'use strict';

/**
 * Shared Standardized Server-Rendered HTML Shell for SEO Park & Property Pages
 *
 * Uses the exact same design system, live Supabase brand tokens, /css/styles.css,
 * navbar, city hub switcher, standardized .property-card grid, location.html editorial
 * sections, FAQ accordions, CTA banner, and site footer as www.myfactoryspace.com.
 */

const {
    SITE_ORIGIN,
    escapeHtml,
    safeJsonLd,
    isRentListing,
    formatDisplayPrice,
    buildPropertySlug,
    isMeaningfulSpec,
    buildWhatsAppUrl
} = require('./_supabase');

const FOOTER_FEATURED_PARKS = [
    { label: 'i-Parc 2 @ Shah Alam', href: '/parks/i-parc-2-shah-alam' },
    { label: 'Sekitar 26 Business Park', href: '/parks/sekitar-26-shah-alam' },
    { label: 'Ace Industrial Park', href: '/parks/ace-industrial-park-shah-alam' },
    { label: 'Tiong Nam Industrial Park', href: '/parks/tiong-nam-industrial-park-shah-alam' },
    { label: 'SIME UEP Subang Jaya', href: '/parks/sime-uep-industrial-park-subang-jaya' },
    { label: 'Subang Hi-Tech Park', href: '/parks/subang-hi-tech-industrial-park-subang-jaya' },
    { label: 'Tiara Square Business Park', href: '/parks/tiara-square-business-park-subang-jaya' },
    { label: 'PJ 51 Petaling Jaya', href: '/parks/pj-51-business-centre-petaling-jaya' },
    { label: 'Tiong Nam @ PJ', href: '/parks/tiong-nam-industrial-park-pj' },
    { label: 'Bandar Bukit Raja Klang', href: '/parks/bandar-bukit-raja-industrial-park-klang' }
];

function hexToRgba(hex, alpha) {
    let clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return `rgba(5, 150, 105, ${alpha})`;
    const num = parseInt(clean, 16);
    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function buildBrandVarsCss(branding) {
    const primary = (branding && branding.primaryColor) || '#059669';
    const primaryDark = (branding && branding.primaryDarkColor) || '#064e3b';
    const accent = (branding && branding.accentColor) || '#dcfce7';
    return `:root{--primary:${primary};--primary-dark:${primaryDark};--secondary:${primary};--accent:${accent};--primary-light:${hexToRgba(primary, 0.15)};--border-light:${hexToRgba(primary, 0.12)};--primary-glow:${hexToRgba(primary, 0.35)};--hero-gradient-start:${hexToRgba(primaryDark, 0.88)};--hero-gradient-end:${hexToRgba(primary, 0.65)};}`;
}

/**
 * Standardized editorial CSS matching location.html + seamless SSR detail styling.
 * Built to layer cleanly on top of /css/styles.css?v=123.
 */
function buildStandardEditorialCss() {
    return `
body { overflow-x: clip; }

/* 1. Compact City Hub Switcher Bar (exact match to location.html) */
.city-nav-bar {
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
    position: relative;
    margin-top: 80px;
    z-index: 20;
}
.city-nav-inner {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.42rem;
    overflow-x: auto;
    padding: 0.56rem 2rem;
    scrollbar-width: none;
    -ms-overflow-style: none;
    -webkit-overflow-scrolling: touch;
}
.city-nav-inner::-webkit-scrollbar { display: none; }
.city-nav-label {
    font-size: 0.72rem;
    font-weight: 800;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-right: 0.25rem;
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    white-space: nowrap;
    flex-shrink: 0;
}
.city-nav-label i { color: var(--primary); }
.city-nav-btn {
    flex: none;
    white-space: nowrap;
    min-block-size: 30px;
    padding: 0.28rem 0.78rem;
    border-radius: 9999px;
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
    color: #334155;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}
.city-nav-btn i { font-size: 0.74rem; color: var(--primary); }
.city-nav-btn:hover { color: var(--primary-dark); background: var(--primary-light); border-color: var(--primary); }
.city-nav-btn.active {
    background: var(--primary-dark);
    background: linear-gradient(135deg, color-mix(in oklab, var(--primary) 72%, var(--primary-dark)) 0%, var(--primary-dark) 100%);
    color: #ffffff;
    border-color: var(--primary-dark);
    box-shadow: 0 2px 8px var(--primary-glow);
}
.city-nav-btn.active i { color: #ffffff; }
.city-nav-btn--all {
    margin-inline-start: auto;
    background: #ffffff;
    color: var(--primary-dark);
    font-weight: 700;
}

/* 2. Refined Compact Architectural Hero (exact match to location.html) */
.location-hero {
    position: relative;
    min-height: auto;
    display: flex;
    align-items: center;
    background-color: #0f172a;
    background-size: cover;
    background-position: center;
    color: #ffffff;
    padding: 2.5rem 0 2.45rem;
    overflow: hidden;
}
.location-hero-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(
        135deg,
        rgba(15, 23, 42, 0.92) 0%,
        color-mix(in oklab, var(--primary-dark) 74%, rgba(15, 23, 42, 0.88)) 55%,
        rgba(15, 23, 42, 0.90) 100%
    );
    z-index: 1;
}
.location-hero-content { position: relative; z-index: 2; width: 100%; }
.loc-breadcrumb {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.42rem;
    font-size: 0.74rem;
    font-weight: 600;
    color: rgba(203, 213, 225, 0.88);
    margin-bottom: 0.85rem;
}
.loc-breadcrumb a { color: rgba(226, 232, 240, 0.92); text-decoration: none; }
.loc-breadcrumb a:hover { color: #ffffff; text-decoration: underline; }
.loc-breadcrumb i { font-size: 0.6rem; opacity: 0.7; }
.loc-hero-top {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1.25rem 2rem;
    margin-bottom: 1.4rem;
}
.loc-hero-copy { flex: 1 1 560px; min-width: 0; }
.location-badge-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    background: rgba(255, 255, 255, 0.11);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid color-mix(in oklab, var(--primary) 55%, rgba(255, 255, 255, 0.3));
    color: #f8fafc;
    padding: 0.24rem 0.74rem;
    border-radius: 9999px;
    font-size: 0.72rem;
    font-weight: 700;
    margin-bottom: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}
.location-badge-pill i { color: #fcd34d; font-size: 0.76rem; }
.location-hero-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.5rem, 1.15rem + 1.4vw, 2.25rem);
    font-weight: 800;
    line-height: 1.18;
    margin: 0 0 0.55rem;
    color: #ffffff;
    letter-spacing: -0.025em;
    text-wrap: balance;
}
.location-hero-tagline {
    font-size: 0.9rem;
    color: rgba(226, 232, 240, 0.92);
    max-width: 68ch;
    line-height: 1.56;
    margin: 0;
    text-wrap: pretty;
}
.hero-alt-names {
    font-size: 0.76rem;
    color: rgba(203, 213, 225, 0.88);
    margin: 0.45rem 0 0;
}
.loc-hero-actions {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    flex-wrap: wrap;
    flex-shrink: 0;
}
.loc-hero-btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    min-block-size: 38px;
    padding: 0.48rem 1.05rem;
    border-radius: 10px;
    background: #ffffff;
    color: var(--primary-dark);
    border: 1px solid rgba(255, 255, 255, 0.9);
    font-size: 0.82rem;
    font-weight: 700;
    text-decoration: none;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.24);
    transition: transform 0.16s ease, background-color 0.16s ease;
}
.loc-hero-btn-primary:hover { background: #f8fafc; transform: translateY(-1px); color: var(--primary-dark); }
.loc-hero-btn-wa {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    min-block-size: 38px;
    padding: 0.48rem 1.02rem;
    border-radius: 10px;
    background: #22c55e;
    color: #052e16;
    border: 1px solid #16a34a;
    font-size: 0.82rem;
    font-weight: 700;
    text-decoration: none;
    transition: background-color 0.16s ease, color 0.16s ease, transform 0.16s ease;
}
.loc-hero-btn-wa:hover { background: #16a34a; color: #ffffff; transform: translateY(-1px); }
.loc-hero-btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    min-block-size: 38px;
    padding: 0.48rem 1.02rem;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.28);
    font-size: 0.82rem;
    font-weight: 700;
    text-decoration: none;
    transition: background-color 0.16s ease, border-color 0.16s ease;
}
.loc-hero-btn-ghost:hover { background: rgba(255, 255, 255, 0.22); border-color: rgba(255, 255, 255, 0.5); color: #ffffff; }

.location-quick-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.72rem;
}
.location-stat-card {
    background: rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 12px;
    padding: 0.72rem 0.9rem;
    display: flex;
    align-items: center;
    gap: 0.68rem;
    min-width: 0;
}
.loc-stat-icon {
    width: 34px;
    height: 34px;
    min-width: 34px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.16);
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.86rem;
    flex-shrink: 0;
}
.loc-stat-meta { min-width: 0; }
.location-stat-val {
    font-family: 'Outfit', sans-serif;
    font-size: 0.96rem;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.location-stat-label {
    font-size: 0.67rem;
    color: #cbd5e1;
    font-weight: 600;
    margin-top: 2px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* 3. Alternating Editorial Band Rhythm (exact match to location.html) */
section.loc-band {
    padding: 3rem 0 3.25rem;
    background: #ffffff;
}
section.loc-band.loc-band--tinted {
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    border-bottom: 1px solid #e2e8f0;
}
.loc-section-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.42rem;
    margin-bottom: 1.55rem;
    padding-bottom: 0.85rem;
    border-bottom: 1px solid #e2e8f0;
}
.loc-section-header::before {
    content: '';
    display: block;
    width: 34px;
    height: 3px;
    border-radius: 9999px;
    background: var(--primary);
    margin-bottom: 0.15rem;
}
.location-section-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.24rem, 1.05rem + 0.72vw, 1.56rem);
    font-weight: 800;
    color: var(--primary-dark);
    margin: 0;
    line-height: 1.22;
    letter-spacing: -0.02em;
    text-wrap: balance;
}
.location-section-sub {
    color: #475569;
    font-size: 0.86rem;
    line-height: 1.52;
    margin: 0 auto;
    max-width: 68ch;
    text-wrap: pretty;
}
.loc-header-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    flex-wrap: wrap;
    margin-top: 0.25rem;
}
.loc-count-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    min-block-size: 30px;
    padding: 0.22rem 0.72rem;
    border-radius: 9999px;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    color: #1e293b;
    font-size: 0.76rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}
.loc-count-pill i { color: var(--primary); }
.loc-action-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    min-block-size: 30px;
    padding: 0.22rem 0.78rem;
    border-radius: 9999px;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    color: var(--primary-dark);
    font-size: 0.76rem;
    font-weight: 700;
    text-decoration: none;
    transition: border-color 0.16s ease, background-color 0.16s ease;
}
.loc-action-pill:hover { border-color: var(--primary); background: var(--primary-light); color: var(--primary-dark); }

/* 4. Editorial Overview Cards, Spec Table, Logistics Grid & Gallery */
.ssr-two-col {
    display: grid;
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
    gap: 1.25rem;
    margin-bottom: 1.45rem;
    align-items: start;
}
.seo-article-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-inline-start: 3.5px solid var(--primary);
    border-radius: 14px;
    padding: 1.3rem 1.45rem;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}
.seo-article-title {
    font-family: 'Outfit', sans-serif;
    font-size: 1.04rem;
    font-weight: 800;
    color: var(--primary-dark);
    margin-bottom: 0.55rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    line-height: 1.3;
}
.seo-article-title i { color: var(--primary); font-size: 0.94rem; }
.seo-article-body {
    font-size: 0.86rem;
    color: #475569;
    line-height: 1.65;
    text-wrap: pretty;
}
.seo-article-body p { margin: 0 0 0.75rem; }
.seo-article-body p:last-child { margin-bottom: 0; }
.ssr-highlights-list {
    margin: 0.75rem 0 0;
    padding-left: 1.1rem;
    display: grid;
    gap: 0.42rem;
    font-size: 0.84rem;
    color: #334155;
}
.ssr-bm-box {
    margin-top: 0.95rem;
    padding: 0.82rem 1rem;
    border-radius: 10px;
    background: var(--primary-light);
    border: 1px solid var(--border-light);
    font-size: 0.82rem;
    color: #1e293b;
    line-height: 1.56;
}
.ssr-bm-box strong { color: var(--primary-dark); }

.ssr-spec-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 14px;
    padding: 1.25rem 1.4rem;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}
.ssr-spec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.84rem;
}
.ssr-spec-table tr { border-bottom: 1px solid #f1f5f9; }
.ssr-spec-table tr:last-child { border-bottom: none; }
.ssr-spec-table th {
    text-align: left;
    padding: 0.62rem 0.75rem 0.62rem 0;
    color: #64748b;
    font-weight: 600;
    width: 40%;
    vertical-align: top;
}
.ssr-spec-table td {
    padding: 0.62rem 0;
    color: #0f172a;
    font-weight: 600;
}

.logistics-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
    align-items: stretch;
}
.logistics-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 14px;
    padding: 1.1rem 1.15rem;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.logistics-card:hover {
    transform: translateY(-2px);
    border-color: var(--primary);
    box-shadow: 0 10px 22px -8px rgba(15, 23, 42, 0.1);
}
.logistics-card-head { display: flex; align-items: center; gap: 0.62rem; }
.logistics-icon-wrap {
    width: 36px;
    height: 36px;
    min-width: 36px;
    border-radius: 9px;
    background: var(--primary-light);
    color: var(--primary-dark);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.94rem;
    flex-shrink: 0;
}
.logistics-card-title {
    font-family: 'Outfit', sans-serif;
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--primary-dark);
    line-height: 1.25;
    margin: 0;
}
.logistics-card-desc {
    font-size: 0.8rem;
    color: #475569;
    line-height: 1.52;
    margin: 0;
}

.ssr-suitable-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.7rem;
}
.ssr-suitable-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    padding: 0.32rem 0.72rem;
    border-radius: 9999px;
    background: var(--primary-light);
    color: var(--primary-dark);
    border: 1px solid var(--border-light);
    font-size: 0.77rem;
    font-weight: 700;
}
.ssr-suitable-pill i { color: var(--primary); font-size: 0.72rem; }

.ssr-gallery-rows {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}
.ssr-gallery-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.85rem;
}
.ssr-gallery-row[hidden] {
    display: none;
}
.ssr-gallery-actions {
    display: flex;
    justify-content: center;
    margin-top: 1.15rem;
}
.ssr-gallery-toggle-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.48rem;
    min-block-size: 40px;
    padding: 0.52rem 1.25rem;
    border-radius: 9999px;
    background: #ffffff;
    border: 1.5px solid #cbd5e1;
    color: var(--primary-dark);
    font-family: 'Outfit', sans-serif;
    font-size: 0.84rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
    transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease, transform 0.16s ease;
}
.ssr-gallery-toggle-btn:hover {
    border-color: var(--primary);
    background: var(--primary-light);
    color: var(--primary-dark);
    transform: translateY(-1px);
}
.ssr-gallery-toggle-btn i {
    color: var(--primary);
    font-size: 0.78rem;
}
.ssr-gallery-card {
    margin: 0;
    border-radius: 12px;
    overflow: hidden;
    aspect-ratio: 4/3;
    background: #e2e8f0;
    border: 1px solid #cbd5e1;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
}
.ssr-gallery-card img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.25s ease; }
.ssr-gallery-card:hover img { transform: scale(1.03); }

/* 5. Native <details> FAQ Accordion (exact match to location.html) */
.loc-faq-grid {
    max-width: 880px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 0.62rem;
}
.faq-accordion-item {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    overflow: hidden;
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.faq-accordion-item[open] {
    border-color: color-mix(in oklab, var(--primary) 55%, #cbd5e1);
    box-shadow: 0 6px 18px -8px rgba(15, 23, 42, 0.08);
}
.faq-accordion-header {
    list-style: none;
    padding: 0.88rem 1.05rem;
    display: flex;
    align-items: center;
    gap: 0.68rem;
    cursor: pointer;
    user-select: none;
    font-family: 'Outfit', sans-serif;
    font-weight: 700;
    font-size: 0.89rem;
    line-height: 1.35;
    color: #0f172a;
    background: #ffffff;
}
.faq-accordion-header::-webkit-details-marker { display: none; }
.faq-accordion-header:hover { background: #f8fafc; }
.faq-marker {
    width: 22px;
    height: 22px;
    min-width: 22px;
    border-radius: 6px;
    background: var(--primary-light);
    color: var(--primary-dark);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.68rem;
    flex-shrink: 0;
}
.faq-marker i { transition: transform 0.2s ease; transform: rotate(-90deg); }
.faq-accordion-item[open] > .faq-accordion-header .faq-marker i { transform: rotate(0deg); }
.faq-accordion-body {
    padding: 0.78rem 1.05rem 0.95rem 2.95rem;
    font-size: 0.83rem;
    color: #475569;
    line-height: 1.6;
    border-top: 1px solid #f1f5f9;
    background: #f8fafc;
}

/* 6. Specialist CTA Banner (exact match to location.html) */
.loc-cta-banner {
    margin-top: 2rem;
    background: linear-gradient(135deg, #0f172a 0%, var(--primary-dark) 100%);
    border-radius: 16px;
    padding: 1.65rem 1.9rem;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1.2rem 1.8rem;
    box-shadow: 0 14px 30px -12px rgba(15, 23, 42, 0.32);
}
.loc-cta-agent {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex: 1 1 460px;
    min-width: 0;
}
.loc-cta-avatar {
    width: 60px;
    height: 60px;
    min-width: 60px;
    border-radius: 9999px;
    object-fit: cover;
    border: 2px solid rgba(255, 255, 255, 0.4);
    background: #ffffff;
}
.loc-cta-role {
    font-size: 0.7rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #86efac;
    margin-bottom: 0.2rem;
}
.loc-cta-copy h2 {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.16rem, 1rem + 0.6vw, 1.4rem);
    font-weight: 800;
    color: #ffffff;
    margin: 0 0 0.3rem;
    line-height: 1.24;
}
.loc-cta-copy p {
    color: rgba(226, 232, 240, 0.9);
    margin: 0;
    font-size: 0.83rem;
    line-height: 1.5;
    max-width: 62ch;
}
.loc-cta-actions {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    flex-wrap: wrap;
    flex-shrink: 0;
}
.loc-cta-actions .btn {
    min-block-size: 38px;
    padding: 0.5rem 1.08rem;
    font-size: 0.82rem;
    font-weight: 700;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
}
.loc-cta-btn-wa { background: #22c55e; border: 1px solid #16a34a; color: #052e16; }
.loc-cta-btn-wa:hover { background: #16a34a; color: #ffffff; }
.loc-cta-btn-owner { background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.36); color: #ffffff; }
.loc-cta-btn-owner:hover { background: #ffffff; color: var(--primary-dark); }

/* 7. Related Parks Dock (matching location.html .loc-parks-dock) */
.loc-parks-dock {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 14px;
    padding: 1rem 1.15rem;
    margin-top: 1.65rem;
}
.loc-parks-dock-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.35rem 0.85rem;
    margin-bottom: 0.7rem;
}
.loc-parks-dock-title {
    font-family: 'Outfit', sans-serif;
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--primary-dark);
    display: inline-flex;
    align-items: center;
    gap: 0.38rem;
    margin: 0;
}
.loc-parks-dock-title i { color: var(--primary); }
.parks-chip-grid { display: flex; flex-wrap: wrap; gap: 0.45rem; }
.park-chip {
    font-family: 'Inter', sans-serif;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    min-block-size: 32px;
    padding: 0.28rem 0.74rem;
    border-radius: 9999px;
    font-size: 0.77rem;
    font-weight: 600;
    color: #334155;
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    text-decoration: none;
    transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.park-chip i { color: var(--primary); font-size: 0.7rem; }
.park-chip:hover { border-color: var(--primary); background: var(--primary-light); color: var(--primary-dark); }

/* 8. Property Detail Hero Media Card */
.prop-hero-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
    gap: 1.6rem;
    align-items: center;
    margin-bottom: 1.35rem;
}
.prop-hero-photo {
    border-radius: 14px;
    overflow: hidden;
    aspect-ratio: 16/10;
    background: #1e293b;
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.32);
}
.prop-hero-photo img { width: 100%; height: 100%; object-fit: cover; }
.prop-hero-price {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(1.5rem, 1.2rem + 1.1vw, 2.05rem);
    font-weight: 800;
    color: #86efac;
    line-height: 1.15;
    margin: 0.65rem 0 0.2rem;
}
.prop-hero-psf { font-size: 0.84rem; color: #cbd5e1; margin-bottom: 0.9rem; }

/* Standard SSR link overlay behavior on .property-card */
.property-card a.ssr-card-img-link { display: block; width: 100%; height: 100%; }
.property-card .property-title a { color: inherit; text-decoration: none; }
.property-card .property-title a:hover { color: var(--primary); }
.property-card .ssr-wa-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    min-width: 38px;
    height: 38px;
    border-radius: 10px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #16a34a;
    transition: background-color 0.16s ease, color 0.16s ease;
}
.property-card .ssr-wa-icon-btn:hover { background: #16a34a; border-color: #16a34a; color: #ffffff; }
.back-to-top {
    position: fixed;
    right: 20px;
    bottom: 22px;
    z-index: 90;
    width: 44px;
    height: 44px;
    border-radius: 9999px;
    border: none;
    background: var(--primary);
    color: #ffffff;
    font-size: 1rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.22);
    opacity: 0;
    pointer-events: none;
    transform: translateY(10px);
    transition: opacity 0.2s ease, transform 0.2s ease, background-color 0.2s ease;
}
.back-to-top.show { opacity: 1; pointer-events: auto; transform: translateY(0); }
.back-to-top:hover { background: var(--primary-dark); }

/* Responsive Breakpoints (matched to location.html & styles.css) */
@media (max-width: 1024px) {
    .location-quick-stats, .logistics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .ssr-two-col, .prop-hero-layout { grid-template-columns: 1fr; }
    .ssr-gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 768px) {
    .city-nav-bar { margin-top: 62px; }
    .city-nav-inner { padding: 0.48rem 0.95rem; gap: 0.35rem; }
    .city-nav-btn--all { margin-inline-start: 0; }
    .city-nav-label { font-size: 0.68rem; }
    .city-nav-btn { min-block-size: 28px; padding: 0.22rem 0.65rem; font-size: 0.74rem; }
    .location-hero { padding: 1.55rem 0 1.45rem; }
    .loc-breadcrumb { font-size: 0.69rem; margin-bottom: 0.55rem; }
    .loc-hero-top { gap: 0.85rem; margin-bottom: 1.05rem; }
    .location-badge-pill { font-size: 0.66rem; padding: 0.2rem 0.6rem; margin-bottom: 0.52rem; }
    .location-hero-title { font-size: 1.38rem; margin-bottom: 0.4rem; }
    .location-hero-tagline { font-size: 0.82rem; line-height: 1.48; }
    .loc-hero-actions { width: 100%; }
    .loc-hero-btn-primary, .loc-hero-btn-wa, .loc-hero-btn-ghost {
        flex: 1 1 auto;
        justify-content: center;
        min-block-size: 36px;
        padding: 0.42rem 0.82rem;
        font-size: 0.77rem;
    }
    .location-quick-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.48rem; }
    .location-stat-card { padding: 0.56rem 0.65rem; gap: 0.48rem; border-radius: 10px; }
    .loc-stat-icon { width: 28px; height: 28px; min-width: 28px; font-size: 0.75rem; border-radius: 7px; }
    .location-stat-val { font-size: 0.79rem; white-space: normal; line-height: 1.2; }
    .location-stat-label { font-size: 0.62rem; }
    section.loc-band { padding: 2rem 0 2.25rem; }
    .loc-section-header { margin-bottom: 1rem; padding-bottom: 0.65rem; }
    .location-section-title { font-size: 1.18rem; }
    .location-section-sub { font-size: 0.78rem; }
    .seo-article-card, .ssr-spec-card { padding: 1rem; border-radius: 12px; }
    .logistics-grid { grid-template-columns: 1fr; gap: 0.68rem; }
    .loc-cta-banner { margin-top: 1.5rem; padding: 1.25rem 1.1rem; border-radius: 14px; }
    .loc-cta-actions { width: 100%; }
    .loc-cta-actions .btn { flex: 1 1 auto; justify-content: center; font-size: 0.78rem; }
}
`.trim();
}

/**
 * Renders the EXACT standardized .property-card markup used on index.html, properties.html, and location.html.
 */
function renderStandardPropertyCardHtml(prop, fallbackParkName, specialist) {
    const propSlug = buildPropertySlug(prop);
    const propUrl = `/property/${encodeURIComponent(propSlug)}`;
    const brochureUrl = `/properties.html?id=${encodeURIComponent(prop.id)}`;
    const isRent = isRentListing(prop);
    const ribbonClass = isRent ? 'rent' : 'sale';
    const ribbonLabel = isRent ? 'Rent' : 'Sale';
    const priceLabel = formatDisplayPrice(prop);
    const photoCount = (prop.images && prop.images.length > 0) ? prop.images.length : 1;
    const photoLabel = `${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}`;
    const propTypeLabel = (prop.type && prop.type !== 'N/A') ? prop.type : 'Industrial Factory';
    const imgAlt = `${prop.title} — ${propTypeLabel} ${isRent ? 'for Rent' : 'for Sale'} in ${prop.park || fallbackParkName || prop.location}, Selangor`;
    const tenureBadgeHtml = (!isRent && prop.tenure)
        ? `<span class="tenure-badge-green">${escapeHtml(prop.tenure.toUpperCase())}</span>`
        : '';
    const featuredBadgeHtml = prop.featured
        ? `<div class="property-top-right-badges"><span class="property-featured-badge" aria-label="Featured Listing"><i class="fa-solid fa-star" aria-hidden="true"></i><span>Featured</span></span></div>`
        : '';

    const fmtArea = (v) => {
        const s = String(v).trim();
        if (/sq|ft|sf|acre|m2|m²/i.test(s)) return s;
        const n = Number(s.replace(/,/g, ''));
        return Number.isFinite(n) && n > 0 ? `${Math.round(n).toLocaleString('en-MY')} sqft` : `${s} sqft`;
    };
    const metaSpecs = [];
    if (isMeaningfulSpec(prop.landArea)) metaSpecs.push({ icon: 'fa-vector-square', label: 'Land', value: fmtArea(prop.landArea) });
    if (isMeaningfulSpec(prop.builtUp)) metaSpecs.push({ icon: 'fa-building', label: 'Build-Up', value: fmtArea(prop.builtUp) });
    if (isMeaningfulSpec(prop.power)) metaSpecs.push({ icon: 'fa-bolt', label: 'Power', value: /amp/i.test(prop.power) ? prop.power : `${prop.power} Amp` });
    if (isMeaningfulSpec(prop.ceilingHeight)) metaSpecs.push({ icon: 'fa-arrows-up-to-line', label: 'Ceiling', value: /ft|m\b/i.test(prop.ceilingHeight) ? prop.ceilingHeight : `${prop.ceilingHeight} ft` });
    if (isMeaningfulSpec(prop.floorLoad)) metaSpecs.push({ icon: 'fa-weight-hanging', label: 'Floor Load', value: /kn|ton/i.test(prop.floorLoad) ? prop.floorLoad : `${prop.floorLoad} kN/m²` });
    if (isMeaningfulSpec(prop.lift)) metaSpecs.push({ icon: 'fa-elevator', label: 'Lift', value: prop.lift });

    const compactPrimarySpec = isMeaningfulSpec(prop.builtUp) ? fmtArea(prop.builtUp) : (isMeaningfulSpec(prop.landArea) ? fmtArea(prop.landArea) : 'Specs');
    const waUrl = buildWhatsAppUrl(
        specialist,
        `Hi${specialist && specialist.name ? ` ${specialist.name}` : ''}, I'm interested in "${prop.title}" (${priceLabel}) in ${prop.park || prop.location}. Link: ${SITE_ORIGIN}${propUrl}`
    );

    return `
    <article class="property-card" data-href="${escapeHtml(propUrl)}">
        <div class="property-img-wrapper">
            <div class="property-ribbon ${ribbonClass}">${ribbonLabel}</div>
            ${featuredBadgeHtml}
            <a href="${escapeHtml(propUrl)}" class="ssr-card-img-link" aria-label="${escapeHtml(prop.title)}">
                <img src="${escapeHtml(prop.primaryImage)}" alt="${escapeHtml(imgAlt)}" width="640" height="400" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='/assets/images/hero.jpg';">
            </a>
            <div class="property-img-footer">
                <span class="property-type-pill">${escapeHtml(propTypeLabel)}</span>
                <a href="${escapeHtml(propUrl)}" class="photo-view-trigger" aria-label="View ${escapeHtml(photoLabel)} of ${escapeHtml(prop.title)}">
                    <i class="fa-regular fa-images" aria-hidden="true"></i><span>${escapeHtml(photoLabel)}</span>
                </a>
            </div>
        </div>
        <div class="property-content">
            <div class="property-price-row">
                <div class="property-price">${escapeHtml(priceLabel)}</div>
                ${tenureBadgeHtml}
            </div>
            <h3 class="property-title"><a href="${escapeHtml(propUrl)}">${escapeHtml(prop.title)}</a></h3>
            <div class="property-location">
                <div class="property-location-main">
                    <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                    <span class="property-city-name">${escapeHtml(prop.location || 'Selangor')}, Selangor</span>
                </div>
            </div>
            ${(prop.park || prop.road) ? `
            <div class="property-address-stack">
                ${prop.park ? `<div class="property-park-text"><i class="fa-solid fa-industry" aria-hidden="true"></i><span>${escapeHtml(prop.park)}</span></div>` : ''}
                ${prop.road ? `<div class="property-road-text"><i class="fa-solid fa-road" aria-hidden="true"></i><span class="property-road-name">${escapeHtml(prop.road)}</span></div>` : ''}
            </div>` : ''}
            <a href="${escapeHtml(propUrl)}" class="mobile-compact-specs-bar" style="text-decoration:none">
                <span class="mobile-compact-spec-pill">
                    <i class="fa-solid fa-building" aria-hidden="true"></i>
                    <span>${escapeHtml(compactPrimarySpec)}</span>
                </span>
                <span class="mobile-expand-hint">
                    <span>Details</span><i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i>
                </span>
            </a>
            ${metaSpecs.length ? `
            <div class="property-meta">
                ${metaSpecs.slice(0, 4).map(spec => `
                <div class="meta-item" title="${escapeHtml(spec.label)}: ${escapeHtml(spec.value)}">
                    <span class="meta-item-icon" aria-hidden="true"><i class="fa-solid ${spec.icon}"></i></span>
                    <span class="meta-item-body">
                        <span class="meta-item-label">${escapeHtml(spec.label)}</span>
                        <span class="meta-item-value">${escapeHtml(spec.value)}</span>
                    </span>
                </div>`).join('')}
            </div>` : ''}
        </div>
        <footer class="property-card-action">
            <div class="card-action-row">
                <a href="${escapeHtml(propUrl)}" class="btn btn-primary enquire-now-btn">
                    <span>View Specs</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                </a>
                <a href="${escapeHtml(brochureUrl)}" class="property-brochure-btn" title="View &amp; Download Property E-Brochure">
                    <i class="fa-solid fa-file-pdf" aria-hidden="true"></i><span>Brochure</span>
                </a>
                <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="ssr-wa-icon-btn" title="WhatsApp Specialist" aria-label="WhatsApp about ${escapeHtml(prop.title)}">
                    <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                </a>
            </div>
        </footer>
    </article>`;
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
        branding = {},
        activeCitySlug = '',
        featuredParks = null,
        bodyHtml,
        whatsappUrl = 'https://wa.me/60163117162'
    } = opts;
    const footerParksToRender = Array.isArray(featuredParks)
        ? featuredParks
        : FOOTER_FEATURED_PARKS;

    const cleanOgImage = ogImage || `${SITE_ORIGIN}/assets/images/hero.jpg`;
    const companyName = branding.companyName || 'MyFactorySpace';
    const logoUrl = branding.logoUrl || `${SITE_ORIGIN}/assets/branding/company_logo.png`;
    const logoH = branding.logoHeight || 66;
    const navLogoH = Math.round(logoH * 1.58);
    const footerLogoH = Math.round(logoH * 1.25);
    const contactEmail = branding.contactEmail || 'info@MyFactorySpace.com';
    const contactPhone = branding.contactPhone || '+60 3-9054 8582';
    const contactAddress = branding.contactAddress || 'No. 2-3, Jalan Radin Anum 2, Bandar Baru Sri Petaling, 57000 Kuala Lumpur';
    const copyrightText = branding.copyright || `© ${new Date().getUTCFullYear()} ${companyName} Real Estate. All rights reserved.`;
    const fbUrl = branding.facebook || 'https://www.facebook.com/myfactoryspacemy';
    const igUrl = branding.instagram || 'https://www.instagram.com/myfactoryspacemy/';
    const showInsights = branding.insightsEnabled !== false;

    const jsonLdBlock = jsonLdGraph.length > 0
        ? `<script type="application/ld+json">${safeJsonLd({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>`
        : '';

    const cityHubs = [
        { slug: 'petaling-jaya', label: 'Petaling Jaya', icon: 'fa-city' },
        { slug: 'subang-jaya', label: 'Subang Jaya', icon: 'fa-warehouse' },
        { slug: 'shah-alam', label: 'Shah Alam', icon: 'fa-industry' },
        { slug: 'klang', label: 'Klang', icon: 'fa-anchor' }
    ];

    return `<!DOCTYPE html>
<html lang="en-MY">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta name="theme-color" content="${escapeHtml(branding.primaryDarkColor || '#0f172a')}">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="${escapeHtml(robots)}">
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <link rel="alternate" type="text/markdown" title="LLM Context (llms.txt)" href="${SITE_ORIGIN}/llms.txt">
    <link rel="alternate" type="text/markdown" title="LLM Full Dataset (llms-full.txt)" href="${SITE_ORIGIN}/llms-full.txt">
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" type="image/png" sizes="48x48" href="/assets/icons/favicon-48x48.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="manifest" href="/assets/icons/site.webmanifest">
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
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" crossorigin="anonymous">
    <link rel="stylesheet" href="/css/styles.css?v=125">
    ${jsonLdBlock}
    <style>${buildBrandVarsCss(branding)}
${buildStandardEditorialCss()}</style>
    <script>
    (function(){
        try{
            var s = localStorage.getItem('industria_branding_settings');
            var b = s ? JSON.parse(s) : null;
            if (!b) {
                var g = localStorage.getItem('industria_settings');
                if (g) { var p = JSON.parse(g); b = p ? p.branding : null; }
            }
            if (!b) return;
            var root = document.documentElement;
            function toRgba(hex, a){
                hex = String(hex||'').replace('#','');
                if (hex.length===3) hex = hex.split('').map(function(c){return c+c;}).join('');
                if (hex.length!==6) return null;
                var n = parseInt(hex,16); if (isNaN(n)) return null;
                return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
            }
            if (b.primaryColor) {
                root.style.setProperty('--primary', b.primaryColor);
                root.style.setProperty('--secondary', b.primaryColor);
                var pl = toRgba(b.primaryColor, 0.15); if (pl) root.style.setProperty('--primary-light', pl);
                var bl = toRgba(b.primaryColor, 0.12); if (bl) root.style.setProperty('--border-light', bl);
                var pg = toRgba(b.primaryColor, 0.35); if (pg) root.style.setProperty('--primary-glow', pg);
                var he = toRgba(b.primaryColor, 0.65); if (he) root.style.setProperty('--hero-gradient-end', he);
            }
            if (b.primaryDarkColor) {
                root.style.setProperty('--primary-dark', b.primaryDarkColor);
                var hs = toRgba(b.primaryDarkColor, 0.88); if (hs) root.style.setProperty('--hero-gradient-start', hs);
            }
            if (b.accentColor) root.style.setProperty('--accent', b.accentColor);
        }catch(_){}
    })();
    </script>
</head>
<body>

    <!-- Standard MyFactorySpace Header Navigation -->
    <nav class="navbar" id="navbar">
        <div class="container">
            <a href="/" class="nav-brand" id="main-nav-brand" aria-label="${escapeHtml(companyName)} Home">
                <img src="${escapeHtml(logoUrl)}" data-brand-logo="true" alt="${escapeHtml(companyName)}" fetchpriority="high" decoding="sync" style="height:${navLogoH}px;width:auto;max-width:310px;object-fit:contain;vertical-align:middle;" onerror="this.onerror=null;this.src='/assets/branding/company_logo.png';">
            </a>
            <ul class="nav-links" id="nav-links">
                <li><a href="/">Home</a></li>
                <li class="nav-item-dropdown">
                    <a href="/properties.html" class="nav-dropdown-toggle active">
                        Properties <i class="fa-solid fa-chevron-down nav-dropdown-arrow" aria-hidden="true"></i>
                    </a>
                    <div class="nav-dropdown-menu">
                        <a href="/properties.html" class="dropdown-link-main">
                            <div class="dropdown-icon-box"><i class="fa-solid fa-warehouse" aria-hidden="true"></i></div>
                            <div class="dropdown-link-text">
                                <span class="dropdown-link-title">All Properties</span>
                                <span class="dropdown-link-sub">Browse verified factories &amp; warehouses</span>
                            </div>
                        </a>
                        <div class="dropdown-divider"></div>
                        <div class="dropdown-section-title">
                            <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
                            <span>Location</span>
                        </div>
                        <div class="dropdown-cities-grid">
                            <a href="/location.html?city=petaling-jaya" class="dropdown-city-item"><span class="dropdown-city-dot"></span><span>Petaling Jaya</span></a>
                            <a href="/location.html?city=subang-jaya" class="dropdown-city-item"><span class="dropdown-city-dot"></span><span>Subang Jaya</span></a>
                            <a href="/location.html?city=shah-alam" class="dropdown-city-item"><span class="dropdown-city-dot"></span><span>Shah Alam</span></a>
                            <a href="/location.html?city=klang" class="dropdown-city-item"><span class="dropdown-city-dot"></span><span>Klang</span></a>
                        </div>
                        <a href="/#cities-section" class="dropdown-explore-all">
                            <span>Explore All Locations</span>
                            <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                        </a>
                    </div>
                </li>
                <li><a href="/#services">Services</a></li>
                ${showInsights ? '<li><a href="/insights.html">Insights</a></li>' : ''}
                <li><a href="/#about">Why Choose Us</a></li>
                <li><a href="/#who-we-are">Who Are We</a></li>
                <li><a href="/#owner-section">Property Owners</a></li>
                <li><a href="/#contact">Contact</a></li>
            </ul>
            <div class="nav-actions">
                <a href="/#owner-section" class="btn nav-cta-btn">
                    <i class="fa-solid fa-house-chimney-user" aria-hidden="true"></i> <span>List <strong>Property</strong></span>
                </a>
                <button type="button" class="mobile-toggle" id="mobile-toggle" aria-label="Toggle menu" aria-expanded="false">
                    <i class="fa-solid fa-bars" aria-hidden="true"></i>
                </button>
            </div>
        </div>
    </nav>

    <!-- Standardized City Hub Switcher Bar -->
    <nav class="city-nav-bar" aria-label="Industrial city landing pages">
        <div class="container city-nav-inner">
            <span class="city-nav-label">
                <i class="fa-solid fa-location-dot" aria-hidden="true"></i> Hubs:
            </span>
            ${cityHubs.map(c => `
                <a href="/location.html?city=${c.slug}" class="city-nav-btn${activeCitySlug === c.slug ? ' active' : ''}">
                    <i class="fa-solid ${c.icon}" aria-hidden="true"></i> ${escapeHtml(c.label)}
                </a>
            `).join('')}
            <a href="/properties.html" class="city-nav-btn city-nav-btn--all">
                <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> All Klang Valley
            </a>
        </div>
    </nav>

    <main>
        ${bodyHtml}
    </main>

    <!-- Standardized MyFactorySpace Site Footer -->
    <footer>
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <h3 id="main-footer-brand">
                        <img src="${escapeHtml(logoUrl)}" data-brand-logo="true" alt="${escapeHtml(companyName)}" loading="lazy" style="height:${footerLogoH}px;width:auto;max-width:240px;object-fit:contain;vertical-align:middle;filter:brightness(0) invert(1);" onerror="this.onerror=null;this.src='/assets/branding/company_logo.png';">
                    </h3>
                    <p>Your trusted partner for industrial real estate solutions in the Klang Valley.</p>
                    <div class="social-links">
                        <a href="${escapeHtml(fbUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i></a>
                        <a href="${escapeHtml(igUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i class="fa-brands fa-instagram" aria-hidden="true"></i></a>
                        <a href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i></a>
                    </div>
                </div>

                <div class="footer-links">
                    <h4>Coverage Areas</h4>
                    <ul>
                        <li><a href="/location.html?city=petaling-jaya">Petaling Jaya</a></li>
                        <li><a href="/location.html?city=subang-jaya">Subang Jaya</a></li>
                        <li><a href="/location.html?city=shah-alam">Shah Alam</a></li>
                        <li><a href="/location.html?city=klang">Klang</a></li>
                    </ul>
                </div>

                <div class="footer-links">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="/">Home</a></li>
                        <li><a href="/properties.html">Properties</a></li>
                        ${showInsights ? '<li><a href="/insights.html">Market Insights</a></li>' : ''}
                        <li><a href="/#about">About Us</a></li>
                        <li><a href="/#services">Services</a></li>
                    </ul>
                </div>

                <div class="footer-links">
                    <h4>Contact Us</h4>
                    <ul>
                        <li><a href="mailto:${escapeHtml(contactEmail)}"><i class="fa-solid fa-envelope" style="margin-right:8px;" aria-hidden="true"></i> ${escapeHtml(contactEmail)}</a></li>
                        <li><a href="tel:${escapeHtml(contactPhone.replace(/[^\d+]/g, ''))}"><i class="fa-solid fa-phone" style="margin-right:8px;" aria-hidden="true"></i> ${escapeHtml(contactPhone)}</a></li>
                        <li><i class="fa-solid fa-location-dot" style="margin-right:8px; color:var(--accent);" aria-hidden="true"></i> ${escapeHtml(contactAddress)}</li>
                    </ul>
                </div>
            </div>

            ${footerParksToRender.length > 0 ? `
            <div class="footer-parks-bar" aria-label="Popular Industrial Parks">
                <h4>Featured Klang Valley Industrial Parks</h4>
                <div class="footer-parks-list footer-parks-grouped">
                    ${(() => {
                        const normSec = (raw) => String(raw || '').replace(/\s*\([^)]*\)/g, '').split('/')[0].trim() || 'Other Areas';
                        const groups = new Map();
                        for (const p of footerParksToRender) {
                            const sec = normSec(p.section);
                            if (!groups.has(sec)) groups.set(sec, []);
                            groups.get(sec).push(p);
                        }
                        return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([sec, items]) => `
                        <div class="footer-park-section-row">
                            <span class="footer-park-section-label">${escapeHtml(sec)}</span>
                            <div class="footer-park-section-pills">
                                ${items.map(p => `<a href="${escapeHtml(p.href)}"${p.isAlt ? ' class="footer-park-pill-alt"' : ''}>${p.isAlt ? '<span class="footer-park-alt-arrow" aria-hidden="true">↳</span>' : ''}${escapeHtml(p.label)}</a>`).join('')}
                            </div>
                        </div>`).join('');
                    })()}
                </div>
            </div>` : ''}

            <div class="footer-bottom">
                ${escapeHtml(copyrightText)}
            </div>
        </div>
    </footer>

    <!-- Floating Back-to-Top Button matching main site -->
    <button type="button" id="backToTop" class="back-to-top" aria-label="Back to top" title="Back to top">
        <i class="fa-solid fa-arrow-up" aria-hidden="true"></i>
    </button>

    <script>
    (function(){
        var nav = document.getElementById('navbar');
        var toggle = document.getElementById('mobile-toggle');
        var links = document.getElementById('nav-links');
        var btt = document.getElementById('backToTop');
        if (toggle && links) {
            toggle.addEventListener('click', function(){
                var open = links.classList.toggle('active');
                toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            links.querySelectorAll('a').forEach(function(a){
                if (a.classList.contains('nav-dropdown-toggle')) return;
                a.addEventListener('click', function(){
                    links.classList.remove('active');
                    toggle.setAttribute('aria-expanded', 'false');
                });
            });
            var ddToggle = links.querySelector('.nav-dropdown-toggle');
            var ddParent = links.querySelector('.nav-item-dropdown');
            if (ddToggle && ddParent) {
                ddToggle.addEventListener('click', function(e){
                    if (window.innerWidth <= 992) {
                        e.preventDefault();
                        ddParent.classList.toggle('open');
                    }
                });
            }
        }
        window.addEventListener('scroll', function(){
            if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);
            if (btt) btt.classList.toggle('show', window.scrollY > 360);
        }, { passive: true });
        if (btt) {
            btt.addEventListener('click', function(){
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    })();
    </script>
    <script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <script defer src="/js/supabase-client.js?v=53"></script>
    <script defer src="/js/visit-tracker.js?v=4"></script>
</body>
</html>`;
}

module.exports = {
    FOOTER_FEATURED_PARKS,
    renderStandardPropertyCardHtml,
    renderSsrPage
};
