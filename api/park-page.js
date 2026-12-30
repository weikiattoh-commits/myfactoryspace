'use strict';

/**
 * Vercel Serverless Function: Server-Rendered Industrial Park SEO Hub
 *
 * Route: /parks/:slug -> rewritten to /api/park-page?slug=:slug
 *
 * Standardized with www.myfactoryspace.com UI/UX (matching location.html & index.html)
 * while delivering 100% crawlable SSR HTML + live Supabase units + JSON-LD structured data.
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
    isActiveStatus,
    buildPropertySlug,
    parksMatchLoose,
    resolveAgentForPark,
    getCurrentMonthYear,
    isMeaningfulSpec,
    buildWhatsAppUrl
} = require('./_supabase');

const {
    PARK_PROFILES,
    findCuratedParkBySlug,
    findCuratedParkByName,
    getHeroImageForCity,
    discoverAllParkDirectoryEntries,
    getFooterFeaturedParks
} = require('./_park-profiles');

const {
    FOOTER_FEATURED_PARKS,
    renderStandardPropertyCardHtml,
    renderSsrPage
} = require('./_ssr-layout');

function extractAltSlugFromReq(req) {
    const queryAlt = req.query && req.query.alt ? String(req.query.alt) : '';
    if (queryAlt) return slugify(queryAlt);
    try {
        const u = new URL(req.url || '/', SITE_ORIGIN);
        const qp = u.searchParams.get('alt');
        if (qp) return slugify(qp);
    } catch (_) {}
    return '';
}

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
            : (rentPrices.length ? `From ${formatMYR(Math.min(...rentPrices), true)}` : 'Upon Request')
    };
}

function renderNotFoundPage(branding, liveParks = []) {
    const chipsSource = liveParks.length > 0
        ? liveParks.slice(0, 12).map(p => ({ slug: p.slug, displayName: p.displayName }))
        : PARK_PROFILES.slice(0, 6);
    const featuredForFooter = liveParks.map(p => ({ label: p.displayName, href: `/parks/${p.slug}` }));
    return renderSsrPage({
        title: 'Industrial Park Directory | MyFactorySpace',
        description: 'Browse verified industrial parks, semi-detached factories, and Grade-A warehouses across Shah Alam, Subang Jaya, Petaling Jaya, and Klang.',
        canonicalUrl: `${SITE_ORIGIN}/properties.html`,
        robots: 'noindex, follow',
        branding,
        featuredParks: featuredForFooter,
        bodyHtml: `
        <section class="location-hero" style="background-image:url('/assets/images/drone_shahalam.jpg')">
            <div class="location-hero-overlay"></div>
            <div class="container location-hero-content">
                <div class="loc-hero-top">
                    <div class="loc-hero-copy">
                        <div class="location-badge-pill"><i class="fa-solid fa-industry" aria-hidden="true"></i> <span>Klang Valley Industrial Directory</span></div>
                        <h1 class="location-hero-title">Industrial Park Not Found</h1>
                        <p class="location-hero-tagline">The industrial park page you requested is not currently listed. Explore our active Klang Valley industrial hubs below.</p>
                    </div>
                    <div class="loc-hero-actions">
                        <a href="/parks/i-parc-2-shah-alam" class="loc-hero-btn-primary"><span>Explore i-Parc 2</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                        <a href="/properties.html" class="loc-hero-btn-ghost"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> <span>All Listings</span></a>
                    </div>
                </div>
            </div>
        </section>
        <section class="loc-band">
            <div class="container">
                <div class="loc-parks-dock" style="margin-top:0">
                    <div class="loc-parks-dock-head">
                        <h2 class="loc-parks-dock-title"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i> <span>Available Industrial Parks</span></h2>
                    </div>
                    <div class="parks-chip-grid">
                        ${chipsSource.map(p => `<a href="/parks/${escapeHtml(p.slug)}" class="park-chip"><i class="fa-solid fa-map-pin" aria-hidden="true"></i><span>${escapeHtml(p.displayName)}</span></a>`).join('')}
                    </div>
                </div>
            </div>
        </section>`
    });
}

function buildDynamicFactsFromListings(parkListings, section, city) {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const fmtArea = (v) => {
        const s = String(v).trim();
        if (/sq|ft|sf|acre|m2|m²/i.test(s)) return s;
        const n = Number(s.replace(/,/g, ''));
        return Number.isFinite(n) && n > 0 ? `${Math.round(n).toLocaleString('en-MY')} sqft` : `${s} sqft`;
    };

    const tenures = uniq(parkListings.map(p => isMeaningfulSpec(p.tenure) ? p.tenure : ''));
    const types = uniq(parkListings.map(p => isMeaningfulSpec(p.type) ? p.type : ''));
    const lands = uniq(parkListings.map(p => isMeaningfulSpec(p.landArea) ? fmtArea(p.landArea) : ''));
    const builts = uniq(parkListings.map(p => isMeaningfulSpec(p.builtUp) ? fmtArea(p.builtUp) : ''));
    const powers = uniq(parkListings.map(p => isMeaningfulSpec(p.power) ? (/amp/i.test(p.power) ? p.power : `${p.power} Amp`) : ''));
    const ceilings = uniq(parkListings.map(p => isMeaningfulSpec(p.ceilingHeight) ? (/ft|m\b/i.test(p.ceilingHeight) ? p.ceilingHeight : `${p.ceilingHeight} ft`) : ''));
    const floors = uniq(parkListings.map(p => isMeaningfulSpec(p.floorLoad) ? (/kn|ton/i.test(p.floorLoad) ? p.floorLoad : `${p.floorLoad} kN/m²`) : ''));
    const lifts = uniq(parkListings.map(p => isMeaningfulSpec(p.lift) ? p.lift : ''));
    const roads = uniq(parkListings.map(p => isMeaningfulSpec(p.road) ? p.road : ''));

    const facts = {
        location: section && section.toLowerCase().includes(city.toLowerCase()) ? `${section}, Selangor` : `${section}, ${city}, Selangor`,
        propertyType: types.length ? types.join(', ') : 'Industrial Factories & Warehouses',
        availability: parkListings.length > 0 ? `${parkListings.length} Active Unit${parkListings.length > 1 ? 's' : ''}` : 'Off-Market Units Available Upon Request'
    };
    if (tenures.length) facts.tenure = tenures.join(' / ');
    if (lands.length) facts.landArea = lands.slice(0, 3).join(', ');
    if (builts.length) facts.builtUp = builts.slice(0, 3).join(', ');
    if (powers.length) facts.powerSupply = powers.slice(0, 3).join(', ');
    if (ceilings.length) facts.ceilingHeight = ceilings.slice(0, 3).join(', ');
    if (floors.length) facts.floorLoading = floors.slice(0, 3).join(', ');
    if (lifts.length) facts.lift = lifts.slice(0, 3).join(', ');
    if (roads.length) facts.roadAddress = roads.slice(0, 3).join(', ');
    return facts;
}

async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET, HEAD');
        res.end('Method Not Allowed');
        return;
    }

    const reqSlug = extractSlugFromReq(req);
    const reqAltSlug = extractAltSlugFromReq(req);
    const catalog = await loadCatalogData();
    const { properties, parks, agents, branding, supabaseLoaded } = catalog;
    const dateInfo = getCurrentMonthYear();
    const activeAll = properties.filter(isActiveStatus);
    const dirOpts = { strictLive: supabaseLoaded !== false };
    const allDirectoryParks = discoverAllParkDirectoryEntries(parks, activeAll, dirOpts);
    const footerParks = getFooterFeaturedParks(parks, activeAll, dirOpts);

    // Match strictly against live parks directory (including aliases like /parks/iparc-2)
    let matchedEntry = null;
    if (reqSlug) {
        matchedEntry = allDirectoryParks.find(e =>
            e.slug === reqSlug ||
            e.rawSlug === reqSlug ||
            (Array.isArray(e.aliases) && e.aliases.includes(reqSlug))
        ) || null;
        if (matchedEntry && matchedEntry.slug !== reqSlug) {
            res.statusCode = 301;
            res.setHeader('Location', `${SITE_ORIGIN}/parks/${matchedEntry.slug}`);
            res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
            res.end();
            return;
        }
    }

    if (!matchedEntry) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, s-maxage=120');
        res.end(req.method === 'HEAD' ? '' : renderNotFoundPage(branding, allDirectoryParks));
        return;
    }

    const profile = matchedEntry.profile;
    const dbPark = matchedEntry.dbPark;
    const parkName = matchedEntry.name;
    const baseDisplayName = matchedEntry.displayName;
    const city = matchedEntry.city;
    const citySlug = matchedEntry.citySlug;
    const section = matchedEntry.section;
    const canonicalSlug = matchedEntry.slug;

    const allParkListings = [...matchedEntry.activeListings]
        .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

    // Optional ?alt=<slug> view for Alternative Parks with their own filtered listings & technical specs
    let activeAltParkName = '';
    if (reqAltSlug) {
        const altCandidates = [];
        const addAltCandidate = (raw) => {
            if (!raw) return;
            String(raw).split(/[,;\n]+/).forEach(s => {
                const c = s.trim();
                if (c) altCandidates.push(c);
            });
        };
        if (dbPark) addAltCandidate(dbPark.alternative_park || (dbPark.specs && dbPark.specs.alternativePark));
        for (const pk of parks) {
            if (pk && !pk.hidden && pk.name && parksMatchLoose(pk.name, parkName)) {
                addAltCandidate(pk.alternative_park || (pk.specs && pk.specs.alternativePark));
            }
        }
        for (const item of allParkListings) {
            addAltCandidate(item && item.alternativePark);
        }
        activeAltParkName = altCandidates.find(c => slugify(c) === reqAltSlug) || '';
    }

    const filteredAltListings = activeAltParkName
        ? allParkListings.filter(item => {
            const rawAlt = String((item && item.alternativePark) || '').trim();
            if (!rawAlt) return false;
            return rawAlt.split(/[,;\n]+/).some(part => slugify(part.trim()) === reqAltSlug);
        })
        : [];
    const parkListings = activeAltParkName && filteredAltListings.length > 0
        ? filteredAltListings
        : allParkListings;
    const displayName = activeAltParkName
        ? `${activeAltParkName} @ ${parkName}`
        : baseDisplayName;
    const canonicalUrl = activeAltParkName
        ? `${SITE_ORIGIN}/parks/${canonicalSlug}?alt=${encodeURIComponent(reqAltSlug)}`
        : `${SITE_ORIGIN}/parks/${canonicalSlug}`;

    const sameCityAlternatives = parkListings.length === 0
        ? activeAll
            .filter(p => String(p.location || '').toLowerCase().includes(city.toLowerCase()))
            .slice(0, 6)
        : [];

    const priceSummary = summarizePriceRange(parkListings);
    const specialist = resolveAgentForPark(parkName, dbPark, agents, branding && branding.whatsapp);
    const waMessage = `Hi ${specialist.name}, I'm interested in industrial factories/warehouses at ${displayName}. Please share available active & off-market units.`;
    const waUrl = buildWhatsAppUrl(specialist, waMessage);

    const MAX_PHOTOS_PER_LISTING = 4;
    const INITIAL_VISIBLE_GALLERY_ROWS = 4;
    const GALLERY_ROWS_STEP = 4;
    const parkPhotos = [];
    const parkPhotoSet = new Set();
    const galleryRows = [];
    const galleryPhotoSet = new Set();
    for (const item of parkListings) {
        const imgs = Array.isArray(item.images) ? item.images : [];
        for (const img of imgs) {
            if (!parkPhotoSet.has(img)) {
                parkPhotoSet.add(img);
                parkPhotos.push(img);
            }
        }
        const rowImages = [];
        for (const img of imgs) {
            if (rowImages.length >= MAX_PHOTOS_PER_LISTING) break;
            if (!galleryPhotoSet.has(img)) {
                galleryPhotoSet.add(img);
                rowImages.push(img);
            }
        }
        if (rowImages.length > 0) {
            galleryRows.push({
                id: String(item.id || galleryRows.length),
                title: String(item.title || displayName).trim(),
                rowIndex: galleryRows.length,
                images: rowImages
            });
        }
    }
    const ssrGalleryOffset = galleryRows.length > 1
        ? Math.floor(Date.now() / 300000) % galleryRows.length
        : 0;
    const orderedGalleryRows = ssrGalleryOffset > 0
        ? galleryRows.slice(ssrGalleryOffset).concat(galleryRows.slice(0, ssrGalleryOffset))
        : galleryRows;
    const totalGalleryPhotos = galleryRows.reduce((sum, r) => sum + r.images.length, 0);
    const hasGallery = totalGalleryPhotos > 1;
    const heroBgImage = normalizeImageUrl((profile && profile.heroImage) || getHeroImageForCity(city));
    const ogLeadImage = parkPhotos[0] || heroBgImage;

    const priceSnippet = priceSummary.summaryText
        ? `${priceSummary.summaryText}.`
        : `Contact ${specialist.name} (${specialist.ren || 'Industrial Specialist'}) for active & off-market units.`;

    const metaTitle = profile
        ? profile.metaTitleTemplate.replace('{MONTH_YEAR}', dateInfo.en)
        : `${displayName} — Factories & Warehouses For Sale & Rent (${dateInfo.en}) | MyFactorySpace`;

    const metaDesc = profile
        ? profile.metaDescTemplate.replace('{PRICE_SNIPPET}', priceSnippet).slice(0, 220)
        : `Verified factories and warehouses for sale & rent in ${displayName}${section && section !== city ? ` (${section})` : ''}, ${city}, Selangor. ${priceSnippet}`.slice(0, 220);

    const isRichEnoughToIndex = matchedEntry.hasRichData;
    const robots = isRichEnoughToIndex
        ? 'index, follow, max-image-preview:large, max-snippet:-1'
        : 'noindex, follow';

    const altProfile = activeAltParkName ? findCuratedParkByName(activeAltParkName, city) : null;
    const dynamicFacts = buildDynamicFactsFromListings(parkListings, section, city);
    const rawFacts = activeAltParkName
        ? Object.assign({}, dynamicFacts, (altProfile && altProfile.facts) ? altProfile.facts : {})
        : (profile ? profile.facts : dynamicFacts);
    const factOrder = ['developer', 'tenure', 'propertyType', 'totalUnits', 'landArea', 'builtUp', 'powerSupply', 'floorLoading', 'ceilingHeight', 'roadWidth', 'roadAddress', 'lift', 'location', 'availability'];
    const facts = {};
    for (const k of factOrder) {
        if (rawFacts && rawFacts[k]) facts[k] = rawFacts[k];
    }
    for (const [k, v] of Object.entries(rawFacts || {})) {
        if (v && !(k in facts)) facts[k] = v;
    }

    const factLabels = {
        developer: 'Developer',
        tenure: 'Land Tenure',
        propertyType: 'Property Type',
        totalUnits: 'Development Scale',
        landArea: 'Typical Land Area',
        builtUp: 'Typical Built-Up Area',
        powerSupply: 'Power Supply',
        floorLoading: 'Floor Loading',
        ceilingHeight: 'Ceiling Height',
        roadWidth: 'Internal Road Width',
        roadAddress: 'Road / Access',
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

    const relatedParks = allDirectoryParks
        .filter(p => p.slug !== canonicalSlug)
        .sort((a, b) => {
            const aSame = a.citySlug === citySlug ? 0 : 1;
            const bSame = b.citySlug === citySlug ? 0 : 1;
            if (aSame !== bSame) return aSame - bSame;
            return (b.activeCount > 0 ? 1 : 0) - (a.activeCount > 0 ? 1 : 0);
        })
        .slice(0, 12);

    // 4-column logistics highlight cards matching location.html's .logistics-grid
    const logisticsCards = [
        {
            icon: 'fa-road',
            title: 'Expressway Connectivity',
            desc: profile && Array.isArray(profile.highways)
                ? profile.highways.slice(0, 3).join(' • ')
                : `Direct Klang Valley expressway access serving ${city}, Subang Jaya, and Port Klang.`
        },
        {
            icon: 'fa-bolt',
            title: 'Power & Engineering',
            desc: [facts.powerSupply, facts.floorLoading, facts.ceilingHeight].filter(Boolean).join(' • ') || '3-Phase high-amp industrial power and reinforced factory floor slabs.'
        },
        {
            icon: 'fa-truck-fast',
            title: 'Container & Loading',
            desc: [facts.roadWidth, facts.lift].filter(Boolean).join(' • ') || 'Wide heavy-vehicle access roads engineered for 40-ft container circulation.'
        },
        {
            icon: 'fa-building-circle-check',
            title: 'Tenure & Corporate Profile',
            desc: [facts.tenure, facts.developer, facts.totalUnits].filter(Boolean).join(' • ') || `Established industrial enclave in ${section}, ${city}.`
        }
    ];

    const rawDbAltPark = String(
        (dbPark && (dbPark.alternative_park || (dbPark.specs && dbPark.specs.alternativePark))) || ''
    ).trim();
    const dbAltNames = rawDbAltPark
        ? rawDbAltPark.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
        : [];
    const propAltNames = [];
    for (const item of parkListings) {
        const rawPropAlt = String((item && item.alternativePark) || '').trim();
        if (!rawPropAlt) continue;
        rawPropAlt.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).forEach(v => propAltNames.push(v));
    }
    const altNameSet = new Set();
    const effectiveAltNames = [];
    for (const candidate of [
        ...dbAltNames,
        ...propAltNames,
        ...((profile && Array.isArray(profile.altNames)) ? profile.altNames : [])
    ]) {
        const clean = String(candidate || '').trim();
        const key = clean.toLowerCase();
        if (clean && key !== parkName.toLowerCase() && !altNameSet.has(key)) {
            altNameSet.add(key);
            effectiveAltNames.push(clean);
        }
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
            alternateName: effectiveAltNames.length > 0 ? effectiveAltNames : [parkName],
            description: (profile && profile.summary) || metaDesc,
            image: parkPhotos.length > 0 ? parkPhotos.slice(0, 5) : [heroBgImage],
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
                acceptedAnswer: { '@type': 'Answer', text: f.a }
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
                return { '@type': 'ListItem', position: idx + 1, item: listingNode };
            })
        });
    }

    const listingsHtml = parkListings.length > 0
        ? `<div class="property-grid">
               ${parkListings.map(p => renderStandardPropertyCardHtml(p, displayName, specialist)).join('')}
           </div>`
        : `<div class="seo-article-card" style="margin-bottom:1.5rem">
               <div class="seo-article-title"><i class="fa-solid fa-key" aria-hidden="true"></i> <span>Private &amp; Off-Market Units at ${escapeHtml(displayName)}</span></div>
               <div class="seo-article-body">
                   <p>Supply at <strong>${escapeHtml(displayName)}</strong> is tightly held${facts.totalUnits ? ` (${escapeHtml(facts.totalUnits)})` : ''}, and several owners market units confidentially off-market. Contact our territory specialist <strong>${escapeHtml(specialist.name)}</strong> directly for private availability and upcoming tenant handovers.</p>
               </div>
               <div style="display:flex;flex-wrap:wrap;gap:0.6rem;margin-top:0.95rem">
                   <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn loc-cta-btn-wa" style="min-block-size:38px;padding:0.48rem 1rem;border-radius:10px;font-size:0.82rem;font-weight:700;display:inline-flex;align-items:center;gap:0.42rem">
                       <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>WhatsApp ${escapeHtml(specialist.name)}</span>
                   </a>
                   <a href="/properties.html?location=${encodeURIComponent(city)}" class="loc-action-pill" style="min-block-size:38px;padding:0.48rem 1rem;border-radius:10px">
                       <span>Browse All ${escapeHtml(city)} Listings</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                   </a>
               </div>
           </div>
           ${sameCityAlternatives.length > 0 ? `
           <div class="loc-section-header" style="margin-top:2rem">
               <h2 class="location-section-title">Nearby Verified Factories in ${escapeHtml(city)}</h2>
               <p class="location-section-sub">Active factories and warehouses currently available near ${escapeHtml(displayName)}.</p>
           </div>
           <div class="property-grid">
               ${sameCityAlternatives.map(p => renderStandardPropertyCardHtml(p, p.park || city, specialist)).join('')}
           </div>` : ''}`;

    const hasMoreGalleryRows = orderedGalleryRows.length > INITIAL_VISIBLE_GALLERY_ROWS;
    const initialHiddenRowsCount = Math.max(0, orderedGalleryRows.length - INITIAL_VISIBLE_GALLERY_ROWS);
    const gallerySectionHtml = hasGallery
        ? `
        <section class="loc-band" id="park-photo-gallery">
            <div class="container">
                <div class="loc-section-header">
                    <h2 class="location-section-title">${escapeHtml(displayName)} Photo Gallery</h2>
                    <p class="location-section-sub">Actual verified exterior facades, loading bays, and wide access roads at ${escapeHtml(parkName)}.</p>
                </div>
                <div class="ssr-gallery-rows" id="park-gallery-rows" data-gallery-key="${escapeHtml(canonicalSlug)}" data-initial-rows="${INITIAL_VISIBLE_GALLERY_ROWS}" data-rows-step="${GALLERY_ROWS_STEP}">
                    ${orderedGalleryRows.map((row, rowPos) => `
                    <div class="ssr-gallery-grid ssr-gallery-row" data-listing-id="${escapeHtml(row.id)}" data-row-index="${row.rowIndex}"${rowPos >= INITIAL_VISIBLE_GALLERY_ROWS ? ' hidden' : ''}>
                        ${row.images.map((img, i) => `
                        <figure class="ssr-gallery-card">
                            <img src="${escapeHtml(img)}" alt="${escapeHtml(`${row.title} — ${displayName} View ${i + 1} (${section}, ${city})`)}" title="${escapeHtml(`${row.title} — Photo ${i + 1}`)}" width="420" height="315" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='/assets/images/hero.jpg';">
                        </figure>`).join('')}
                    </div>`).join('')}
                </div>
                ${hasMoreGalleryRows ? `
                <div class="ssr-gallery-actions">
                    <button type="button" class="ssr-gallery-toggle-btn" id="park-gallery-toggle-btn" aria-expanded="false" aria-controls="park-gallery-rows">
                        <i class="fa-solid fa-images" aria-hidden="true"></i>
                        <span>View More Photos (${initialHiddenRowsCount} more listing${initialHiddenRowsCount > 1 ? 's' : ''})</span>
                        <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                    </button>
                </div>` : ''}
                ${orderedGalleryRows.length > 1 ? `
                <script>
                (function(){
                    var wrap = document.getElementById('park-gallery-rows');
                    if (!wrap) return;
                    var rows = Array.prototype.slice.call(wrap.querySelectorAll('.ssr-gallery-row'));
                    if (rows.length < 2) return;
                    var initialCount = parseInt(wrap.getAttribute('data-initial-rows'), 10) || 4;
                    var stepCount = parseInt(wrap.getAttribute('data-rows-step'), 10) || 4;
                    var btn = document.getElementById('park-gallery-toggle-btn');

                    function applyVisibility(ordered, visibleCount) {
                        ordered.forEach(function(r, idx){
                            r.hidden = idx >= visibleCount;
                        });
                        if (!btn) return;
                        var remaining = Math.max(0, ordered.length - visibleCount);
                        if (remaining > 0) {
                            btn.setAttribute('aria-expanded', 'false');
                            btn.innerHTML = '<i class="fa-solid fa-images" aria-hidden="true"></i>'
                                + '<span>View More Photos (' + remaining + ' more listing' + (remaining > 1 ? 's' : '') + ')</span>'
                                + '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
                        } else {
                            btn.setAttribute('aria-expanded', 'true');
                            btn.innerHTML = '<i class="fa-solid fa-chevron-up" aria-hidden="true"></i>'
                                + '<span>Show Less</span>';
                        }
                    }

                    var key = 'mfs_park_gallery_rot_' + (wrap.getAttribute('data-gallery-key') || location.pathname);
                    var currentStart = parseInt(rows[0].getAttribute('data-row-index'), 10) || 0;
                    var ordered = rows;
                    var shouldRotate = true;
                    try {
                        var saved = localStorage.getItem(key);
                        if (saved === null) {
                            localStorage.setItem(key, String(currentStart));
                            shouldRotate = false;
                        } else {
                            var prev = parseInt(saved, 10);
                            var offset = Number.isFinite(prev) ? (prev + 1) % rows.length : (currentStart + 1) % rows.length;
                            localStorage.setItem(key, String(offset));
                            var byIndex = rows.slice().sort(function(a, b){
                                return (parseInt(a.getAttribute('data-row-index'), 10) || 0) - (parseInt(b.getAttribute('data-row-index'), 10) || 0);
                            });
                            ordered = byIndex.slice(offset).concat(byIndex.slice(0, offset));
                        }
                    } catch (_) {
                        var fallbackOffset = (currentStart + 1) % rows.length;
                        var sorted = rows.slice().sort(function(a, b){
                            return (parseInt(a.getAttribute('data-row-index'), 10) || 0) - (parseInt(b.getAttribute('data-row-index'), 10) || 0);
                        });
                        ordered = sorted.slice(fallbackOffset).concat(sorted.slice(0, fallbackOffset));
                    }

                    if (shouldRotate) {
                        var frag = document.createDocumentFragment();
                        ordered.forEach(function(r){ frag.appendChild(r); });
                        wrap.appendChild(frag);
                    }

                    var visibleCount = Math.min(ordered.length, initialCount);
                    applyVisibility(ordered, visibleCount);

                    if (btn) {
                        btn.addEventListener('click', function(){
                            if (visibleCount >= ordered.length) {
                                visibleCount = Math.min(ordered.length, initialCount);
                                applyVisibility(ordered, visibleCount);
                                var section = document.getElementById('park-photo-gallery');
                                if (section && typeof section.scrollIntoView === 'function' && section.getBoundingClientRect().top < 0) {
                                    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                            } else {
                                visibleCount = Math.min(ordered.length, visibleCount + stepCount);
                                applyVisibility(ordered, visibleCount);
                            }
                        });
                    }
                })();
                </script>` : ''}
            </div>
        </section>`
        : '';

    const heroPowerKpi = facts.powerSupply
        ? String(facts.powerSupply).replace(/,\s*3-?phase.*$/i, '').replace(/\s*\(.*?\)\s*/g, '').trim()
        : section;
    const heroEyebrowLocation = section && section.toLowerCase().includes(city.toLowerCase())
        ? section
        : `${city} • ${section}`;
    const subLocationText = section && section.toLowerCase().includes(city.toLowerCase())
        ? section
        : `${section}, ${city}`;

    const bodyHtml = `
    <!-- Architectural Hero (Standardized with location.html) -->
    <section class="location-hero" style="background-image:url('${escapeHtml(parkPhotos[0] || heroBgImage)}')">
        <div class="location-hero-overlay"></div>
        <div class="container location-hero-content">
            <nav class="loc-breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a>
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                <a href="/location.html?city=${encodeURIComponent(citySlug)}">${escapeHtml(city)}</a>
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                <span aria-current="page">${escapeHtml(parkName)}</span>
            </nav>

            <div class="loc-hero-top">
                <div class="loc-hero-copy">
                    <div class="location-badge-pill">
                        <i class="fa-solid fa-earth-americas" aria-hidden="true"></i>
                        <span>${escapeHtml(`${heroEyebrowLocation} • Updated ${dateInfo.en}`)}</span>
                    </div>
                    <h1 class="location-hero-title">${escapeHtml(displayName)} — Factory &amp; Warehouse For Sale &amp; Rent</h1>
                    <p class="location-hero-tagline">${escapeHtml((profile && profile.tagline) || `Verified factories and corporate warehouses in ${displayName}, ${city}, Selangor.`)}</p>
                    ${effectiveAltNames.length > 0 ? `<p class="hero-alt-names">Also searched as: <strong>${escapeHtml(effectiveAltNames.join(' · '))}</strong></p>` : ''}
                </div>
                <div class="loc-hero-actions">
                    <a href="#available-units" class="loc-hero-btn-primary">
                        <span>${parkListings.length > 0 ? `View ${parkListings.length} Unit${parkListings.length > 1 ? 's' : ''}` : 'View Availability'}</span>
                        <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
                    </a>
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="loc-hero-btn-wa">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>WhatsApp ${escapeHtml(specialist.name)}</span>
                    </a>
                </div>
            </div>

            <div class="location-quick-stats">
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-building"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${parkListings.length > 0 ? `${parkListings.length} Verified Unit${parkListings.length > 1 ? 's' : ''}` : 'Off-Market Ready'}</div>
                        <div class="location-stat-label">Active Listings</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-tag"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(priceSummary.kpiValue)}</div>
                        <div class="location-stat-label">Price Guide</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-file-contract"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml((facts.tenure || 'Industrial Title').replace(/\s*\(.*?\)/g, ''))}</div>
                        <div class="location-stat-label">Land Tenure</div>
                    </div>
                </div>
                <div class="location-stat-card">
                    <span class="loc-stat-icon" aria-hidden="true"><i class="fa-solid fa-bolt"></i></span>
                    <div class="loc-stat-meta">
                        <div class="location-stat-val">${escapeHtml(heroPowerKpi)}</div>
                        <div class="location-stat-label">${facts.powerSupply ? 'Power Supply' : 'Industrial Zone'}</div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Band 1: Standardized Property Grid -->
    <section class="loc-band" id="available-units">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">Verified Industrial Units at ${escapeHtml(displayName)}</h2>
                <p class="location-section-sub">Owner-verified factories and corporate warehouses available for sale and rent in ${escapeHtml(subLocationText)}.</p>
                <div class="loc-header-actions">
                    <span class="loc-count-pill">
                        <i class="fa-solid fa-building" aria-hidden="true"></i>
                        <span>${parkListings.length > 0 ? `${parkListings.length} Active Unit${parkListings.length > 1 ? 's' : ''}` : 'Off-Market Units Available'}</span>
                    </span>
                    ${priceSummary.summaryText ? `<span class="loc-count-pill"><i class="fa-solid fa-tag" aria-hidden="true"></i><span>${escapeHtml(priceSummary.summaryText)}</span></span>` : ''}
                    <a href="/properties.html?location=${encodeURIComponent(city)}" class="loc-action-pill">
                        <span>All ${escapeHtml(city)} Listings</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </a>
                </div>
            </div>

            ${listingsHtml}
        </div>
    </section>

    <!-- Band 2: Strategic Market Overview, Technical Specs & Logistics Grid -->
    <section class="loc-band loc-band--tinted">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">${escapeHtml(displayName)} — Specifications &amp; Logistics Overview</h2>
                <p class="location-section-sub">Verified development profile, technical building specs, highway connectivity, and recommended industrial usages.</p>
            </div>

            <div class="ssr-two-col">
                <article class="seo-article-card">
                    <div class="seo-article-title">
                        <i class="fa-solid fa-chart-line" aria-hidden="true"></i>
                        <span>Strategic Industrial Profile — ${escapeHtml(activeAltParkName || parkName)}</span>
                    </div>
                    <div class="seo-article-body">
                        ${(() => {
                            if (!activeAltParkName) {
                                return `<p>${escapeHtml((profile && profile.summary) || (dbPark && dbPark.remarks) || `${displayName} is an established industrial hub in ${section}, ${city}, Selangor with convenient Klang Valley expressway connectivity.`)}</p>`;
                            }
                            const matchedAltDbPark = parks.find(pk =>
                                pk && !pk.hidden && pk.name && parksMatchLoose(pk.name, parkName) &&
                                String(pk.alternative_park || (pk.specs && pk.specs.alternativePark) || '')
                                    .split(/[,;\n]+/).some(part => slugify(part.trim()) === reqAltSlug)
                            );
                            const altRemarks = matchedAltDbPark && matchedAltDbPark.remarks ? String(matchedAltDbPark.remarks).trim() : '';
                            if (altRemarks) return `<p>${escapeHtml(altRemarks)}</p>`;
                            const altBits = [];
                            altBits.push(`${activeAltParkName} is a dedicated industrial pocket within ${parkName}, ${city}, Selangor.`);
                            if (facts.propertyType) altBits.push(`Featured asset type${parkListings.length > 1 ? 's' : ''}: ${facts.propertyType}${facts.tenure ? ` (${facts.tenure})` : ''}.`);
                            if (facts.landArea || facts.builtUp) {
                                const areaParts = [facts.landArea ? `land area ${facts.landArea}` : '', facts.builtUp ? `built-up ${facts.builtUp}` : ''].filter(Boolean);
                                altBits.push(`Typical specifications cover ${areaParts.join(' and ')}.`);
                            }
                            if (priceSummary.summaryText) altBits.push(`Current market guide: ${priceSummary.summaryText}.`);
                            return `<p>${escapeHtml(altBits.join(' '))}</p>`;
                        })()}
                        ${(() => {
                            if (profile && Array.isArray(profile.highlights) && profile.highlights.length) {
                                if (!activeAltParkName) {
                                    return `<ul class="ssr-highlights-list">${profile.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`;
                                }
                            }
                            const targetName = activeAltParkName || parkName;
                            const altHighlights = (activeAltParkName && altProfile && Array.isArray(altProfile.highlights) && altProfile.highlights.length)
                                ? altProfile.highlights
                                : [
                                    `${facts.tenure ? `${facts.tenure} ` : ''}${facts.propertyType || 'industrial'} units located within ${activeAltParkName ? `${parkName}, ` : ''}${city}.`,
                                    [
                                        facts.powerSupply ? `${facts.powerSupply} power supply` : '',
                                        facts.lift ? `Cargo/service lift (${facts.lift})` : '',
                                        facts.roadAddress ? `Direct access via ${facts.roadAddress}` : ''
                                    ].filter(Boolean).join(' • ') || `Practical loading access and functional industrial layout at ${targetName}.`,
                                    profile && Array.isArray(profile.highways) && profile.highways.length
                                        ? `Strategic connectivity via ${profile.highways.slice(0, 3).join(', ')}.`
                                        : `Minutes to major Klang Valley expressways serving ${city} and surrounding industrial hubs.`
                                ];
                            return `<ul class="ssr-highlights-list">${altHighlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`;
                        })()}
                        ${(() => {
                            if (!activeAltParkName && profile && profile.bmSummary) {
                                return `<div class="ssr-bm-box"><strong>Ringkasan Bahasa Melayu (${escapeHtml(dateInfo.bm)}):</strong> ${escapeHtml(profile.bmSummary)}</div>`;
                            }
                            const targetName = activeAltParkName || parkName;
                            const bmText = (activeAltParkName && altProfile && altProfile.bmSummary)
                                ? altProfile.bmSummary
                                : `Senarai terkini ${facts.propertyType ? facts.propertyType.toLowerCase() : 'hartanah industri'}${facts.tenure ? ` (${facts.tenure})` : ''} di ${targetName}${activeAltParkName ? `, ${parkName}` : ''}, ${city} untuk dijual dan disewa${priceSummary.summaryText ? ` (${priceSummary.summaryText})` : ''}.`;
                            return `<div class="ssr-bm-box"><strong>Ringkasan Bahasa Melayu (${escapeHtml(dateInfo.bm)}):</strong> ${escapeHtml(bmText)}</div>`;
                        })()}
                        ${(() => {
                            const toLabel = (entry) => {
                                if (typeof entry === 'string') return entry.trim();
                                if (entry && typeof entry === 'object') {
                                    return String(entry.label || entry.name || entry.title || entry.value || '').trim();
                                }
                                return '';
                            };
                            const rawSuitable = activeAltParkName
                                ? parkListings.flatMap(it => Array.isArray(it.suitableFor) ? it.suitableFor : [])
                                : ((profile && Array.isArray(profile.suitableFor)) ? profile.suitableFor : []);
                            const seenTag = new Set();
                            let tags = [];
                            for (const item of rawSuitable) {
                                const lbl = toLabel(item);
                                const key = lbl.toLowerCase();
                                if (lbl && !seenTag.has(key)) {
                                    seenTag.add(key);
                                    tags.push(lbl);
                                }
                            }
                            if (!tags.length && altProfile && Array.isArray(altProfile.suitableFor)) {
                                tags = altProfile.suitableFor.map(toLabel).filter(Boolean);
                            }
                            if (!tags.length && profile && Array.isArray(profile.suitableFor)) {
                                tags = profile.suitableFor.map(toLabel).filter(Boolean);
                            }
                            if (!tags.length) return '';
                            return `
                            <div style="margin-top:0.95rem">
                                <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;margin-bottom:0.4rem">Ideal Industrial Operations</div>
                                <div class="ssr-suitable-tags">
                                    ${tags.map(s => `<span class="ssr-suitable-pill"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>${escapeHtml(s)}</span></span>`).join('')}
                                </div>
                            </div>`;
                        })()}
                    </div>
                </article>

                <div class="ssr-spec-card">
                    <div class="seo-article-title" style="margin-bottom:0.65rem">
                        <i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>
                        <span>Technical Specifications${activeAltParkName ? ` — ${escapeHtml(activeAltParkName)}` : ''}</span>
                    </div>
                    <table class="ssr-spec-table">
                        <tbody>${factRowsHtml}</tbody>
                    </table>
                </div>
            </div>

            <div class="logistics-grid">
                ${logisticsCards.map(item => `
                <div class="logistics-card">
                    <div class="logistics-card-head">
                        <div class="logistics-icon-wrap" aria-hidden="true"><i class="fa-solid ${item.icon}"></i></div>
                        <h3 class="logistics-card-title">${escapeHtml(item.title)}</h3>
                    </div>
                    <p class="logistics-card-desc">${escapeHtml(item.desc)}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    ${gallerySectionHtml}

    <!-- Band 3: Native FAQ Accordion, Territory Specialist CTA & Nearby Parks -->
    <section class="loc-band${hasGallery ? ' loc-band--tinted' : ''}">
        <div class="container">
            <div class="loc-section-header">
                <h2 class="location-section-title">Frequently Asked Questions — ${escapeHtml(displayName)}</h2>
                <p class="location-section-sub">Key answers on freehold tenure, land &amp; built-up sizes, power supply, pricing, and highway links.</p>
            </div>

            <div class="loc-faq-grid">
                ${faqs.map((f, idx) => `
                <details class="faq-accordion-item"${idx === 0 ? ' open' : ''}>
                    <summary class="faq-accordion-header">
                        <span class="faq-marker" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>
                        <span>${escapeHtml(f.q)}</span>
                    </summary>
                    <div class="faq-accordion-body">${escapeHtml(f.a)}</div>
                </details>`).join('')}
            </div>

            <!-- Standardized Dark Specialist CTA Banner -->
            <div class="loc-cta-banner">
                <div class="loc-cta-agent">
                    <img src="${escapeHtml(specialist.image)}" alt="${escapeHtml(specialist.name)}" class="loc-cta-avatar" width="60" height="60" loading="lazy" onerror="this.onerror=null;this.src='/assets/branding/company_logo.png';">
                    <div class="loc-cta-copy">
                        <div class="loc-cta-role">Territory Specialist &bull; ${escapeHtml(parkName)}</div>
                        <h2>${escapeHtml(specialist.name)}${specialist.ren ? ` (${escapeHtml(specialist.ren)})` : ''}</h2>
                        <p>Looking to buy, rent, or market a unit at ${escapeHtml(displayName)}? Get verified active units, latest transacted prices, and fast on-site viewing appointments.</p>
                    </div>
                </div>
                <div class="loc-cta-actions">
                    <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn loc-cta-btn-wa">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> <span>WhatsApp ${escapeHtml(specialist.phone)}</span>
                    </a>
                    <a href="/#owner-section" class="btn loc-cta-btn-owner">
                        <i class="fa-solid fa-plus" aria-hidden="true"></i> <span>List Your Property</span>
                    </a>
                </div>
            </div>

            <!-- Nearby Klang Valley Industrial Parks Explorer -->
            <div class="loc-parks-dock">
                <div class="loc-parks-dock-head">
                    <h3 class="loc-parks-dock-title">
                        <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
                        <span>Explore Nearby Klang Valley Industrial Parks</span>
                    </h3>
                    <a href="/location.html?city=${encodeURIComponent(citySlug)}" class="loc-action-pill">
                        <span>All ${escapeHtml(city)} Parks</span> <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </a>
                </div>
                <div class="parks-chip-grid">
                    ${relatedParks.map(rp => `
                    <a href="/parks/${escapeHtml(rp.slug)}" class="park-chip">
                        <i class="fa-solid fa-map-pin" aria-hidden="true"></i>
                        <span>${escapeHtml(rp.displayName)}</span>
                    </a>`).join('')}
                </div>
            </div>
        </div>
    </section>`;

    const html = renderSsrPage({
        title: metaTitle,
        description: metaDesc,
        canonicalUrl,
        ogImage: ogLeadImage,
        ogType: 'website',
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
