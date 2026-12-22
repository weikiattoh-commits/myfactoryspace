'use strict';

/**
 * Vercel Serverless Function: Dynamic Auto-Updating XML Sitemap (with Image Sitemap)
 *
 * Route: /sitemap.xml -> rewritten to /api/sitemap
 *
 * Pulls live Active listings, enriched Industrial Park SEO hubs, City hubs, and Insights
 * directly from Supabase so Google Search Console always sees fresh URLs and images.
 */

const {
    SITE_ORIGIN,
    loadCatalogData,
    escapeXml,
    normalizeImageUrl,
    isActiveStatus,
    buildPropertySlug,
    getCurrentMonthYear
} = require('./_supabase');

const {
    discoverAllParkDirectoryEntries,
    getHeroImageForCity
} = require('./_park-profiles');

const DEFAULT_INSIGHT_SLUGS = [
    'petaling-jaya-section-51-51a-industrial-transformation',
    'factory-power-supply-amp-and-floor-loading-guide-selangor',
    'port-klang-and-bandar-bukit-raja-logistics-outlook',
    'malaysia-bomba-fire-certificate-and-doe-industrial-compliance',
    'subang-jaya-hitech-and-grade-a-warehouse-demand-2026',
    'case-study-securing-compliant-cold-chain-facility-shah-alam'
];

function toIsoDate(val, fallback) {
    if (!val) return fallback;
    try {
        const d = new Date(val);
        if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    } catch (_) {}
    return fallback;
}

function renderUrlEntry(entry) {
    const imagesXml = Array.isArray(entry.images) && entry.images.length > 0
        ? entry.images.slice(0, 5).map(img => `
        <image:image>
            <image:loc>${escapeXml(img.loc)}</image:loc>${img.title ? `
            <image:title>${escapeXml(img.title)}</image:title>` : ''}
        </image:image>`).join('')
        : '';

    return `    <url>
        <loc>${escapeXml(entry.loc)}</loc>
        <lastmod>${escapeXml(entry.lastmod)}</lastmod>
        <changefreq>${escapeXml(entry.changefreq)}</changefreq>
        <priority>${escapeXml(entry.priority)}</priority>${imagesXml}
    </url>`;
}

async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET, HEAD');
        res.end('Method Not Allowed');
        return;
    }

    const today = getCurrentMonthYear().isoDate;
    let catalog = { properties: [], parks: [], insightsArticles: [] };
    try {
        catalog = await loadCatalogData();
    } catch (_) {
        // Fallback gracefully to static + curated hubs so Google never hits a 500 on /sitemap.xml
    }

    const activeProperties = (catalog.properties || []).filter(isActiveStatus);
    const urls = [];
    const seenLocs = new Set();

    function addUrl(entry) {
        if (!entry || !entry.loc || seenLocs.has(entry.loc)) return;
        seenLocs.add(entry.loc);
        urls.push(entry);
    }

    // 1. Core Pages
    addUrl({
        loc: `${SITE_ORIGIN}/`,
        lastmod: today,
        changefreq: 'daily',
        priority: '1.0',
        images: [{ loc: `${SITE_ORIGIN}/assets/images/hero.jpg`, title: 'MyFactorySpace Klang Valley Industrial Factories & Warehouses' }]
    });
    addUrl({
        loc: `${SITE_ORIGIN}/properties.html`,
        lastmod: today,
        changefreq: 'daily',
        priority: '0.9'
    });
    addUrl({
        loc: `${SITE_ORIGIN}/insights.html`,
        lastmod: today,
        changefreq: 'weekly',
        priority: '0.8'
    });

    // 2. City Hubs
    const cities = [
        { slug: 'shah-alam', title: 'Shah Alam Industrial Factories & Warehouses', img: '/assets/images/drone_shahalam.jpg' },
        { slug: 'subang-jaya', title: 'Subang Jaya Industrial Parks & Warehouses', img: '/assets/images/drone_subang.jpg' },
        { slug: 'petaling-jaya', title: 'Petaling Jaya Industrial Factories & Warehouses', img: '/assets/images/drone_pj.jpg' },
        { slug: 'klang', title: 'Klang & Port Klang Logistics Warehouses', img: '/assets/images/drone_klang.jpg' }
    ];
    for (const c of cities) {
        addUrl({
            loc: `${SITE_ORIGIN}/location.html?city=${c.slug}`,
            lastmod: today,
            changefreq: 'weekly',
            priority: '0.9',
            images: [{ loc: `${SITE_ORIGIN}${c.img}`, title: c.title }]
        });
    }

    // 3 & 4. All Indexable Industrial Park SEO Hubs (Strictly driven by live Supabase `parks` + Active `properties`)
    const directoryParks = discoverAllParkDirectoryEntries(
        catalog.parks || [],
        activeProperties,
        { strictLive: catalog.supabaseLoaded === true }
    );
    for (const entry of directoryParks) {
        if (!entry.hasRichData) continue;

        const imgEntries = [];
        for (const pp of entry.activeListings) {
            for (const imgUrl of (pp.images || [])) {
                if (imgEntries.length >= 4) break;
                if (!imgEntries.some(x => x.loc === imgUrl)) {
                    imgEntries.push({ loc: imgUrl, title: `${entry.displayName} — ${pp.title}` });
                }
            }
        }
        if (imgEntries.length === 0) {
            const fallbackHero = (entry.profile && entry.profile.heroImage) || getHeroImageForCity(entry.city);
            imgEntries.push({ loc: normalizeImageUrl(fallbackHero), title: entry.displayName });
        }

        const latestPropDate = entry.activeListings
            .map(p => toIsoDate(p.updatedAt || p.createdAt, ''))
            .filter(Boolean)
            .sort()
            .pop();

        addUrl({
            loc: `${SITE_ORIGIN}/parks/${entry.slug}`,
            lastmod: latestPropDate || toIsoDate(entry.dbPark && entry.dbPark.updatedAt, today),
            changefreq: entry.curated || entry.activeCount > 0 ? 'daily' : 'weekly',
            priority: entry.slug === 'i-parc-2-shah-alam' ? '0.95' : (entry.curated ? '0.92' : '0.88'),
            images: imgEntries
        });
    }

    // 5. All Live Active Properties (/property/<slug>) with Image Sitemap entries
    for (const prop of activeProperties) {
        const slug = buildPropertySlug(prop);
        if (!slug) continue;
        const imgs = (prop.images && prop.images.length > 0 ? prop.images : [prop.primaryImage])
            .slice(0, 5)
            .map((imgUrl, idx) => ({
                loc: imgUrl,
                title: idx === 0
                    ? `${prop.title} — ${prop.type} in ${prop.park || prop.location}`
                    : `${prop.title} Photo ${idx + 1}`
            }));

        addUrl({
            loc: `${SITE_ORIGIN}/property/${encodeURIComponent(slug)}`,
            lastmod: toIsoDate(prop.updatedAt || prop.createdAt, today),
            changefreq: 'weekly',
            priority: prop.featured ? '0.88' : '0.85',
            images: imgs
        });
    }

    // 6. Insights Articles (live Supabase articles + default built-in articles)
    const insightSlugs = new Set(DEFAULT_INSIGHT_SLUGS);
    for (const art of (catalog.insightsArticles || [])) {
        if (art && art.slug && art.published !== false) {
            insightSlugs.add(String(art.slug).trim());
        }
    }
    for (const slug of insightSlugs) {
        if (!slug) continue;
        addUrl({
            loc: `${SITE_ORIGIN}/insights.html?article=${encodeURIComponent(slug)}`,
            lastmod: today,
            changefreq: 'monthly',
            priority: '0.7'
        });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(renderUrlEntry).join('\n')}
</urlset>
`;

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    res.end(req.method === 'HEAD' ? '' : xml);
}

module.exports = handler;
