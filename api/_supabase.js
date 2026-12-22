'use strict';

/**
 * Shared Server-Side Supabase & SEO Utility Helper for Vercel Serverless Functions
 *
 * Zero external npm dependencies (uses Node.js built-in fetch).
 * Mirrors js/supabase-client.js 3-layer DB resolution:
 *   1. Vercel Environment Variables (SUPABASE_URL + SUPABASE_ANON_KEY when storageOnly !== true)
 *   2. Built-in default Supabase project
 *   3. Optional custom full-DB routing stored in site_settings (key: 'general_settings' -> primarySupabaseCloud)
 */

const { resolvePublicConfig } = require('./public-config');

const SITE_ORIGIN = 'https://www.myfactoryspace.com';
const BUILTIN_SUPABASE_URL = 'https://vnsinkesbbikeqbywxfd.supabase.co';
const BUILTIN_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuc2lua2VzYmJpa2VxYnl3eGZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2NzE2NTMsImV4cCI6MjEwNjI0NzY1M30.gaZwIgcxixKIZXya0yrIaQ36mSAzZHMwsaQXZj9aEZA';

const DEFAULT_AGENT = {
    id: 'default-weikiat',
    name: 'Wei Kiat',
    ren: 'REN 44824',
    phone: '+6016-311 7162',
    whatsapp: '60163117162',
    email: 'info@MyFactorySpace.com',
    image: `${SITE_ORIGIN}/assets/branding/company_logo.png`
};

const DEFAULT_BRANDING = {
    companyName: 'MyFactorySpace',
    primaryColor: '#059669',
    primaryDarkColor: '#064e3b',
    accentColor: '#dcfce7',
    logoUrl: `${SITE_ORIGIN}/assets/branding/company_logo.png`,
    logoHeight: 66,
    contactEmail: 'info@MyFactorySpace.com',
    contactPhone: '+60 3-9054 8582',
    contactAddress: 'No. 2-3, Jalan Radin Anum 2, Bandar Baru Sri Petaling, 57000 Kuala Lumpur',
    facebook: 'https://www.facebook.com/myfactoryspacemy',
    instagram: 'https://www.instagram.com/myfactoryspacemy/',
    whatsapp: '60163117162',
    copyright: '© 2026 MyFactorySpace Real Estate. All rights reserved.',
    insightsEnabled: true
};

let _cachedDbTarget = null;
let _cachedDbTargetTs = 0;
const DB_TARGET_TTL_MS = 60 * 1000;

async function fetchJsonWithTimeout(url, headers, timeoutMs = 4500) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        const res = await fetch(url, {
            method: 'GET',
            headers: Object.assign({ Accept: 'application/json' }, headers || {}),
            signal: controller ? controller.signal : undefined
        });
        if (!res.ok) return null;
        return await res.json();
    } catch (_) {
        return null;
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function queryRest(target, pathAndQuery, timeoutMs = 4500) {
    if (!target || !target.url || !target.anonKey) return null;
    const endpoint = `${target.url.replace(/\/+$/, '')}/rest/v1/${pathAndQuery.replace(/^\/+/, '')}`;
    return fetchJsonWithTimeout(
        endpoint,
        {
            apikey: target.anonKey,
            Authorization: `Bearer ${target.anonKey}`
        },
        timeoutMs
    );
}

/**
 * Resolve active Supabase database project matching frontend routing rules.
 */
async function resolveActiveSupabaseTarget() {
    if (_cachedDbTarget && Date.now() - _cachedDbTargetTs < DB_TARGET_TTL_MS) {
        return _cachedDbTarget;
    }

    const envCfg = resolvePublicConfig(process.env);
    if (envCfg && envCfg.configured && envCfg.url && envCfg.anonKey && envCfg.storageOnly !== true) {
        _cachedDbTarget = { url: envCfg.url, anonKey: envCfg.anonKey, source: 'vercel-env' };
        _cachedDbTargetTs = Date.now();
        return _cachedDbTarget;
    }

    const builtIn = {
        url: BUILTIN_SUPABASE_URL,
        anonKey: BUILTIN_SUPABASE_ANON_KEY,
        source: 'builtin'
    };

    try {
        const rows = await queryRest(
            builtIn,
            'site_settings?key=eq.general_settings&select=key,value&limit=1',
            3000
        );
        const generalVal = Array.isArray(rows) && rows[0] ? rows[0].value : null;
        const pCloud = generalVal && typeof generalVal === 'object' ? generalVal.primarySupabaseCloud : null;
        if (
            pCloud &&
            (pCloud.enabled === true || String(pCloud.enabled) === 'true') &&
            !(pCloud.storageOnly === true || String(pCloud.storageOnly) === 'true') &&
            typeof pCloud.url === 'string' &&
            /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(pCloud.url.trim().replace(/\/+$/, '')) &&
            typeof pCloud.anonKey === 'string' &&
            pCloud.anonKey.trim().length >= 20
        ) {
            _cachedDbTarget = {
                url: pCloud.url.trim().replace(/\/+$/, ''),
                anonKey: pCloud.anonKey.trim(),
                source: 'custom-primary'
            };
            _cachedDbTargetTs = Date.now();
            return _cachedDbTarget;
        }
    } catch (_) {}

    _cachedDbTarget = builtIn;
    _cachedDbTargetTs = Date.now();
    return _cachedDbTarget;
}

function escapeHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeXml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
    return JSON.stringify(obj)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function slugify(text) {
    return String(text || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-{2,}/g, '-');
}

function normalizeImageUrl(rawUrl, fallback = `${SITE_ORIGIN}/assets/images/hero.jpg`) {
    if (!rawUrl || typeof rawUrl !== 'string') return fallback;
    const clean = rawUrl.trim();
    if (!clean || clean.startsWith('data:')) return fallback;
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.startsWith('//')) return `https:${clean}`;
    if (clean.startsWith('/')) return `${SITE_ORIGIN}${clean}`;
    return `${SITE_ORIGIN}/${clean.replace(/^\.?\//, '')}`;
}

function extractCleanImages(rawProp) {
    const specs = rawProp && rawProp.specs && typeof rawProp.specs === 'object' ? rawProp.specs : {};

    const cleanList = (list) => {
        if (!Array.isArray(list)) return [];
        const seen = new Set();
        const out = [];
        for (const item of list) {
            if (typeof item !== 'string') continue;
            const trimmed = item.trim();
            if (!trimmed || trimmed.startsWith('data:')) continue;
            const full = normalizeImageUrl(trimmed, '');
            if (full && !seen.has(full)) {
                seen.add(full);
                out.push(full);
            }
        }
        return out;
    };

    // Strict priority matching js/scripts.js:
    // 1. Public watermarked rawProp.images  2. Public watermarked specs.images
    // 3. Single image fallback              4. Private unwatermarked specs.rawImages ONLY if no watermarked images exist
    const topImages = cleanList(rawProp && rawProp.images);
    if (topImages.length > 0) return topImages;

    const specImages = cleanList(specs.images);
    if (specImages.length > 0) return specImages;

    const singleCandidates = [];
    if (typeof (rawProp && rawProp.image) === 'string') singleCandidates.push(rawProp.image);
    if (typeof specs.image === 'string') singleCandidates.push(specs.image);
    const singleClean = cleanList(singleCandidates);
    if (singleClean.length > 0) return singleClean;

    return cleanList(specs.rawImages);
}

function normalizeProperty(row) {
    if (!row || typeof row !== 'object') return null;
    const specs = row.specs && typeof row.specs === 'object' ? row.specs : {};
    const images = extractCleanImages(row);
    const merged = Object.assign({}, specs, {
        id: row.id != null ? String(row.id) : String(specs.id || ''),
        title: String(row.title || specs.title || 'Industrial Property').trim(),
        location: String(row.location || specs.location || 'Selangor').trim(),
        park: String(row.park || specs.park || '').trim(),
        type: String(row.type || specs.type || 'Industrial Factory').trim(),
        tenure: String(row.tenure || specs.tenure || '').trim(),
        price: row.price != null && String(row.price).trim() !== '' ? String(row.price).trim() : String(specs.price || '').trim(),
        intent: String(row.intent || specs.intent || specs.priceType || '').trim(),
        landArea: String(row.land_area || specs.landArea || specs.land_area || '').trim(),
        builtUp: String(row.built_up || specs.builtUp || specs.built_up || '').trim(),
        power: String(row.power || specs.power || '').trim(),
        floorLoad: String(row.floor_load || specs.floorLoad || specs.floor_load || '').trim(),
        ceilingHeight: String(row.ceiling_height || row.ceiling_clear || row.ceiling_eave || row.ceiling_peak || row.height || specs.ceilingHeight || specs.ceilingClear || specs.ceilingEave || specs.height || '').trim(),
        ceilingEave: String(row.ceiling_eave || specs.ceilingEave || '').trim(),
        ceilingPeak: String(row.ceiling_peak || specs.ceilingPeak || '').trim(),
        road: String(row.road || specs.road || '').trim(),
        usage: String(row.usage || specs.usage || '').trim(),
        lift: String(row.lift || specs.lift || '').trim(),
        loadingBay: String(row.loading_bay || specs.loadingBay || specs.loading_bay || '').trim(),
        status: String(row.status || specs.status || 'Active').trim(),
        featured: row.featured === true || specs.featured === true,
        description: String(row.description || specs.description || '').trim(),
        suitableFor: Array.isArray(specs.suitableFor) ? specs.suitableFor : (Array.isArray(row.suitableFor) ? row.suitableFor : []),
        assignedAgentId: specs.assignedAgentId || row.assigned_agent_id || row.assignedAgentId || null,
        createdByAgentId: specs.createdByAgentId || row.created_by_agent_id || row.createdByAgentId || null,
        images,
        primaryImage: images[0] || `${SITE_ORIGIN}/assets/images/hero.jpg`,
        createdAt: row.created_at || specs.createdAt || null,
        updatedAt: row.updated_at || specs.updatedAt || row.created_at || null
    });
    return merged;
}

function normalizePark(row) {
    if (!row || typeof row !== 'object') return null;
    const specs = row.specs && typeof row.specs === 'object' ? row.specs : {};
    return {
        id: String(row.id || ''),
        name: String(row.name || '').trim(),
        city: String(row.city || row.location || '').trim(),
        section: String(row.section || specs.section || '').trim(),
        hidden: row.hidden === true,
        agentId: row.agent_id || specs.agentId || null,
        agentName: row.agent_name || specs.agentName || '',
        remarks: String(row.remarks || specs.remarks || '').trim(),
        specs,
        updatedAt: row.updated_at || row.created_at || null
    };
}

function normalizeAgent(row) {
    if (!row || typeof row !== 'object') return null;
    const specs = row.specs && typeof row.specs === 'object' ? row.specs : {};
    const parks = Array.isArray(row.parks) ? row.parks : (Array.isArray(specs.parks) ? specs.parks : (Array.isArray(specs.assignedParks) ? specs.assignedParks : []));
    const phone = String(row.phone || specs.phone || DEFAULT_AGENT.phone).trim();
    const rawWa = String(row.whatsapp || specs.whatsapp || phone).replace(/\D/g, '');
    const wa = rawWa.startsWith('0') ? `6${rawWa}` : (rawWa || DEFAULT_AGENT.whatsapp);
    return {
        id: row.id != null ? String(row.id) : String(specs.id || ''),
        name: String(row.name || specs.name || DEFAULT_AGENT.name).trim(),
        ren: String(row.ren || specs.ren || '').trim(),
        phone,
        whatsapp: wa,
        email: String(row.email || specs.email || DEFAULT_AGENT.email).trim(),
        bio: String(row.bio || specs.bio || '').trim(),
        image: normalizeImageUrl(row.image || specs.image || '', `${SITE_ORIGIN}/assets/branding/company_logo.png`),
        parks
    };
}

function parseNumericPrice(priceStr) {
    if (priceStr == null) return null;
    const raw = String(priceStr).trim();
    if (!raw || /call|poa|negotiable|tba|upon/i.test(raw)) return null;
    const cleaned = raw.replace(/,/g, '');
    const milMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:mil|million|m)\b/i);
    if (milMatch) return Math.round(parseFloat(milMatch[1]) * 1000000);
    const kMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*k\b/i);
    if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
    const numMatch = cleaned.match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return null;
    const val = parseFloat(numMatch[1]);
    return Number.isFinite(val) && val > 0 ? val : null;
}

function isRentListing(prop) {
    if (!prop) return false;
    const intent = String(prop.intent || '').toLowerCase();
    const price = String(prop.price || '').toLowerCase();
    const title = String(prop.title || '').toLowerCase();
    if (intent.includes('rent') || intent.includes('lease')) return true;
    if (intent.includes('sale') || intent.includes('sell') || intent.includes('buy')) return false;
    if (price.includes('/mo') || price.includes('month') || price.includes('pm')) return true;
    const num = parseNumericPrice(prop.price);
    if (num && num < 250000 && !title.includes('for sale')) return true;
    return false;
}

function formatMYR(amount, isRent = false) {
    if (!Number.isFinite(amount) || amount <= 0) return 'Price Upon Inquiry';
    const formatted = 'RM ' + Math.round(amount).toLocaleString('en-MY');
    return isRent ? `${formatted} / month` : formatted;
}

function formatDisplayPrice(prop) {
    if (!prop) return 'Price Upon Inquiry';
    const num = parseNumericPrice(prop.price);
    if (num) return formatMYR(num, isRentListing(prop));
    return prop.price ? String(prop.price).trim() : 'Price Upon Inquiry';
}

function isActiveStatus(prop) {
    const st = String((prop && prop.status) || 'Active').trim().toLowerCase();
    return st === 'active' || st === 'available' || st === 'for sale' || st === 'for rent' || st === '';
}

function buildPropertySlug(prop) {
    if (!prop || !prop.id) return '';
    const parts = [];
    const title = String(prop.title || '').trim();
    const park = String(prop.park || '').trim();
    const type = String(prop.type || '').trim();
    const location = String(prop.location || '').trim();

    if (title) parts.push(title);
    if (park && !title.toLowerCase().includes(park.toLowerCase())) parts.push(park);
    if (type && !title.toLowerCase().includes(type.toLowerCase())) parts.push(type);
    if (location && !parts.join(' ').toLowerCase().includes(location.toLowerCase())) parts.push(location);

    const base = slugify(parts.join(' ')).slice(0, 82).replace(/-+$/, '');
    const idClean = String(prop.id).trim();
    return base ? `${base}-${idClean}` : idClean;
}

function normalizeParkMatchKey(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/indisutrial/g, 'industrial')
        .replace(/[^a-z0-9]+/g, '');
}

function parksMatchLoose(a, b) {
    const ka = normalizeParkMatchKey(a);
    const kb = normalizeParkMatchKey(b);
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    // Prevent "iparc1" from matching "iparc2" or "pjs5" from matching "pjs11"
    const numA = (ka.match(/\d+/g) || []).join(',');
    const numB = (kb.match(/\d+/g) || []).join(',');
    if (numA && numB && numA !== numB) return false;
    if (ka.length >= 5 && kb.includes(ka)) return true;
    if (kb.length >= 5 && ka.includes(kb)) return true;
    return false;
}

function resolveAgentForPark(parkName, parkRecord, agents, fallbackPhone) {
    if (!Array.isArray(agents) || agents.length === 0) return DEFAULT_AGENT;

    if (parkRecord && parkRecord.agentId) {
        const byId = agents.find(a => String(a.id) === String(parkRecord.agentId));
        if (byId) return byId;
    }
    if (parkRecord && parkRecord.agentName) {
        const target = String(parkRecord.agentName).trim().toLowerCase();
        const byName = agents.find(a => String(a.name || '').trim().toLowerCase() === target);
        if (byName) return byName;
    }

    if (parkName) {
        const byTerritory = agents.find(a =>
            Array.isArray(a.parks) &&
            a.parks.some(p => {
                const pName = typeof p === 'string' ? p : (p && p.name ? p.name : '');
                return pName && parksMatchLoose(parkName, pName);
            })
        );
        if (byTerritory) return byTerritory;
    }

    // If no territory specialist is explicitly assigned to this park, prefer primary/default lead agent
    // (matching DEFAULT_AGENT / Wei Kiat or site WhatsApp) rather than arbitrarily picking agents[0].
    const cleanFallbackWa = String(fallbackPhone || DEFAULT_AGENT.whatsapp).replace(/\D/g, '');
    const primaryMatch = agents.find(a => {
        const wa = String(a.whatsapp || a.phone || '').replace(/\D/g, '');
        return (cleanFallbackWa && wa && wa.endsWith(cleanFallbackWa.slice(-9))) ||
            String(a.name || '').toLowerCase().includes('wei kiat');
    });
    return primaryMatch || DEFAULT_AGENT;
}

function resolveAgentForProperty(prop, agents, parks) {
    if (!Array.isArray(agents) || agents.length === 0) return DEFAULT_AGENT;
    if (!prop) return resolveAgentForPark('', null, agents);

    if (prop.assignedAgentId) {
        const explicit = agents.find(a => String(a.id) === String(prop.assignedAgentId));
        if (explicit) return explicit;
    }

    if (prop.park) {
        const parkRec = Array.isArray(parks)
            ? parks.find(pk => pk && parksMatchLoose(prop.park, pk.name))
            : null;
        if (parkRec && parkRec.agentId) {
            const byParkId = agents.find(a => String(a.id) === String(parkRec.agentId));
            if (byParkId) return byParkId;
        }
        if (parkRec && parkRec.agentName) {
            const target = String(parkRec.agentName).trim().toLowerCase();
            const byParkName = agents.find(a => String(a.name || '').trim().toLowerCase() === target);
            if (byParkName) return byParkName;
        }
        const byParkTerritory = agents.find(a =>
            Array.isArray(a.parks) &&
            a.parks.some(p => {
                const pName = typeof p === 'string' ? p : (p && p.name ? p.name : '');
                return pName && parksMatchLoose(prop.park, pName);
            })
        );
        if (byParkTerritory) return byParkTerritory;
    }

    if (prop.title) {
        const byTitle = agents.find(a =>
            Array.isArray(a.parks) &&
            a.parks.some(p => {
                const pName = typeof p === 'string' ? p : (p && p.name ? p.name : '');
                return pName && parksMatchLoose(prop.title, pName);
            })
        );
        if (byTitle) return byTitle;
    }

    if (prop.createdByAgentId) {
        const byCreator = agents.find(a => String(a.id) === String(prop.createdByAgentId));
        if (byCreator) return byCreator;
    }

    return resolveAgentForPark('', null, agents);
}

async function loadCatalogData() {
    const target = await resolveActiveSupabaseTarget();
    const [propsRaw, parksRaw, agentsRaw, settingsRaw] = await Promise.all([
        queryRest(target, 'properties?select=*'),
        queryRest(target, 'parks?select=*'),
        queryRest(target, 'agents?select=*&order=id.asc'),
        queryRest(target, 'site_settings?key=in.(general_settings,branding_settings,insights_articles)&select=key,value')
    ]);

    const properties = Array.isArray(propsRaw) ? propsRaw.map(normalizeProperty).filter(Boolean) : [];
    const parks = Array.isArray(parksRaw) ? parksRaw.map(normalizePark).filter(Boolean) : [];
    const agents = Array.isArray(agentsRaw) ? agentsRaw.map(normalizeAgent).filter(Boolean) : [];

    const settingsMap = {};
    if (Array.isArray(settingsRaw)) {
        for (const row of settingsRaw) {
            if (row && row.key) settingsMap[row.key] = row.value;
        }
    }

    const gen = (settingsMap.general_settings && typeof settingsMap.general_settings === 'object') ? settingsMap.general_settings : {};
    const genBranding = (gen.branding && typeof gen.branding === 'object') ? gen.branding : {};
    const sepBranding = (settingsMap.branding_settings && typeof settingsMap.branding_settings === 'object') ? settingsMap.branding_settings : {};
    // Merge both cleanly so general_settings.branding (saved by Dashboard > Settings) always applies
    const br = Object.assign({}, sepBranding, genBranding);

    const pickColor = (val, fallback) => /^#[0-9a-f]{3,8}$/i.test(String(val || '').trim()) ? String(val).trim() : fallback;
    const parsedLogoH = br.logoHeight !== undefined && br.logoHeight !== null && !Number.isNaN(Number(br.logoHeight))
        ? Math.max(28, Math.min(120, parseInt(br.logoHeight, 10)))
        : DEFAULT_BRANDING.logoHeight;
    const rawWaSetting = String(gen.whatsapp || gen.whatsappNumber || gen.phone || DEFAULT_BRANDING.whatsapp).replace(/\D/g, '');
    const normalizedWaSetting = rawWaSetting.startsWith('0') ? `6${rawWaSetting}` : (rawWaSetting || DEFAULT_BRANDING.whatsapp);

    const branding = {
        companyName: String(br.companyName || gen.companyName || DEFAULT_BRANDING.companyName).trim() || DEFAULT_BRANDING.companyName,
        primaryColor: pickColor(br.primaryColor, DEFAULT_BRANDING.primaryColor),
        primaryDarkColor: pickColor(br.primaryDarkColor, DEFAULT_BRANDING.primaryDarkColor),
        accentColor: pickColor(br.accentColor, DEFAULT_BRANDING.accentColor),
        logoUrl: normalizeImageUrl(br.logoUrl || br.logo || gen.logoUrl || '', DEFAULT_BRANDING.logoUrl),
        logoHeight: parsedLogoH,
        faviconUrl: normalizeImageUrl(br.faviconUrl || '', ''),
        contactEmail: String(gen.email || gen.contactEmail || DEFAULT_BRANDING.contactEmail).trim(),
        contactPhone: String(gen.phone || gen.contactPhone || DEFAULT_BRANDING.contactPhone).trim(),
        contactAddress: String(gen.address || gen.contactAddress || DEFAULT_BRANDING.contactAddress).trim(),
        facebook: String(gen.facebook || DEFAULT_BRANDING.facebook).trim(),
        instagram: String(gen.instagram || DEFAULT_BRANDING.instagram).trim(),
        whatsapp: normalizedWaSetting,
        copyright: String(gen.copyright || DEFAULT_BRANDING.copyright).trim(),
        insightsEnabled: !(gen.insightsEnabled === false || String(gen.insightsEnabled) === 'false')
    };

    const insightsArticles = Array.isArray(settingsMap.insights_articles) ? settingsMap.insights_articles : [];

    return {
        target,
        supabaseLoaded: Boolean(Array.isArray(propsRaw) || Array.isArray(parksRaw)),
        properties,
        parks,
        agents,
        branding,
        insightsArticles
    };
}

function getCurrentMonthYear() {
    const now = new Date();
    const enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const bmMonths = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
    // Shift UTC to Malaysia GMT+8
    const kl = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    const m = kl.getUTCMonth();
    const y = kl.getUTCFullYear();
    return {
        en: `${enMonths[m]} ${y}`,
        bm: `${bmMonths[m]} ${y}`,
        year: y,
        isoDate: kl.toISOString().slice(0, 10)
    };
}

function isMeaningfulSpec(val) {
    if (val === null || val === undefined) return false;
    const s = String(val).trim();
    if (!s) return false;
    if (/^(?:n\/a|na|none|null|undefined|-|—|0(?:\.0+)?(?:\s*(?:ft|feet|m|sqft|sq\s*ft|sf|amp|amps|a|kn\/m2|kn\/m²|ton|tons|bay|bays|lift|lifts))?)$/i.test(s)) {
        return false;
    }
    return true;
}

function buildWhatsAppUrl(agent, message) {
    const wa = (agent && agent.whatsapp) ? String(agent.whatsapp).replace(/\D/g, '') : DEFAULT_AGENT.whatsapp;
    const clean = wa.startsWith('0') ? `6${wa}` : (wa || DEFAULT_AGENT.whatsapp);
    return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

module.exports = {
    SITE_ORIGIN,
    DEFAULT_AGENT,
    DEFAULT_BRANDING,
    resolveActiveSupabaseTarget,
    loadCatalogData,
    escapeHtml,
    escapeXml,
    safeJsonLd,
    slugify,
    normalizeImageUrl,
    parseNumericPrice,
    isRentListing,
    formatMYR,
    formatDisplayPrice,
    isActiveStatus,
    buildPropertySlug,
    normalizeParkMatchKey,
    parksMatchLoose,
    resolveAgentForPark,
    resolveAgentForProperty,
    getCurrentMonthYear,
    isMeaningfulSpec,
    buildWhatsAppUrl
};
