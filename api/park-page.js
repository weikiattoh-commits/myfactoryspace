'use strict';

/**
 * Vercel Serverless Function: Server-Rendered Industrial Park SEO Hub
 *
 * Route: /parks/:slug -> rewritten to /api/park-page?slug=:slug
 *
 * Delivers complete, crawlable HTML + live Supabase active units + verified park facts +
 * RealEstateListing / ItemList / FAQPage / BreadcrumbList JSON-LD + edge caching.
 */

const {
    SITE_ORIGIN,
    loadCatalogData,
    escapeHtml,
    slugify,
    normalizeImageUrl,
    parseNumericPrice,
    isRentListing,
    formatMYR,
    formatDisplayPrice,
    isActiveStatus,
    buildPropertySlug,
    parksMatchLoose,
    resolveAgentForPark,
    getCurrentMonthYear,
    buildWhatsAppUrl
} = require('./_supabase');

const {
    PARK_PROFILES,
    findCuratedParkBySlug,
    findCuratedParkByName,
    getCanonicalParkSlug,
    propertyBelongsToPark
} = require('./_park-profiles');

const { renderSsrPage } = require('./_ssr-layout');

function extractSlugFromReq(req) {
    const querySlug = req.query && req.query.slug ? String(req.query.slug) : '';
    if (querySlug) return slugify(querySlug);
    try {
        const u = new URL(req.url || '/', SITE_ORIGIN);
        const qp = u.searchParams.get('slug');
        if (qp) return slugify(qp);
        const parts = u.pathname.replace(/^\/+|\/+$/g, '').split('/');
        if (parts[0] === 'parks' && parts[1]) return slugify(parts[1]);
    } catch (_) {}
    return '';
}

function summarizePriceRange(listings) {
    const salePrices = [];
    const rentPrices = [];
    for (const p of listings) {
        const num = parseNumericPrice(p.price);
        if (!num) continue;
        if (isRentListing(p)) rentPrices.push(num);
        else salePrices.push(num);
    }
    const parts = [];
    if (salePrices.length) {
        const minS = Math.min(...salePrices);
        const maxS = Math.max(...salePrices);
        parts.push(minS === maxS ? `For Sale from ${formatMYR(minS)}` : `For Sale ${formatMYR(minS)} – ${formatMYR(maxS)}`);
    }
    if (rentPrices.length) {
        const minR = Math.min(...rentPrices);
        const maxR = Math.max(...rentPrices);
        parts.push(minR === maxR ? `For Rent from ${formatMYR(minR, true)}` : `For Rent ${formatMYR(minR)} – ${formatMYR(maxR, true)}`);
    }
    return {
        salePrices,
        rentPrices,
        summaryText: parts.join(' | '),
        kpiValue: salePrices.length
            ? (Math.min(...salePrices) === Math.max(...salePrices) ? formatMYR(Math.min(...salePrices)) : `${formatMYR(Math.min(...salePrices))} – ${formatMYR(Math.max(...salePrices))}`)
            : (rentPrices.length ? `From ${formatMYR(Math.min(...rentPrices), true)}` : 'Request Latest Prices')
    };
}

function renderPropertyCard(prop, parkDisplayName) {
    const propSlug = buildPropertySlug(prop);
    const propUrl = `/property/${encodeURIComponent(propSlug)}`;
    const brochureUrl = `/properties.html?id=${encodeURIComponent(prop.id)}`;
    const isRent = isRentListing(prop);
    const priceLabel = formatDisplayPrice(prop);
    const imgAlt = `${prop.title} — ${prop.type} ${isRent ? 'for Rent' : 'for Sale'} in ${prop.park || parkDisplayName}, ${prop.location}`;

    const chips = [];
    if (prop.type) chips.push(prop.type);
    if (prop.builtUp) chips.push(`Built-Up: ${prop.builtUp}`);
    if (prop.landArea) chips.push(`Land: ${prop.landArea}`);
    if (prop.power) chips.push(`Power: ${prop.power}`);
    if (prop.ceilingHeight) chips.push(`Ceiling: ${prop.ceilingHeight}`);

    return `
    <article class="prop-card">
        <a href="${escapeHtml(propUrl)}" class="prop-thumb">
            <img src="${escapeHtml(prop.primaryImage)}" alt="${escapeHtml(imgAlt)}" width="640" height="400" loading="lazy" decoding="async">
            <div class="badge-row">
                <span class="badge ${isRent ? 'badge-rent' : 'badge-sale'}">${isRent ? 'FOR RENT' : 'FOR SALE'}</span>
                ${prop.tenure ? `<span class="badge badge-tenure">${escapeHtml(prop.tenure)}</span>` : ''}
            </div>
        </a>
        <div class="prop-body">
            <div class="prop-price">${escapeHtml(priceLabel)}</div>
            <h3 class="prop-title"><a href="${escapeHtml(propUrl)}">${escapeHtml(prop.title)}</a></h3>
            <div class="prop-meta">${escapeHtml([prop.road, prop.park || parkDisplayName, prop.location].filter(Boolean).join(', '))}</div>
            ${chips.length ? `<div class="prop-specs">${chips.slice(0, 4).map(c => `<span class="spec-chip">${escapeHtml(c)}</span>`).join('')}</div>` : ''}
            <div class="prop-footer">
                <a href="${escapeHtml(propUrl)}" class="btn btn-primary btn-sm">View Full Specs</a>
                <a href="${escapeHtml(brochureUrl)}" class="btn btn-outline btn-sm">Brochure</a>
            </div>
        </div>
    </article>`;
}

function renderNotFoundPage(branding) {
    const html = renderSsrPage({
        title: 'Industrial Park Directory | MyFactorySpace',
        description: 'Browse verified industrial parks, semi-detached factories, and Grade-A warehouses across Shah Alam, Subang Jaya, Petaling Jaya, and Klang.',
        canonicalUrl: `${SITE_ORIGIN}/properties.html`,
        robots: 'noindex, follow',
        branding,
        bodyHtml: `
        <section class="hero">
            <div class="wrap">
                <h1>Industrial Park Not Found</h1>
                <p class="hero-sub">The industrial park page you requested could not be found. Explore our flagship Klang Valley industrial hubs below.</p>
                <div class="hero-actions">
                    <a href="/parks/i-parc-2-shah-alam" class="btn btn-primary">Explore i-Parc 2 @ Shah Alam</a>
                    <a href="/properties.html" class="btn btn-outline">Browse All Listings</a>
                </div>
            </div>
        </section>
        <section class="section">
            <div class="wrap">
                <div class="cluster-links">
                    ${PARK_PROFILES.map(p => `<a href="/parks/${escapeHtml(p.slug)}" class="cluster-link">${escapeHtml(p.displayName)}</a>`).join('')}
                </div>
            </div>
        </section>`
    });
    return html;
}

async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET, HEAD');
        res.end('Method Not Allowed');
        return;
    }

    const reqSlug = extractSlugFromReq(req);
    const catalog = await loadCatalogData();
    const { properties, parks, agents, branding } = catalog;
    const dateInfo = getCurrentMonthYear();

    // 1. Match curated park profile first (handles canonical slugs + aliases like /parks/iparc-2)
    let profile = findCuratedParkBySlug(reqSlug);
    let dbPark = null;

    if (profile) {
        // 301 redirect alias URLs to canonical slug to consolidate SEO authority
        if (reqSlug && reqSlug !== profile.slug) {
            res.statusCode = 301;
            res.setHeader('Location', `${SITE_ORIGIN}/parks/${profile.slug}`);
            res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
            res.end();
            return;
        }
        dbPark = parks.find(pk => pk && !pk.hidden && parksMatchLoose(pk.name, profile.name)) || null;
    } else if (reqSlug) {
        // 2. Fall back to matching any dynamic park from Supabase `parks` table
        dbPark = parks.find(pk => {
            if (!pk || pk.hidden) return false;
            const cSlug = getCanonicalParkSlug(pk.name, pk.city);
            const rawSlug = slugify(pk.name);
            return cSlug === reqSlug || rawSlug === reqSlug;
        }) || null;

        if (dbPark) {
            const curatedByName = findCuratedParkByName(dbPark.name, dbPark.city);
            if (curatedByName) {
                res.statusCode = 301;
                res.setHeader('Location', `${SITE_ORIGIN}/parks/${curatedByName.slug}`);
                res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
                res.end();
                return;
            }
            const canonicalDyn = getCanonicalParkSlug(dbPark.name, dbPark.city);
            if (canonicalDyn && canonicalDyn !== reqSlug) {
                res.statusCode = 301;
                res.setHeader('Location', `${SITE_ORIGIN}/parks/${canonicalDyn}`);
                res.setHeader('Cache-Control', 'public, s-maxage=3600');
                res.end();
                return;
            }
        }
    }

    if (!profile && !dbPark) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, s-maxage=120');
        res.end(req.method === 'HEAD' ? '' : renderNotFoundPage(branding));
        return;
    }

    const parkName = profile ? profile.name : dbPark.name;
    const displayName = profile ? profile.displayName : `${dbPark.name}${dbPark.city ? ` @ ${dbPark.city}` : ''}`;
    const city = profile ? profile.city : (dbPark.city || 'Selangor');
    const citySlug = profile ? profile.citySlug : (slugify(city) || 'shah-alam');
    const section = (profile && profile.section) || (dbPark && dbPark.section) || city;
    const canonicalSlug = profile ? profile.slug : getCanonicalParkSlug(dbPark.name, dbPark.city);
    const canonicalUrl = `${SITE_ORIGIN}/parks/${canonicalSlug}`;

    // Active listings inside this park
    const activeAll = properties.filter(isActiveStatus);
    const parkListings = activeAll
        .filter(p => propertyBelongsToPark(p, parkName, profile))
        .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    // Nearby same-city listings if this park has 0 active units right now
    const sameCityAlternatives = parkListings.length === 0
        ? activeAll
            .filter(p => String(p.location || '').toLowerCase().includes(city.toLowerCase()))
            .slice(0, 6)
        : [];

    const priceSummary = summarizePriceRange(parkListings);
    const specialist = resolveAgentForPark(parkName, dbPark, agents);
    const waMessage = `Hi ${specialist.name}, I'm interested in industrial factories/warehouses at ${displayName}. Please share available active & off-market units.`;
    const waUrl = buildWhatsAppUrl(specialist, waMessage);

    // Choose lead hero image: prefer real listing photo from this park (great for Google Images!), else curated drone photo
    const parkPhotos = [];
    for (const item of parkListings) {
        for (const img of item.images) {
            if (!parkPhotos.includes(img)) parkPhotos.push(img);
        }
    }
    const heroImage = parkPhotos[0] || normalizeImageUrl((profile && profile.heroImage) || '/assets/images/drone_shahalam.jpg');
    const heroAlt = `${displayName} — Industrial Factories & Warehouses in ${section}, ${city}`;

    // Title & Meta Description with dynamic Month/Year freshness and live price range
    const priceSnippet = priceSummary.summaryText
        ? `${priceSummary.summaryText}.`
        : `Contact ${specialist.name} (${specialist.ren || 'Industrial Specialist'}) for active & off-market units.`;

    const metaTitle = profile
        ? profile.metaTitleTemplate.replace('{MONTH_YEAR}', dateInfo.en)
        : `${displayName} — Factories & Warehouses For Sale & Rent (${dateInfo.en}) | MyFactorySpace`;

    const metaDesc = profile
        ? profile.metaDescTemplate.replace('{PRICE_SNIPPET}', priceSnippet).slice(0, 220)
        : `Verified factories and warehouses for sale & rent in ${displayName}${section ? ` (${section})` : ''}, ${city}, Selangor. ${priceSnippet}`.slice(0, 220);

    // Prevent Google thin/doorway page demotion for uncurated empty parks
    const isRichEnoughToIndex = Boolean(profile || parkListings.length > 0 || (dbPark && dbPark.remarks && dbPark.remarks.length >= 60));
    const robots = isRichEnoughToIndex
        ? 'index, follow, max-image-preview:large, max-snippet:-1'
        : 'noindex, follow';

    const facts = profile ? profile.facts : {
        location: `${section}, ${city}, Selangor`,
        propertyType: 'Industrial Factories & Warehouses',
        availability: parkListings.length > 0 ? `${parkListings.length} Active Unit(s)` : 'Off-Market Units Available Upon Request'
    };

    const factLabels = {
        developer: 'Developer',
        tenure: 'Land Tenure',
        propertyType: 'Property Type',
        totalUnits: 'Total Development Scale',
        landArea: 'Typical Land Area',
        builtUp: 'Typical Built-Up Area',
        powerSupply: 'Power Supply',
        floorLoading: 'Floor Loading Capacity',
        ceilingHeight: 'Ceiling Height',
        roadWidth: 'Internal Road Width',
        lift: 'Cargo / Service Lift',
        location: 'Location',
        availability: 'Current Inventory'
    };

    const factRowsHtml = Object.entries(facts)
        .filter(([, v]) => v)
        .map(([k, v]) => `<tr><th>${escapeHtml(factLabels[k] || k)}</th><td>${escapeHtml(v)}</td></tr>`)
        .join('');

    const faqs = (profile && Array.isArray(profile.faqs) && profile.faqs.length > 0)
        ? profile.faqs
        : [
            {
                q: `What industrial properties are available in ${displayName}?`,
                a: `${displayName} in ${city}, Selangor offers verified factories and warehouses for sale and rent. Contact our specialist ${specialist.name} for current specs, asking prices, and private viewing appointments.`
            },
            {
                q: `How can I list or enquire about a factory at ${parkName}?`,
                a: `WhatsApp our territory specialist ${specialist.name} (${specialist.phone}) directly for active listings, floor plans, and confidential off-market availability at ${displayName}.`
            }
        ];

    // Related parks in same city + flagship parks for tight internal cluster linking
    const relatedParks = PARK_PROFILES
        .filter(p => p.slug !== canonicalSlug)
        .sort((a, b) => (a.citySlug === citySlug ? -1 : 1) - (b.citySlug === citySlug ? -1 : 1))
        .slice(0, 8);

    // Build structured JSON-LD Graph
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
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: `${city} Industrial Hub`, item: `${SITE_ORIGIN}/location.html?city=${encodeURIComponent(citySlug)}` },
                { '@type': 'ListItem', position: 3, name: displayName, item: canonicalUrl }
            ]
        },
        {
            '@type': 'Place',
            '@id': `${canonicalUrl}#place`,
            name: displayName,
            alternateName: (profile && profile.altNames) || [parkName],
            description: (profile && profile.summary) || metaDesc,
            image: parkPhotos.length > 0 ? parkPhotos.slice(0, 5) : [heroImage],
            address: {
                '@type': 'PostalAddress',
                addressLocality: city,
                addressRegion: 'Selangor',
                addressCountry: 'MY'
            }
        },
        {
            '@type': 'FAQPage',
            mainEntity: faqs.map(f => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: f.a
                }
            }))
        }
    ];

    if (parkListings.length > 0) {
        jsonLdGraph.push({
            '@type': 'ItemList',
            name: `Available Factories & Warehouses at ${displayName}`,
            numberOfItems: parkListings.length,
            itemListElement: parkListings.map((p, idx) => {
                const pSlug = buildPropertySlug(p);
                const pUrl = `${SITE_ORIGIN}/property/${encodeURIComponent(pSlug)}`;
                const numericPrice = parseNumericPrice(p.price);
                const listingNode = {
                    '@type': 'RealEstateListing',
                    name: p.title,
                    url: pUrl,
                    image: p.primaryImage,
                    datePosted: (p.updatedAt || p.createdAt || dateInfo.isoDate).slice(0, 10)
                };
                if (numericPrice) {
                    listingNode.offers = {
                        '@type': 'Offer',
                        price: numericPrice,
                        priceCurrency: 'MYR',
                        availability: 'https://schema.org/InStock',
                        url: pUrl
                    };
                }
                return {
                    '@type': 'ListItem',
                    position: idx + 1,
                    item: listingNode
                };
            })
        });
    }

    const altNamesRibbon = profile && Array.isArray(profile.altNames) && profile.altNames.length
        ? `<div style="font-size:.82rem;color:#cbd5e1;margin-bottom:14px">Also known as: <strong>${escapeHtml(profile.altNames.join(' · '))}</strong></div>`
        : '';

    const galleryHtml = parkPhotos.length > 1
        ? `
        <section class="section">
            <div class="wrap">
                <div class="section-head">
                    <div>
                        <h2>${escapeHtml(displayName)} Photo Gallery</h2>
                        <p>Actual verified factory exteriors, internal loading bays, and road infrastructure at ${escapeHtml(parkName)}.</p>
                    </div>
                </div>
                <div class="gallery-grid">
                    ${parkPhotos.slice(0, 8).map((img, i) => `
                        <figure class="gallery-item" style="margin:0">
                            <img src="${escapeHtml(img)}" alt="${escapeHtml(`${displayName} — Industrial Factory View ${i + 1} (${section}, ${city})`)}" width="420" height="315" loading="lazy" decoding="async">
                        </figure>
                    `).join('')}
                </div>
            </div>
        </section>`
        : '';

    const listingsSectionHtml = parkListings.length > 0
        ? `
        <section class="section" id="available-units">
            <div class="wrap">
                <div class="section-head">
                    <div>
                        <h2>Active Units For Sale &amp; Rent at ${escapeHtml(displayName)} (${parkListings.length})</h2>
                        <p>Updated ${escapeHtml(dateInfo.en)} &middot; ${escapeHtml(priceSummary.summaryText || 'Direct owner-verified industrial listings')}</p>
                    </div>
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm">Request Off-Market Units</a>
                </div>
                <div class="grid-3">
                    ${parkListings.map(p => renderPropertyCard(p, displayName)).join('')}
                </div>
            </div>
        </section>`
        : `
        <section class="section" id="available-units">
            <div class="wrap">
                <div class="card" style="border-left:4px solid var(--brand)">
                    <h2 style="font-size:1.3rem;margin-bottom:8px">Private &amp; Off-Market Units at ${escapeHtml(displayName)}</h2>
                    <p style="margin:0 0 14px;color:#334155">Active public units at <strong>${escapeHtml(displayName)}</strong> turn over quickly because supply is tightly held${profile && profile.facts.totalUnits ? ` (${escapeHtml(profile.facts.totalUnits)})` : ''}. We regularly represent confidential owner sales and upcoming tenant handovers not listed publicly.</p>
                    <div style="display:flex;flex-wrap:wrap;gap:10px">
                        <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa">WhatsApp ${escapeHtml(specialist.name)} for Off-Market List</a>
                        <a href="/properties.html?location=${encodeURIComponent(city)}" class="btn btn-outline">View All ${escapeHtml(city)} Listings</a>
                    </div>
                </div>
                ${sameCityAlternatives.length > 0 ? `
                <div style="margin-top:26px">
                    <div class="section-head">
                        <div>
                            <h2>Nearby Available Factories in ${escapeHtml(city)}</h2>
                            <p>Verified active industrial properties close to ${escapeHtml(displayName)}.</p>
                        </div>
                    </div>
                    <div class="grid-3">
                        ${sameCityAlternatives.map(p => renderPropertyCard(p, p.park || city)).join('')}
                    </div>
                </div>` : ''}
            </div>
        </section>`;

    const bodyHtml = `
    <section class="hero">
        <div class="wrap">
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a>
                <span aria-hidden="true">/</span>
                <a href="/location.html?city=${encodeURIComponent(citySlug)}">${escapeHtml(city)}</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">${escapeHtml(parkName)}</span>
            </nav>
            <div class="hero-grid">
                <div>
                    <div class="pill-row">
                        <span class="pill pill-accent">${escapeHtml(city)}, Selangor</span>
                        <span class="pill">${escapeHtml(section)}</span>
                        ${profile && profile.facts.tenure ? `<span class="pill">${escapeHtml(profile.facts.tenure)}</span>` : ''}
                        <span class="pill">Updated ${escapeHtml(dateInfo.en)}</span>
                    </div>
                    <h1>${escapeHtml(displayName)} — Factory &amp; Warehouse For Sale &amp; Rent</h1>
                    ${altNamesRibbon}
                    <p class="hero-sub">${escapeHtml((profile && profile.tagline) || `Verified industrial factories and corporate warehouses in ${displayName}, ${city}, Selangor.`)}</p>
                    <div class="hero-actions">
                        <a href="#available-units" class="btn btn-primary">${parkListings.length > 0 ? `View ${parkListings.length} Active Unit${parkListings.length > 1 ? 's' : ''}` : 'Check Latest Availability'}</a>
                        <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa">WhatsApp ${escapeHtml(specialist.name)}</a>
                        <a href="/properties.html?location=${encodeURIComponent(city)}" class="btn btn-outline">All ${escapeHtml(city)} Factories</a>
                    </div>
                </div>
                <div class="hero-media">
                    <img src="${escapeHtml(heroImage)}" alt="${escapeHtml(heroAlt)}" width="800" height="500" fetchpriority="high" decoding="async">
                </div>
            </div>
        </div>
    </section>

    <div class="wrap">
        <div class="kpi-strip">
            <div class="kpi-card">
                <div class="kpi-label">Active Units</div>
                <div class="kpi-val">${parkListings.length > 0 ? `${parkListings.length} Verified Listing${parkListings.length > 1 ? 's' : ''}` : 'Off-Market Ready'}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Current Price Guide</div>
                <div class="kpi-val">${escapeHtml(priceSummary.kpiValue)}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Tenure</div>
                <div class="kpi-val">${escapeHtml((profile && profile.facts.tenure) || 'Industrial Title')}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Location Zone</div>
                <div class="kpi-val">${escapeHtml(section)}</div>
            </div>
        </div>
    </div>

    ${listingsSectionHtml}

    <section class="section">
        <div class="wrap">
            <div class="grid-2">
                <article class="card">
                    <h2 style="font-size:1.32rem;margin-bottom:12px">About ${escapeHtml(displayName)}</h2>
                    <p style="margin:0 0 12px;color:#334155">${escapeHtml((profile && profile.summary) || (dbPark && dbPark.remarks) || `${displayName} is a strategic industrial hub located in ${section}, ${city}, Selangor offering factories and warehouse space with strong Klang Valley highway connectivity.`)}</p>
                    ${profile && profile.highlights ? `
                        <h3 style="font-size:1rem;margin:16px 0 8px">Why Companies Choose ${escapeHtml(parkName)}</h3>
                        <ul class="bullet-list">
                            ${profile.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
                        </ul>
                    ` : ''}
                    ${profile && profile.bmSummary ? `
                        <div class="bm-note">
                            <strong>Ringkasan (Bahasa Melayu — ${escapeHtml(dateInfo.bm)}):</strong> ${escapeHtml(profile.bmSummary)}
                        </div>
                    ` : ''}
                </article>

                <div class="card">
                    <h2 style="font-size:1.32rem;margin-bottom:10px">Technical Specifications &amp; Project Facts</h2>
                    <table class="spec-table">
                        <tbody>${factRowsHtml}</tbody>
                    </table>
                </div>
            </div>
        </div>
    </section>

    ${(profile && (profile.highways || profile.suitableFor)) ? `
    <section class="section">
        <div class="wrap">
            <div class="grid-2">
                ${profile.highways ? `
                <div class="card">
                    <h2 style="font-size:1.25rem;margin-bottom:12px">Expressway &amp; Logistics Connectivity</h2>
                    <ul class="bullet-list">
                        ${profile.highways.map(hw => `<li>${escapeHtml(hw)}</li>`).join('')}
                    </ul>
                </div>` : ''}
                ${profile.suitableFor ? `
                <div class="card">
                    <h2 style="font-size:1.25rem;margin-bottom:12px">Suitable Industrial Operations</h2>
                    <div class="tag-list">
                        ${profile.suitableFor.map(s => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
                    </div>
                </div>` : ''}
            </div>
        </div>
    </section>` : ''}

    ${galleryHtml}

    <section class="section">
        <div class="wrap">
            <div class="agent-box">
                <div class="agent-id">
                    <img src="${escapeHtml(specialist.image)}" alt="${escapeHtml(specialist.name)}" class="agent-avatar" width="60" height="60" loading="lazy">
                    <div>
                        <div style="font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#86efac">Territory Specialist — ${escapeHtml(parkName)}</div>
                        <h2 style="font-size:1.35rem;margin-top:2px">${escapeHtml(specialist.name)}${specialist.ren ? ` (${escapeHtml(specialist.ren)})` : ''}</h2>
                        <p>Looking to buy, rent, or list a factory unit at ${escapeHtml(displayName)}? Get direct owner layouts, latest transacted prices, and fast site viewing arrangements.</p>
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px">
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-wa">WhatsApp ${escapeHtml(specialist.phone)}</a>
                    <a href="/#contact" class="btn btn-outline">List Your ${escapeHtml(parkName)} Unit</a>
                </div>
            </div>
        </div>
    </section>

    <section class="section">
        <div class="wrap">
            <div class="section-head">
                <div>
                    <h2>Frequently Asked Questions — ${escapeHtml(displayName)}</h2>
                    <p>Key specifications, freehold status, pricing, and logistics answers for buyers and tenants.</p>
                </div>
            </div>
            <div class="faq-list">
                ${faqs.map((f, idx) => `
                    <details class="faq-item"${idx === 0 ? ' open' : ''}>
                        <summary>${escapeHtml(f.q)}</summary>
                        <div class="faq-body">${escapeHtml(f.a)}</div>
                    </details>
                `).join('')}
            </div>
        </div>
    </section>

    <section class="section">
        <div class="wrap">
            <div class="section-head">
                <div>
                    <h2>Explore Nearby Klang Valley Industrial Parks</h2>
                    <p>Compare factories and warehouses across neighboring industrial estates.</p>
                </div>
            </div>
            <div class="cluster-links">
                ${relatedParks.map(rp => `<a href="/parks/${escapeHtml(rp.slug)}" class="cluster-link">${escapeHtml(rp.displayName)}</a>`).join('')}
                <a href="/location.html?city=${encodeURIComponent(citySlug)}" class="cluster-link">All ${escapeHtml(city)} Industrial Parks &rarr;</a>
            </div>
        </div>
    </section>`;

    const html = renderSsrPage({
        title: metaTitle,
        description: metaDesc,
        canonicalUrl,
        ogImage: heroImage,
        ogType: 'website',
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
