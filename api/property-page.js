'use strict';

/**
 * Vercel Serverless Function: Server-Rendered Industrial Property Detail Page
 *
 * Route: /property/:slug -> rewritten to /api/property-page?slug=:slug
 *
 * Renders complete, crawlable HTML + full specs + photo gallery + Open Graph image cards
 * for WhatsApp/Facebook previews + RealEstateListing/Offer/BreadcrumbList JSON-LD.
 * Keeps /properties.html?id=<id> 100% functional for interactive brochure & map workflows.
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
    buildWhatsAppUrl
} = require('./_supabase');

const {
    PARK_PROFILES,
    findCuratedParkByName,
    getCanonicalParkSlug,
    propertyBelongsToPark
} = require('./_park-profiles');

const { renderSsrPage } = require('./_ssr-layout');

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

    // 1. Exact canonical slug match
    for (const p of properties) {
        if (buildPropertySlug(p).toLowerCase() === lower) return p;
    }

    // 2. Exact ID match (e.g. /property/101)
    for (const p of properties) {
        if (p.id && String(p.id).toLowerCase() === lower) return p;
    }

    // 3. Suffix ID match (longest ID first to avoid partial suffix collision)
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
        description: 'This industrial property listing may have been sold, rented, or updated. Browse our active factories and warehouses across Shah Alam, Subang Jaya, Petaling Jaya, and Klang.',
        canonicalUrl: `${SITE_ORIGIN}/properties.html`,
        robots: 'noindex, follow',
        branding,
        bodyHtml: `
        <section class="hero">
            <div class="wrap">
                <h1>Listing No Longer Available</h1>
                <p class="hero-sub">This industrial property may have been sold, leased, or updated. Explore active factories and warehouses across the Klang Valley below.</p>
                <div class="hero-actions">
                    <a href="/properties.html" class="btn btn-primary">Browse Active Listings</a>
                    <a href="/parks/i-parc-2-shah-alam" class="btn btn-outline">Explore i-Parc 2 @ Shah Alam</a>
                </div>
            </div>
        </section>
        <section class="section">
            <div class="wrap">
                <div class="cluster-links">
                    ${PARK_PROFILES.slice(0, 10).map(p => `<a href="/parks/${escapeHtml(p.slug)}" class="cluster-link">${escapeHtml(p.displayName)}</a>`).join('')}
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

    // 301 redirect outdated/shorter slugs to canonical property URL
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
        ['Asking Price', `${priceLabel}${psfLabel ? ` (${psfLabel})` : ''}`],
        ['Transaction Type', transactionLabel],
        ['Property Type', prop.type],
        ['Industrial Park', parkName ? `<a href="${escapeHtml(parkUrl)}" style="color:var(--brand-dark);text-decoration:underline">${escapeHtml(parkName)}</a>` : ''],
        ['City / Area', `${escapeHtml(city)}, Selangor`],
        ['Road / Address', prop.road ? escapeHtml(prop.road) : ''],
        ['Land Tenure', prop.tenure ? escapeHtml(prop.tenure) : ''],
        ['Land Area', prop.landArea ? escapeHtml(prop.landArea) : ''],
        ['Built-Up Area', prop.builtUp ? escapeHtml(prop.builtUp) : ''],
        ['Power Supply', prop.power ? escapeHtml(prop.power) : ''],
        ['Ceiling Height', prop.ceilingHeight ? escapeHtml(prop.ceilingHeight) : ''],
        ['Floor Loading', prop.floorLoad ? escapeHtml(prop.floorLoad) : ''],
        ['Loading Bay', prop.loadingBay ? escapeHtml(prop.loadingBay) : ''],
        ['Cargo / Service Lift', prop.lift ? escapeHtml(prop.lift) : ''],
        ['Approved Usage', prop.usage ? escapeHtml(prop.usage) : ''],
        ['Listing Status', escapeHtml(prop.status || 'Active')]
    ].filter(([, val]) => val && String(val).trim() !== '');

    const suitableList = Array.isArray(prop.suitableFor) && prop.suitableFor.length > 0
        ? prop.suitableFor.map(s => (typeof s === 'string' ? s : (s && s.label ? s.label : ''))).filter(Boolean)
        : (curatedPark && curatedPark.suitableFor ? curatedPark.suitableFor : []);

    // Related active properties in same park first, then same city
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
    <section class="hero">
        <div class="wrap">
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a>
                <span aria-hidden="true">/</span>
                <a href="/location.html?city=${encodeURIComponent(citySlug)}">${escapeHtml(city)}</a>
                ${parkName && parkSlug ? `<span aria-hidden="true">/</span><a href="${escapeHtml(parkUrl)}">${escapeHtml(parkName)}</a>` : ''}
                <span aria-hidden="true">/</span>
                <span aria-current="page">${escapeHtml(prop.title)}</span>
            </nav>
            <div class="hero-grid">
                <div>
                    <div class="pill-row">
                        <span class="pill pill-accent">${escapeHtml(transactionLabel.toUpperCase())}</span>
                        ${prop.tenure ? `<span class="pill">${escapeHtml(prop.tenure)}</span>` : ''}
                        <span class="pill">${escapeHtml(prop.type)}</span>
                        ${!active ? `<span class="pill" style="background:#b91c1c">${escapeHtml(prop.status)}</span>` : ''}
                    </div>
                    <h1>${escapeHtml(prop.title)}</h1>
                    <p class="hero-sub">${escapeHtml([prop.road, parkName, city, 'Selangor'].filter(Boolean).join(', '))}</p>
                    <div style="font-family:'Outfit',sans-serif;font-size:clamp(1.6rem,3vw,2.2rem);font-weight:800;color:#86efac;margin-bottom:4px">${escapeHtml(priceLabel)}</div>
                    ${psfLabel ? `<div style="font-size:.9rem;color:#cbd5e1;margin-bottom:16px">${escapeHtml(psfLabel)}</div>` : ''}
                    <div class="hero-actions">
                        <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa">WhatsApp ${escapeHtml(specialist.name)}</a>
                        <a href="${escapeHtml(brochureUrl)}" class="btn btn-primary">Interactive Brochure &amp; Map</a>
                        ${parkName && parkSlug ? `<a href="${escapeHtml(parkUrl)}" class="btn btn-outline">All ${escapeHtml(parkName)} Units</a>` : ''}
                    </div>
                </div>
                <div class="hero-media">
                    <img src="${escapeHtml(galleryImages[0])}" alt="${escapeHtml(leadAlt)}" width="800" height="500" fetchpriority="high" decoding="async">
                </div>
            </div>
        </div>
    </section>

    <div class="wrap">
        <div class="kpi-strip">
            <div class="kpi-card">
                <div class="kpi-label">Built-Up Area</div>
                <div class="kpi-val">${escapeHtml(prop.builtUp || 'Upon Request')}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Land Area</div>
                <div class="kpi-val">${escapeHtml(prop.landArea || 'Upon Request')}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Power Supply</div>
                <div class="kpi-val">${escapeHtml(prop.power || '3-Phase Industrial')}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Tenure</div>
                <div class="kpi-val">${escapeHtml(prop.tenure || 'Industrial Title')}</div>
            </div>
        </div>
    </div>

    ${galleryImages.length > 1 ? `
    <section class="section">
        <div class="wrap">
            <div class="section-head">
                <div>
                    <h2>Property Photos (${galleryImages.length})</h2>
                    <p>Verified exterior, warehouse bay, and access road photography for ${escapeHtml(prop.title)}.</p>
                </div>
            </div>
            <div class="gallery-grid">
                ${galleryImages.slice(0, 8).map((img, idx) => `
                    <figure class="gallery-item" style="margin:0">
                        <img src="${escapeHtml(img)}" alt="${escapeHtml(`${prop.title} — Photo ${idx + 1} (${parkName || city})`)}" width="420" height="315" loading="lazy" decoding="async">
                    </figure>
                `).join('')}
            </div>
        </div>
    </section>` : ''}

    <section class="section">
        <div class="wrap">
            <div class="grid-2">
                <div class="card">
                    <h2 style="font-size:1.3rem;margin-bottom:10px">Property Specifications</h2>
                    <table class="spec-table">
                        <tbody>
                            ${specRows.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${v}</td></tr>`).join('')}
                        </tbody>
                    </table>
                </div>

                <div class="card">
                    <h2 style="font-size:1.3rem;margin-bottom:10px">Property Overview &amp; Highlights</h2>
                    ${prop.description
                        ? `<p style="margin:0 0 14px;color:#334155;white-space:pre-line">${escapeHtml(prop.description)}</p>`
                        : `<p style="margin:0 0 14px;color:#334155">Verified ${escapeHtml(prop.type.toLowerCase())} ${escapeHtml(transactionLabel.toLowerCase())} in ${escapeHtml([parkName, city, 'Selangor'].filter(Boolean).join(', '))}. Contact our assigned specialist ${escapeHtml(specialist.name)} for full floor plans, site access details, and direct viewing schedules.</p>`
                    }
                    ${suitableList.length > 0 ? `
                        <h3 style="font-size:1rem;margin:16px 0 10px">Suitable For</h3>
                        <div class="tag-list">
                            ${suitableList.map(s => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
                        </div>
                    ` : ''}
                    ${curatedPark ? `
                        <div class="bm-note">
                            <strong>About ${escapeHtml(curatedPark.displayName)}:</strong> ${escapeHtml(curatedPark.summary)}
                            <div style="margin-top:8px"><a href="${escapeHtml(parkUrl)}" style="font-weight:700;text-decoration:underline;color:#065f46">View Full ${escapeHtml(curatedPark.name)} Guide, Specs &amp; All Units &rarr;</a></div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    </section>

    <section class="section">
        <div class="wrap">
            <div class="agent-box">
                <div class="agent-id">
                    <img src="${escapeHtml(specialist.image)}" alt="${escapeHtml(specialist.name)}" class="agent-avatar" width="60" height="60" loading="lazy">
                    <div>
                        <div style="font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#86efac">Assigned Property Specialist</div>
                        <h2 style="font-size:1.35rem;margin-top:2px">${escapeHtml(specialist.name)}${specialist.ren ? ` (${escapeHtml(specialist.ren)})` : ''}</h2>
                        <p>Schedule an on-site viewing, request the downloadable HD brochure, or enquire about similar units in ${escapeHtml(parkName || city)}.</p>
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px">
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa">WhatsApp ${escapeHtml(specialist.phone)}</a>
                    <a href="${escapeHtml(brochureUrl)}" class="btn btn-outline">Open HD Brochure</a>
                </div>
            </div>
        </div>
    </section>

    ${relatedListings.length > 0 ? `
    <section class="section">
        <div class="wrap">
            <div class="section-head">
                <div>
                    <h2>Similar Industrial Units ${parkName ? `in ${escapeHtml(parkName)} &amp; ${escapeHtml(city)}` : `in ${escapeHtml(city)}`}</h2>
                    <p>Compare active factories and warehouses currently available.</p>
                </div>
                <a href="${escapeHtml(parkUrl)}" class="btn btn-outline btn-sm">Explore ${escapeHtml(parkName || city)}</a>
            </div>
            <div class="grid-3">
                ${relatedListings.map(rp => {
                    const rSlug = buildPropertySlug(rp);
                    const rUrl = `/property/${encodeURIComponent(rSlug)}`;
                    const rRent = isRentListing(rp);
                    return `
                    <article class="prop-card">
                        <a href="${escapeHtml(rUrl)}" class="prop-thumb">
                            <img src="${escapeHtml(rp.primaryImage)}" alt="${escapeHtml(`${rp.title} — ${rp.type} in ${rp.park || rp.location}`)}" width="640" height="400" loading="lazy" decoding="async">
                            <div class="badge-row">
                                <span class="badge ${rRent ? 'badge-rent' : 'badge-sale'}">${rRent ? 'FOR RENT' : 'FOR SALE'}</span>
                                ${rp.tenure ? `<span class="badge badge-tenure">${escapeHtml(rp.tenure)}</span>` : ''}
                            </div>
                        </a>
                        <div class="prop-body">
                            <div class="prop-price">${escapeHtml(formatDisplayPrice(rp))}</div>
                            <h3 class="prop-title"><a href="${escapeHtml(rUrl)}">${escapeHtml(rp.title)}</a></h3>
                            <div class="prop-meta">${escapeHtml([rp.park, rp.location].filter(Boolean).join(', '))}</div>
                            <div class="prop-footer">
                                <a href="${escapeHtml(rUrl)}" class="btn btn-primary btn-sm">View Details</a>
                            </div>
                        </div>
                    </article>`;
                }).join('')}
            </div>
        </div>
    </section>` : ''}`;

    const html = renderSsrPage({
        title: metaTitle,
        description: metaDesc,
        canonicalUrl,
        ogImage: galleryImages[0],
        ogType: 'article',
        robots,
        jsonLdGraph,
        branding,
        bodyHtml,
        whatsappUrl: waUrl
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.end(req.method === 'HEAD' ? '' : html);
}

module.exports = handler;
