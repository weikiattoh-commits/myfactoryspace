'use strict';

/**
 * Vercel Serverless Function: Server-Rendered Industrial Property Detail Page
 *
 * Route: /property/:slug -> rewritten to /api/property-page?slug=:slug
 *
 * Standardized with www.myfactoryspace.com UI/UX while delivering full crawlable SSR HTML,
 * rich WhatsApp/Facebook OG image cards, RealEstateListing/Offer JSON-LD, and seamless
 * 1-click access to the interactive brochure & map on /properties.html?id=<id>.
 */

const {
    SITE_ORIGIN,
    loadCatalogData,
    escapeHtml,
    slugify,
    parseNumericPrice,
    isRentListing,
    formatDisplayPrice,
    isActiveStatus,
    buildPropertySlug,
    resolveAgentForProperty,
    getCurrentMonthYear,
    isMeaningfulSpec,
    buildWhatsAppUrl
} = require('./_supabase');

const {
    PARK_PROFILES,
    findCuratedParkByName,
    getCanonicalParkSlug,
    propertyBelongsToPark,
    getFooterFeaturedParks
} = require('./_park-profiles');

const {
    FOOTER_FEATURED_PARKS,
    renderStandardPropertyCardHtml,
    renderSsrPage
} = require('./_ssr-layout');

function extractRawSlug(req) {
    const querySlug = req.query && req.query.slug ? String(req.query.slug).trim() : '';
    if (querySlug) return decodeURIComponent(querySlug).replace(/^\/+|\/+$/g, '');
    try {
        const u = new URL(req.url || '/', SITE_ORIGIN);
        const qp = u.searchParams.get('slug');
        if (qp) return qp.trim().replace(/^\/+|\/+$/g, '');
        const parts = u.pathname.replace(/^\/+|\/+$/g, '').split('/');
        if (parts[0] === 'property' && parts[1]) return decodeURIComponent(parts[1]).trim();
    } catch (_) {}
    return '';
}

function findPropertyBySlug(properties, rawSlug) {
    if (!rawSlug || !Array.isArray(properties) || properties.length === 0) return null;
    const lower = rawSlug.toLowerCase();

    for (const p of properties) {
        if (buildPropertySlug(p).toLowerCase() === lower) return p;
    }
    for (const p of properties) {
        if (p.id && String(p.id).toLowerCase() === lower) return p;
    }

    const sortedByIdLen = [...properties]
        .filter(p => p && p.id)
        .sort((a, b) => String(b.id).length - String(a.id).length);

    for (const p of sortedByIdLen) {
        const idLower = String(p.id).toLowerCase();
        if (lower.endsWith(`-${idLower}`)) return p;
    }
    return null;
}

function parseSqft(val) {
    if (!val) return null;
    const cleaned = String(val).replace(/,/g, '');
    const m = cleaned.match(/(\d+(?:\.\d+)?)/);
    if (!m) return null;
    const n = parseFloat(m[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
}

function computePsfLabel(prop) {
    const priceNum = parseNumericPrice(prop.price);
    if (!priceNum) return '';
    const areaNum = parseSqft(prop.builtUp) || parseSqft(prop.landArea);
    if (!areaNum) return '';
    const psf = priceNum / areaNum;
    if (!Number.isFinite(psf) || psf <= 0) return '';
    return isRentListing(prop)
        ? `RM ${psf.toFixed(2)} psf / month`
        : `RM ${Math.round(psf).toLocaleString('en-MY')} psf`;
}

function renderNotFoundPage(branding) {
    return renderSsrPage({
        title: 'Property Listing Not Found | MyFactorySpace',
        description: 'This industrial property listing may have been sold, rented, or updated. Browse active factories and warehouses across Shah Alam, Subang Jaya, Petaling Jaya, and Klang.',
        canonicalUrl: `${SITE_ORIGIN}/properties.html`,
        robots: 'noindex, follow',
        branding,
        bodyHtml: `
        <section class="location-hero" style="background-image:url('/assets/images/drone_shahalam.jpg')">
            <div class="location-hero-overlay"></div>
            <div class="container location-hero-content">
                <div class="loc-hero-top">
                    <div class="loc-hero-copy">
                        <div class="location-badge-pill"><i class="fa-solid fa-warehouse" aria-hidden="true"></i> <span>Listing Update</span></div>
                        <h1 class="location-hero-title">Listing No Longer Available</h1>
                        <p class="location-hero-tagline">This industrial property may have been sold, leased, or updated. Browse our latest verified factories and warehouses below.</p>
                    </div>
                    <div class="loc-hero-actions">
                        <a href="/properties.html" class="loc-hero-btn-primary"><span>Browse Active Listings</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                        <a href="/parks/i-parc-2-shah-alam" class="loc-hero-btn-ghost"><span>Explore i-Parc 2</span></a>
                    </div>
                </div>
            </div>
        </section>
        <section class="loc-band">
            <div class="container">
                <div class="loc-parks-dock" style="margin-top:0">
                    <div class="loc-parks-dock-head">
                        <h2 class="loc-parks-dock-title"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> <span>Explore Klang Valley Industrial Parks</span></h2>
                    </div>
                    <div class="parks-chip-grid">
                        ${PARK_PROFILES.slice(0, 10).map(p => `<a href="/parks/${escapeHtml(p.slug)}" class="park-chip"><i class="fa-solid fa-map-pin" aria-hidden="true"></i><span>${escapeHtml(p.displayName)}</span></a>`).join('')}
                    </div>
                </div>
            </div>
        </section>`
    });
}

async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET, HEAD');
        res.end('Method Not Allowed');
        return;
    }

    const rawSlug = extractRawSlug(req);
    const catalog = await loadCatalogData();
    const { properties, parks, agents, branding } = catalog;
    const dateInfo = getCurrentMonthYear();

    const prop = findPropertyBySlug(properties, rawSlug);
    if (!prop) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, s-maxage=120');
        res.end(req.method === 'HEAD' ? '' : renderNotFoundPage(branding));
        return;
    }

    const canonicalSlug = buildPropertySlug(prop);
    const canonicalUrl = `${SITE_ORIGIN}/property/${encodeURIComponent(canonicalSlug)}`;

    if (rawSlug && rawSlug !== canonicalSlug) {
        res.statusCode = 301;
        res.setHeader('Location', canonicalUrl);
        res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
        res.end();
        return;
    }

    const active = isActiveStatus(prop);
    const isRent = isRentListing(prop);
    const transactionLabel = isRent ? 'For Rent' : 'For Sale';
    const priceLabel = formatDisplayPrice(prop);
    const numericPrice = parseNumericPrice(prop.price);
    const psfLabel = computePsfLabel(prop);
    const city = prop.location || 'Selangor';
    const citySlug = slugify(city) || 'shah-alam';
    const curatedPark = findCuratedParkByName(prop.park || prop.title, city);
    const parkName = prop.park || (curatedPark ? curatedPark.name : '');
    const parkSlug = parkName ? getCanonicalParkSlug(parkName, city) : '';
    const parkUrl = parkSlug ? `/parks/${encodeURIComponent(parkSlug)}` : `/location.html?city=${encodeURIComponent(citySlug)}`;

    const specialist = resolveAgentForProperty(prop, agents, parks);
    const waMessage = `Hi ${specialist.name}, I'm interested in "${prop.title}" (${priceLabel}) at ${parkName || city}. Link: ${canonicalUrl}`;
    const waUrl = buildWhatsAppUrl(specialist, waMessage);
    const brochureUrl = `/properties.html?id=${encodeURIComponent(prop.id)}`;

    const titleParts = [prop.title];
    if (prop.type && !prop.title.toLowerCase().includes(prop.type.toLowerCase())) {
        titleParts.push(prop.type);
    }
    titleParts.push(transactionLabel);
    if (city && !prop.title.toLowerCase().includes(city.toLowerCase())) {
        titleParts.push(`in ${city}`);
    }
    const metaTitle = `${titleParts.join(' ')} — ${priceLabel} | MyFactorySpace`;

    const descBits = [
        `${prop.title} (${prop.type}) ${transactionLabel.toLowerCase()} in ${[parkName, city, 'Selangor'].filter(Boolean).join(', ')}.`,
        `Asking ${priceLabel}${psfLabel ? ` (${psfLabel})` : ''}.`,
        prop.builtUp ? `Built-up: ${prop.builtUp}.` : '',
        prop.landArea ? `Land: ${prop.landArea}.` : '',
        prop.tenure ? `${prop.tenure}.` : '',
        prop.power ? `Power: ${prop.power}.` : '',
        `Verified by ${specialist.name}${specialist.ren ? ` (${specialist.ren})` : ''} at MyFactorySpace.`
    ].filter(Boolean);
    const metaDesc = descBits.join(' ').slice(0, 220);

    const robots = active
        ? 'index, follow, max-image-preview:large, max-snippet:-1'
        : 'noindex, follow';

    const specRows = [
        ['Asking Price', `${escapeHtml(priceLabel)}${psfLabel ? ` (${escapeHtml(psfLabel)})` : ''}`],
        ['Transaction Type', escapeHtml(transactionLabel)],
        ['Property Type', escapeHtml(prop.type)],
        ['Industrial Park', parkName ? `<a href="${escapeHtml(parkUrl)}" style="color:var(--primary-dark);text-decoration:underline">${escapeHtml(parkName)}</a>` : ''],
        ['Alternative Park', prop.alternativePark ? escapeHtml(prop.alternativePark) : ''],
        ['City / Area', `${escapeHtml(city)}, Selangor`],
        ['Road / Address', prop.road ? escapeHtml(prop.road) : ''],
        ['Land Tenure', prop.tenure ? escapeHtml(prop.tenure) : ''],
        ['Land Area', isMeaningfulSpec(prop.landArea) ? escapeHtml(prop.landArea) : ''],
        ['Built-Up Area', isMeaningfulSpec(prop.builtUp) ? escapeHtml(prop.builtUp) : ''],
        ['Power Supply', isMeaningfulSpec(prop.power) ? escapeHtml(/amp/i.test(prop.power) ? prop.power : `${prop.power} Amp`) : ''],
        ['Ceiling Height', isMeaningfulSpec(prop.ceilingHeight) ? escapeHtml(/ft|m\b/i.test(prop.ceilingHeight) ? prop.ceilingHeight : `${prop.ceilingHeight} ft`) : ''],
        ['Floor Loading', isMeaningfulSpec(prop.floorLoad) ? escapeHtml(/kn|ton/i.test(prop.floorLoad) ? prop.floorLoad : `${prop.floorLoad} kN/m²`) : ''],
        ['Loading Bay', isMeaningfulSpec(prop.loadingBay) ? escapeHtml(prop.loadingBay) : ''],
        ['Cargo / Service Lift', isMeaningfulSpec(prop.lift) ? escapeHtml(prop.lift) : ''],
        ['Approved Usage', isMeaningfulSpec(prop.usage) ? escapeHtml(prop.usage) : ''],
        ['Listing Status', escapeHtml(prop.status || 'Active')]
    ].filter(([, val]) => val && String(val).trim() !== '');

    const suitableList = Array.isArray(prop.suitableFor) && prop.suitableFor.length > 0
        ? prop.suitableFor.map(s => (typeof s === 'string' ? s : (s && s.label ? s.label : ''))).filter(Boolean)
        : (curatedPark && curatedPark.suitableFor ? curatedPark.suitableFor : []);

    const activeOthers = properties.filter(p => p && p.id !== prop.id && isActiveStatus(p));
    const sameParkRelated = parkName
        ? activeOthers.filter(p => propertyBelongsToPark(p, parkName, curatedPark))
        : [];
    const sameCityRelated = activeOthers.filter(p =>
        !sameParkRelated.includes(p) &&
        String(p.location || '').toLowerCase().includes(city.toLowerCase())
    );
    const relatedListings = [...sameParkRelated, ...sameCityRelated].slice(0, 3);

    const galleryImages = prop.images && prop.images.length > 0 ? prop.images : [prop.primaryImage];
    const leadAlt = `${prop.title} — ${prop.type} ${transactionLabel} in ${parkName || city}, Selangor`;

    const breadcrumbs = [
        { name: 'Home', item: `${SITE_ORIGIN}/` },
        { name: city, item: `${SITE_ORIGIN}/location.html?city=${encodeURIComponent(citySlug)}` }
    ];
    if (parkName && parkSlug) {
        breadcrumbs.push({ name: parkName, item: `${SITE_ORIGIN}/parks/${encodeURIComponent(parkSlug)}` });
    }
    breadcrumbs.push({ name: prop.title, item: canonicalUrl });

    const listingSchema = {
        '@type': 'RealEstateListing',
        '@id': `${canonicalUrl}#listing`,
        name: prop.title,
        description: prop.description || metaDesc,
        url: canonicalUrl,
        datePosted: (prop.createdAt || dateInfo.isoDate).slice(0, 10),
        dateModified: (prop.updatedAt || prop.createdAt || dateInfo.isoDate).slice(0, 10),
        image: galleryImages.slice(0, 8),
        address: {
            '@type': 'PostalAddress',
            streetAddress: [prop.road, parkName].filter(Boolean).join(', ') || undefined,
            addressLocality: city,
            addressRegion: 'Selangor',
            addressCountry: 'MY'
        }
    };

    const builtUpNum = parseSqft(prop.builtUp);
    if (builtUpNum) {
        listingSchema.floorSize = {
            '@type': 'QuantitativeValue',
            value: builtUpNum,
            unitCode: 'FTK'
        };
    }

    if (numericPrice) {
        listingSchema.offers = {
            '@type': 'Offer',
            price: numericPrice,
            priceCurrency: 'MYR',
            availability: active ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
            url: canonicalUrl,
            businessFunction: isRent ? 'http://purl.org/goodrelations/v1#LeaseOut' : 'http://purl.org/goodrelations/v1#Sell'
        };
    }

    const jsonLdGraph = [
        {
            '@type': 'RealEstateAgent',
            '@id': `${SITE_ORIGIN}/#organization`,
            name: branding.companyName || 'MyFactorySpace',
            url: SITE_ORIGIN,
            logo: branding.logoUrl,
            telephone: branding.contactPhone,
            email: branding.contactEmail
        },
        {
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbs.map((b, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: b.name,
                item: b.item
            }))
        },
        listingSchema
    ];

    const bodyHtml = `
    <!-- Standardized Property Hero -->
    <section class="location-hero" style="background-image:url('${escapeHtml(galleryImages[0])}')">
        <div class="location-hero-overlay"></div>
        <div class="container location-hero-content">
            <nav class="loc-breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a>
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                <a href="/location.html?city=${encodeURIComponent(citySlug)}">${escapeHtml(city)}</a>
                ${parkName && parkSlug ? `<i class="fa-solid fa-chevron-right" aria-hidden="true"></i><a href="${escapeHtml(parkUrl)}">${escapeHtml(parkName)}</a>` : ''}
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                <span aria-current="page">${escapeHtml(prop.title)}</span>
            </nav>

            <div class="prop-hero-layout">
                <div>
                    <div class="location-badge-pill">
                        <i class="fa-solid fa-tag" aria-hidden="true"></i>
                        <span>${escapeHtml([transactionLabel.toUpperCase(), prop.tenure, prop.type, !active ? prop.status : ''].filter(Boolean).join(' • '))}</span>
                    </div>
                    <h1 class="location-hero-title">${escapeHtml(prop.title)}</h1>
                    <p class="location-hero-tagline">
                        <i class="fa-solid fa-location-dot" style="margin-right:6px;color:#fcd34d" aria-hidden="true"></i>
                        ${escapeHtml([prop.road, parkName, city, 'Selangor'].filter(Boolean).join(', '))}
                    </p>
                    <div class="prop-hero-price">${escapeHtml(priceLabel)}</div>
                    ${psfLabel ? `<div class="prop-hero-psf">${escapeHtml(psfLabel)}</div>` : '<div style="height:0.65rem"></div>'}
                    <div class="loc-hero-actions">
                        <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="loc-hero-btn-wa">
                            <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>WhatsApp ${escapeHtml(specialist.name)}</span>
                        </a>
                        <a href="${escapeHtml(brochureUrl)}" class="loc-hero-btn-primary">
                            <i class="fa-solid fa-file-pdf" aria-hidden="true"></i> <span>HD Brochure &amp; Map</span>
                        </a>
                        ${parkName && parkSlug ? `<a href="${escapeHtml(parkUrl)}" class="loc-hero-btn-ghost"><i class="fa-solid fa-industry" aria-hidden="true"></i> <span>All ${escapeHtml(parkName)} Units</span></a>` : ''}
                    </div>
                </div>
                <div class="prop-hero-photo">
                    <img src="${escapeHtml(galleryImages[0])}" alt="${escapeHtml(leadAlt)}" width="800" height="500" fetchpriority="high" decoding="async" onerror="this.onerror=null;this.src='/assets/images/hero.jpg';">
                </div>
            </div>

            <div class="location-quick-stats">
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-building"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(isMeaningfulSpec(prop.builtUp) ? (/sq|ft|sf|acre|m2|m²/i.test(prop.builtUp) ? prop.builtUp : `${prop.builtUp} sqft`) : 'Upon Request')}</div>
                        <div class="location-stat-label">Built-Up Area</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-vector-square"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(isMeaningfulSpec(prop.landArea) ? (/sq|ft|sf|acre|m2|m²/i.test(prop.landArea) ? prop.landArea : `${prop.landArea} sqft`) : 'Upon Request')}</div>
                        <div class="location-stat-label">Land Area</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-bolt"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(isMeaningfulSpec(prop.power) ? (/amp/i.test(prop.power) ? prop.power : `${prop.power} Amp`) : '3-Phase Supply')}</div>
                        <div class="location-stat-label">Power Supply</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-file-contract"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(prop.tenure || 'Industrial Title')}</div>
                        <div class="location-stat-label">Land Tenure</div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    ${galleryImages.length > 1 ? `
    <section class="loc-band">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">Verified Property Photos (${galleryImages.length})</h2>
                <p class="location-section-sub">Actual exterior facade, internal warehouse floor, and loading bay views for ${escapeHtml(prop.title)}.</p>
            </div>
            <div class="ssr-gallery-grid">
                ${galleryImages.slice(0, 8).map((img, idx) => `
                <figure class="ssr-gallery-card">
                    <img src="${escapeHtml(img)}" alt="${escapeHtml(`${prop.title} — Photo ${idx + 1} (${parkName || city})`)}" width="420" height="315" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='/assets/images/hero.jpg';">
                </figure>`).join('')}
            </div>
        </div>
    </section>` : ''}

    <!-- Technical Specs, Overview & Assigned Specialist -->
    <section class="loc-band${galleryImages.length > 1 ? ' loc-band--tinted' : ''}">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">Property Specifications &amp; Highlights</h2>
                <p class="location-section-sub">Complete technical details verified by MyFactorySpace industrial specialists.</p>
            </div>

            <div class="ssr-two-col">
                <div class="ssr-spec-card">
                    <div class="seo-article-title" style="margin-bottom:0.65rem">
                        <i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>
                        <span>Full Building Specifications</span>
                    </div>
                    <table class="ssr-spec-table">
                        <tbody>
                            ${specRows.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${v}</td></tr>`).join('')}
                        </tbody>
                    </table>
                </div>

                <article class="seo-article-card">
                    <div class="seo-article-title">
                        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                        <span>Property Overview</span>
                    </div>
                    <div class="seo-article-body">
                        ${prop.description
                            ? `<p style="white-space:pre-line">${escapeHtml(prop.description)}</p>`
                            : `<p>Verified ${escapeHtml(prop.type.toLowerCase())} ${escapeHtml(transactionLabel.toLowerCase())} located in ${escapeHtml([parkName, city, 'Selangor'].filter(Boolean).join(', '))}. Contact our assigned specialist <strong>${escapeHtml(specialist.name)}</strong> for floor plans, site viewing, and HD brochure download.</p>`
                        }
                        ${suitableList.length > 0 ? `
                            <div style="margin-top:0.95rem">
                                <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;margin-bottom:0.45rem">Suitable For</div>
                                <div class="ssr-suitable-tags">
                                    ${suitableList.map(s => `<span class="ssr-suitable-pill"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>${escapeHtml(s)}</span></span>`).join('')}
                                </div>
                            </div>` : ''}
                        ${curatedPark ? `
                            <div class="ssr-bm-box">
                                <strong>About ${escapeHtml(curatedPark.displayName)}:</strong> ${escapeHtml(curatedPark.summary)}
                                <div style="margin-top:0.5rem">
                                    <a href="${escapeHtml(parkUrl)}" style="font-weight:700;color:var(--primary-dark);text-decoration:underline">Explore Full ${escapeHtml(curatedPark.name)} Guide &amp; All Units &rarr;</a>
                                </div>
                            </div>` : ''}
                    </div>
                </article>
            </div>

            <!-- Standardized Specialist CTA Banner -->
            <div class="loc-cta-banner">
                <div class="loc-cta-agent">
                    <img src="${escapeHtml(specialist.image)}" alt="${escapeHtml(specialist.name)}" class="loc-cta-avatar" width="60" height="60" loading="lazy" onerror="this.onerror=null;this.src='/assets/branding/company_logo.png';">
                    <div class="loc-cta-copy">
                        <div class="loc-cta-role">Assigned Property Specialist</div>
                        <h2>${escapeHtml(specialist.name)}${specialist.ren ? ` (${escapeHtml(specialist.ren)})` : ''}</h2>
                        <p>Schedule an on-site viewing, download the HD PDF brochure, or compare similar units in ${escapeHtml(parkName || city)}.</p>
                    </div>
                </div>
                <div class="loc-cta-actions">
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn loc-cta-btn-wa">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>WhatsApp ${escapeHtml(specialist.phone)}</span>
                    </a>
                    <a href="${escapeHtml(brochureUrl)}" class="btn loc-cta-btn-owner">
                        <i class="fa-solid fa-file-pdf" aria-hidden="true"></i> <span>Open HD Brochure</span>
                    </a>
                </div>
            </div>
        </div>
    </section>

    ${relatedListings.length > 0 ? `
    <section class="loc-band${galleryImages.length > 1 ? '' : ' loc-band--tinted'}">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">Similar Industrial Units ${parkName ? `in ${escapeHtml(parkName)} &amp; ${escapeHtml(city)}` : `in ${escapeHtml(city)}`}</h2>
                <p class="location-section-sub">Compare other owner-verified factories and warehouses currently available.</p>
                <div class="loc-header-actions">
                    <a href="${escapeHtml(parkUrl)}" class="loc-action-pill">
                        <span>Explore ${escapeHtml(parkName || city)}</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </a>
                </div>
            </div>
            <div class="property-grid">
                ${relatedListings.map(rp => renderStandardPropertyCardHtml(rp, rp.park || city, specialist)).join('')}
            </div>
        </div>
    </section>` : ''}`;

    const activeAllForFooter = properties.filter(isActiveStatus);
    const footerParks = getFooterFeaturedParks(parks, activeAllForFooter, { strictLive: catalog.supabaseLoaded !== false });

    const html = renderSsrPage({
        title: metaTitle,
        description: metaDesc,
        canonicalUrl,
        ogImage: galleryImages[0],
        ogType: 'article',
        robots,
        jsonLdGraph,
        branding,
        activeCitySlug: citySlug,
        featuredParks: footerParks,
        bodyHtml,
        whatsappUrl: waUrl
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.end(req.method === 'HEAD' ? '' : html);
}

module.exports = handler;
