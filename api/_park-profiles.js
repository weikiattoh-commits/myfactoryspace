'use strict';

/**
 * Curated Industrial Park Knowledge Base for Server-Rendered SEO Hub Pages
 *
 * Each entry holds verified, park-specific Malaysian industrial real estate facts,
 * natural EN + BM search variants, highway access, technical specs, and FAQs so
 * every indexed park hub delivers genuine value (avoiding thin/doorway pages).
 */

const { slugify, parksMatchLoose, normalizeParkMatchKey } = require('./_supabase');

const PARK_PROFILES = [
    {
        slug: 'i-parc-2-shah-alam',
        aliases: ['i-parc-2', 'iparc-2', 'iparc2', 'i-parc2', 'i-parc-2-hicom', 'i-parc-2-seksyen-26', 'iparc-2-shah-alam'],
        name: 'i-Parc 2',
        displayName: 'i-Parc 2 @ Shah Alam',
        altNames: ['I-PARC 2', 'iParc 2', 'i-Parc2', 'i-Parc 2 @ Hicom Industrial Park'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Seksyen 26 (Hicom Industrial Park)',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Freehold 3-Storey Semi-Detached Corporate Factories in Hicom Industrial Park, Seksyen 26 Shah Alam',
        metaTitleTemplate: 'i-Parc 2 @ Shah Alam (iParc 2) — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified i-Parc 2 (iParc 2 / i-Parc2) Freehold 3-storey semi-D factories for sale & rent at Hicom Industrial Park, Seksyen 26 Shah Alam. 64 units by Mah Sing, 7,920–13,060 sqft land, 150A power. {PRICE_SNIPPET}',
        summary: 'i-Parc 2 (widely searched as I-PARC 2, iParc 2, or i-Parc2) is a flagship Freehold industrial development by Mah Sing Group Berhad located inside Hicom Industrial Park, Seksyen 26, Shah Alam. Comprising 64 exclusive 3-storey semi-detached corporate factories across 19 acres, i-Parc 2 is engineered as a 4-in-1 corporate hub combining executive office, product showroom, high-bay warehouse, and clean production floor under one roof.',
        bmSummary: 'Mencari kilang semi-D 3 tingkat di i-Parc 2 (iParc 2 / i-Parc2), Hicom Industrial Park, Seksyen 26 Shah Alam? MyFactorySpace menyenaraikan unit pegangan bebas (Freehold) i-Parc 2 untuk dijual dan disewa lengkap dengan pelan spesifikasi, bekalan elektrik 3-fasa 150A, laluan kontena 66 kaki, serta akses terus ke Lebuhraya KESAS, ELITE, dan LKSA.',
        facts: {
            developer: 'Mah Sing Group Berhad',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: '3-Storey Semi-Detached Corporate Factory',
            totalUnits: '64 Units (~19 Acres)',
            landArea: '7,920 – 13,060 sq ft (Standard ~60\' × 132\')',
            builtUp: '4,535 – 7,683 sq ft (Types A, B & C)',
            powerSupply: '150 Amp, 3-Phase (415V TNB)',
            floorLoading: '10 kN/m² (Ground) / 5 kN/m² (Upper Floors)',
            ceilingHeight: 'Up to 28–30 ft Double-Volume Factory Area',
            roadWidth: '66-ft Wide Internal Container Access Roads',
            lift: '1.5-Ton Heavy-Duty Service Lift (Selected Layouts)'
        },
        highways: [
            'KESAS (Shah Alam Expressway) — 3 mins',
            'ELITE (North-South Central Link) — 5 mins',
            'LKSA (Kemuning–Shah Alam Highway) — 6 mins',
            'Federal Highway & LDP — 8–10 mins',
            'Subang Jaya / USJ — 5 mins | Port Klang — 25 mins'
        ],
        suitableFor: [
            'Corporate HQ & Administration',
            'E-Commerce & Fulfilment',
            'Warehousing & FMCG Distribution',
            'Light Manufacturing & Assembly',
            'Showrooms & Trade Outlets',
            'Medical, Precision & Clean Engineering'
        ],
        highlights: [
            'Freehold 4-in-1 corporate architecture combining showroom facade, office suites, warehouse racking zone, and production bay.',
            'Wide 66-ft internal roads built for smooth 40-ft container turning radius, loading, and motorized roller-shutter dispatch.',
            'Located in prime Seksyen 26 / Hicom Industrial Park beside Subang Jaya USJ, Proton City, and Sekitar 26 Business Park.',
            'Strong capital appreciation and high corporate tenant demand with direct access to KESAS, ELITE, LKSA, and Federal Highway.'
        ],
        faqs: [
            {
                q: 'What is the typical land size and built-up area for i-Parc 2 @ Shah Alam?',
                a: 'i-Parc 2 (iParc 2) comprises 64 Freehold 3-storey semi-detached factories. Land areas range from approximately 7,920 sq ft (standard 60\' × 132\' lots) up to 13,060 sq ft for corner plots, with built-up areas ranging from 4,535 sq ft to 7,683 sq ft across Types A, B, and C.'
            },
            {
                q: 'Is i-Parc 2 Freehold or Leasehold, and who is the developer?',
                a: 'i-Parc 2 in Seksyen 26 (Hicom Industrial Park), Shah Alam is a Freehold (Pegangan Bebas) industrial development developed by Mah Sing Group Berhad.'
            },
            {
                q: 'What are the power supply, floor loading, and road specifications at i-Parc 2?',
                a: 'Standard i-Parc 2 units come equipped with 150 Amp 3-phase power supply, 10 kN/m² ground-floor loading (5 kN/m² on upper office floors), motorized roller shutters, 66-ft wide internal roads for container access, and optional 1.5-ton service lifts on larger layouts.'
            },
            {
                q: 'Berapakah harga jualan dan sewa kilang di i-Parc 2 Shah Alam?',
                a: 'Harga jualan kilang semi-D pegangan bebas (Freehold) di i-Parc 2 @ Hicom Industrial Park lazimnya bermula sekitar RM 4.8 juta hingga RM 7.5 juta bergantung kepada saiz tanah, keluasan binaan, dan kedudukan lot (intermediate atau corner), manakala kadar sewa bulanan lazimnya sekitar RM 16,000 hingga RM 28,000 sebulan. Hubungi pakar wilayah kami untuk senarai terkini dan unit off-market.'
            },
            {
                q: 'Which highways connect directly to i-Parc 2 Seksyen 26 Shah Alam?',
                a: 'i-Parc 2 enjoys immediate expressway connectivity to KESAS Highway, ELITE Highway (to KLIA), LKSA, Federal Highway, and LDP — placing Subang Jaya USJ within 5 minutes and Port Klang within 25 minutes.'
            },
            {
                q: 'Are off-market i-Parc 2 units available for sale or rent?',
                a: 'Yes. Because i-Parc 2 only has 64 units in total, several owners prefer confidential private marketing. Contact our MyFactorySpace Seksyen 26 specialist directly via WhatsApp for verified active listings and private off-market units.'
            }
        ],
        matchKeywords: ['i-parc 2', 'iparc 2', 'i-parc2', 'iparc2']
    },
    {
        slug: 'sekitar-26-shah-alam',
        aliases: ['sekitar-26', 'sekitar-26-business-park', 'sekitar26'],
        name: 'Sekitar 26 Business Park',
        displayName: 'Sekitar 26 Business Park @ Shah Alam',
        altNames: ['Sekitar 26', 'Sekitar 26 Industrial Park', 'Sekitar 26 Seksyen 26'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Seksyen 26 (Hicom Industrial Estate)',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Modern Freehold 3-Storey Semi-Detached Corporate Factories & Business Suites in Seksyen 26, Shah Alam',
        metaTitleTemplate: 'Sekitar 26 Business Park Shah Alam — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Explore Freehold 3-storey semi-D factories and corporate warehouses at Sekitar 26 Business Park, Seksyen 26 Shah Alam. Modern glass facade, lift-equipped layouts, KESAS & ELITE access. {PRICE_SNIPPET}',
        summary: 'Sekitar 26 Business Park is an integrated Freehold commercial and light industrial enclave in Seksyen 26, Shah Alam, right beside i-Parc 2 and Hicom Industrial Estate. Known for its modern architectural glass frontage, dedicated service lifts, and generous parking bays, Sekitar 26 is favored by multinational distributors, corporate showrooms, and logistics headquarters.',
        bmSummary: 'Senarai terkini kilang semi-D dan gudang pegangan bebas (Freehold) di Sekitar 26 Business Park, Seksyen 26 Shah Alam untuk dijual dan disewa dengan akses pantas ke KESAS dan ELITE.',
        facts: {
            developer: 'Paramount Property (Sekitar 26)',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: '3-Storey Semi-Detached Factory & Corporate Warehouse',
            landArea: '9,000 – 14,500+ sq ft',
            builtUp: '6,500 – 11,000+ sq ft',
            powerSupply: '150 – 200 Amp, 3-Phase',
            floorLoading: '10 kN/m² (Ground) / 5 kN/m² (Upper)',
            ceilingHeight: '25 – 30 ft Warehouse Clear Height',
            roadWidth: '66-ft Wide Internal Roads',
            lift: '1.5-Ton Passenger / Goods Lift'
        },
        highways: [
            'KESAS Highway — 3 mins',
            'ELITE Expressway — 4 mins',
            'LKSA & Federal Highway — 7 mins',
            'Subang Jaya USJ — 5 mins'
        ],
        suitableFor: [
            'Corporate Headquarters & Showrooms',
            'Warehousing & Distribution',
            'E-Commerce & Fulfilment',
            'Light Production & Assembly'
        ],
        highlights: [
            'Prime Freehold corporate address in Seksyen 26 with contemporary glass showroom elevation.',
            'Built-in cargo/passenger lift and generous loading aprons ideal for container unloading.',
            'Minutes from Subang Jaya, KESAS, ELITE, and established workforce townships.'
        ],
        faqs: [
            {
                q: 'What tenure and property types are available in Sekitar 26 Business Park?',
                a: 'Sekitar 26 Business Park offers Freehold 3-storey semi-detached industrial factories and modern business suites tailored for corporate HQ, showroom, and warehousing operations.'
            },
            {
                q: 'Where is Sekitar 26 located in Shah Alam?',
                a: 'Sekitar 26 is located in Seksyen 26 (Hicom Industrial Estate), Shah Alam, adjacent to i-Parc 2 and right next to the KESAS and ELITE expressway interchanges.'
            }
        ],
        matchKeywords: ['sekitar 26', 'sekitar26']
    },
    {
        slug: 'ace-industrial-park-shah-alam',
        aliases: ['ace-industrial-park', 'ace-industrial-shah-alam'],
        name: 'Ace Industrial Park',
        displayName: 'Ace Industrial Park @ Shah Alam',
        altNames: ['Ace Industrial Park Seksyen 15', 'Ace Industrial Hub'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Seksyen 15',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'High-Specification Semi-Detached Factories in Central Seksyen 15, Shah Alam',
        metaTitleTemplate: 'Ace Industrial Park Shah Alam — Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified semi-detached factories and warehouses for sale & rent at Ace Industrial Park, Seksyen 15 Shah Alam. High ceilings, 40ft container access, direct Federal Highway & LKSA links. {PRICE_SNIPPET}',
        summary: 'Ace Industrial Park in Seksyen 15, Shah Alam is a strategic light-to-medium industrial cluster offering high-specification semi-detached factories with wide turning radii for 40-ft containers, strong power provisions, and direct frontage along Shah Alam’s core Federal Highway and LKSA logistics spine.',
        bmSummary: 'Kilang semi-D dan gudang moden di Ace Industrial Park, Seksyen 15 Shah Alam untuk dijual dan disewa berdekatan Lebuhraya Persekutuan dan LKSA.',
        facts: {
            tenure: 'Leasehold / Freehold (Plot-Dependent)',
            propertyType: '3-Storey Semi-Detached Corporate Factory',
            landArea: '10,000 – 16,000+ sq ft',
            builtUp: '7,000 – 12,000+ sq ft',
            powerSupply: '150 – 200 Amp, 3-Phase',
            floorLoading: '10 – 15 kN/m²',
            ceilingHeight: '28 – 35 ft Clear Height',
            roadWidth: 'Wide Heavy-Vehicle Turning Radius'
        },
        highways: [
            'Federal Highway — 3 mins',
            'LKSA Highway — 2 mins',
            'KESAS & NKVE — 8 mins'
        ],
        suitableFor: [
            'Warehousing & Distribution',
            'Manufacturing & Assembly',
            'Corporate Offices & Showrooms',
            'Logistics & Supply Chain Operations'
        ],
        highlights: [
            'Central Seksyen 15 Shah Alam location right beside Federal Highway and LKSA.',
            'Generous built-up footprints suited for high-bay racking and production lines.',
            'Easy access to skilled Shah Alam workforce, banks, and commercial amenities.'
        ],
        faqs: [
            {
                q: 'What makes Ace Industrial Park in Seksyen 15 popular for logistics?',
                a: 'Its central Seksyen 15 location offers 2–3 minute access to LKSA and Federal Highway, wide heavy-vehicle roads, and high warehouse ceilings suitable for regional distribution.'
            }
        ],
        matchKeywords: ['ace industrial']
    },
    {
        slug: 'tiong-nam-industrial-park-shah-alam',
        aliases: ['tiong-nam-industrial-park', 'tiong-nam-shah-alam', 'tiong-nam-seksyen-15', 'tiong-nam-seksyen-23'],
        name: 'Tiong Nam Industrial Park',
        displayName: 'Tiong Nam Industrial Park @ Shah Alam',
        altNames: ['Tiong Nam Shah Alam', 'Tiong Nam Business Park Shah Alam'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Seksyen 15 / Seksyen 23',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Established Semi-Detached & Corporate Factories by Tiong Nam in Shah Alam',
        metaTitleTemplate: 'Tiong Nam Industrial Park Shah Alam — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Browse verified semi-detached factories and warehouses at Tiong Nam Industrial Park, Shah Alam (Seksyen 15 & 23). High ceiling, heavy floor load, prime Federal Highway & KESAS access. {PRICE_SNIPPET}',
        summary: 'Tiong Nam Industrial Park @ Shah Alam is a proven industrial hub developed by Tiong Nam Logistics Holdings, offering spacious 3-storey semi-detached factories across prime Shah Alam Seksyen 15 and Seksyen 23 zones with rapid access to Federal Highway, LKSA, and KESAS.',
        bmSummary: 'Kilang semi-D dan gudang di Tiong Nam Industrial Park, Shah Alam untuk dijual dan disewa dengan akses mudah ke Lebuhraya Persekutuan, LKSA dan KESAS.',
        facts: {
            developer: 'Tiong Nam Properties',
            tenure: 'Leasehold / Freehold (Phase-Dependent)',
            propertyType: '3-Storey Semi-Detached Factory & Warehouse',
            landArea: '9,000 – 15,000+ sq ft',
            builtUp: '6,500 – 10,500+ sq ft',
            powerSupply: '150 – 200 Amp, 3-Phase',
            floorLoading: '10 – 15 kN/m²',
            ceilingHeight: '28 – 32 ft Warehouse Height'
        },
        highways: [
            'Federal Highway — 4 mins',
            'LKSA & KESAS — 5 mins',
            'Port Klang — 25 mins'
        ],
        suitableFor: [
            'Logistics & Supply Chain Operations',
            'Warehousing & Distribution',
            'Manufacturing & Assembly',
            'E-Commerce & Fulfilment'
        ],
        highlights: [
            'Purpose-built by Malaysia’s leading logistics group for smooth container operations.',
            'High corporate occupancy in central Shah Alam industrial belt.',
            'Strong rental yield and proven liquidity for industrial investors.'
        ],
        faqs: [
            {
                q: 'What factory layouts are available at Tiong Nam Industrial Park Shah Alam?',
                a: 'Tiong Nam Industrial Park in Shah Alam features 3-storey semi-detached corporate factories typically spanning 6,500 to 10,500+ sq ft built-up, ideal for warehousing, distribution, and light-to-medium manufacturing.'
            }
        ],
        matchKeywords: ['tiong nam']
    },
    {
        slug: 'hicom-glenmarie-shah-alam',
        aliases: ['hicom-glenmarie', 'hicom-glenmarie-industrial-park', 'glenmarie-industrial-park'],
        name: 'Hicom-Glenmarie Industrial Park',
        displayName: 'Hicom-Glenmarie Industrial Park @ Shah Alam',
        altNames: ['Hicom Glenmarie', 'Glenmarie Section U1'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Section U1 (Glenmarie)',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Prestigious Freehold Corporate HQ, Automotive & Industrial Enclave in Glenmarie, Shah Alam',
        metaTitleTemplate: 'Hicom-Glenmarie Industrial Park — Factory & Corporate HQ For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Find prime Freehold detached & semi-D factories, showrooms, and corporate HQ warehouses in Hicom-Glenmarie Industrial Park, Section U1 Shah Alam. Near Federal Highway, NKVE & Subang Airport. {PRICE_SNIPPET}',
        summary: 'Hicom-Glenmarie Industrial Park in Section U1, Shah Alam is one of Malaysia’s most prestigious Freehold corporate industrial estates, home to leading automotive 3S/4S flagships, multinational regional headquarters, and high-value logistics centers right beside Subang Jaya and Petaling Jaya.',
        bmSummary: 'Kilang pegangan bebas (Freehold), ibu pejabat korporat dan bilik pameran di Hicom-Glenmarie Industrial Park, Seksyen U1 Shah Alam.',
        facts: {
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Detached Factory, Semi-D Factory, Link Factory & Corporate HQ Showroom',
            landArea: '3,300 – 80,000+ sq ft',
            builtUp: '2,760 – 65,000+ sq ft',
            powerSupply: '150 – 1,000+ Amp, 3-Phase',
            floorLoading: '10 – 25 kN/m²',
            ceilingHeight: '25 – 40 ft Clear Height',
            roadWidth: 'Wide Corporate Industrial Boulevards'
        },
        highways: [
            'Federal Highway — 2 mins',
            'NKVE & GCE — 5 mins',
            'Subang Airport (SZB) — 10 mins'
        ],
        suitableFor: [
            'Corporate Offices & Administration',
            'Showrooms & Trade Outlets',
            'Automotive & Engineering Workshops',
            'Clean Manufacturing & Distribution'
        ],
        highlights: [
            'Malaysia’s premier Freehold automotive and corporate industrial address.',
            'Direct frontage and visibility along the Federal Highway–Subang corridor.',
            'LRT3 & KTM Subang Jaya proximity for white-collar and technical talent.'
        ],
        faqs: [
            {
                q: 'Why do multinational headquarters choose Hicom-Glenmarie Industrial Park?',
                a: 'Hicom-Glenmarie combines Freehold land titles, high-visibility corporate avenues, proximity to Petaling Jaya and Subang Jaya, and instant links to Federal Highway, NKVE, and Subang Airport.'
            },
            {
                q: 'What types and sizes of factories are available in Hicom-Glenmarie?',
                a: 'Hicom-Glenmarie offers 1.5-storey link factories (from ~3,300 sq ft land), 3-storey semi-detached corporate factories, and large detached corporate HQ buildings/showrooms spanning 10,000 to 80,000+ sq ft.'
            },
            {
                q: 'Are factories in Hicom-Glenmarie Freehold or Leasehold?',
                a: 'Hicom-Glenmarie Industrial Park in Section U1, Shah Alam is predominantly Freehold (Pegangan Bebas), making it one of the strongest capital-appreciation industrial enclaves in Klang Valley.'
            }
        ],
        matchKeywords: ['hicom-glenmarie', 'hicom glenmarie', 'glenmarie']
    },
    {
        slug: 'temasya-industrial-park-shah-alam',
        aliases: ['temasya', 'temasya-industrial-park', 'temasya-glenmarie'],
        name: 'Temasya Industrial Park',
        displayName: 'Temasya Industrial Park @ Glenmarie, Shah Alam',
        altNames: ['Temasya Glenmarie', 'Temasya Niaga'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Glenmarie (Section U1)',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Flagship Freehold Corporate Factories & Showrooms in Glenmarie, Shah Alam',
        metaTitleTemplate: 'Temasya Industrial Park Glenmarie — Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified Freehold semi-D & detached corporate factories at Temasya Industrial Park, Glenmarie Shah Alam. Ideal for HQ, showroom & clean logistics near Federal Highway & NKVE. {PRICE_SNIPPET}',
        summary: 'Temasya Industrial Park in Glenmarie (Section U1), Shah Alam is a master-planned Freehold business and industrial estate developed by I&P Group, offering wide boulevards, corporate detached/semi-D factories, and exceptional visibility along Federal Highway.',
        bmSummary: 'Kilang korporat dan gudang pegangan bebas (Freehold) di Temasya Industrial Park, Glenmarie Shah Alam.',
        facts: {
            developer: 'I&P Group (Sime Darby Property)',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Semi-Detached & Detached Corporate Factory',
            landArea: '12,000 – 50,000+ sq ft',
            builtUp: '9,000 – 45,000+ sq ft',
            powerSupply: '150 – 600 Amp, 3-Phase',
            floorLoading: '10 – 20 kN/m²',
            ceilingHeight: '26 – 35 ft Clear Height',
            roadWidth: 'Wide Master-Planned Industrial Roads'
        },
        highways: [
            'Federal Highway — 2 mins',
            'NKVE & ELITE — 5 mins',
            'Subang Airport (SZB) — 10 mins'
        ],
        suitableFor: [
            'Corporate Offices & Administration',
            'Showrooms & Trade Outlets',
            'High-Tech Assembly & Clean Warehousing'
        ],
        highlights: [
            'Prestigious Freehold Glenmarie corporate address with wide landscaped roads.',
            'Surrounded by global automotive brands, engineering MNCs, and Subang Jaya amenities.'
        ],
        faqs: [
            {
                q: 'Are factories in Temasya Industrial Park Freehold?',
                a: 'Yes, Temasya Industrial Park in Glenmarie, Shah Alam is a coveted Freehold industrial enclave highly sought after for long-term corporate headquarters and automotive showrooms.'
            },
            {
                q: 'What are typical land and built-up sizes in Temasya Industrial Park?',
                a: 'Semi-detached and detached corporate factories in Temasya typically range from 12,000 to 50,000+ sq ft of land with 9,000 to 45,000+ sq ft of built-up area, suitable for HQ, showroom, and clean logistics.'
            },
            {
                q: 'How is highway access from Temasya Industrial Park?',
                a: 'Temasya sits 2 minutes from Federal Highway and 5 minutes from NKVE and ELITE, with quick access to Subang Jaya, Petaling Jaya, and Subang Airport (SZB).'
            }
        ],
        matchKeywords: ['temasya']
    },
    {
        slug: 'i-parc-1-shah-alam',
        aliases: ['i-parc-1', 'iparc-1', 'iparc1', 'i-parc1'],
        name: 'i-Parc 1',
        displayName: 'i-Parc 1 @ Shah Alam',
        altNames: ['I-PARC 1', 'iParc 1', 'i-Parc1'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Bukit Jelutong (Seksyen U8)',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Freehold 3-Storey Semi-Detached Corporate Factories by Mah Sing in Bukit Jelutong, Shah Alam',
        metaTitleTemplate: 'i-Parc 1 @ Shah Alam (iParc 1) — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Explore Freehold 3-storey semi-D factories for sale & rent at i-Parc 1 (iParc 1), Bukit Jelutong, Shah Alam. 42 units by Mah Sing, 7,920–14,270 sqft land, 150A power. {PRICE_SNIPPET}',
        summary: 'i-Parc 1 (also searched as I-PARC 1 or iParc 1) is the pioneer Freehold corporate factory development by Mah Sing Group Berhad in Bukit Jelutong (Seksyen U8), Shah Alam. Comprising 42 low-density 3-storey semi-detached factories, i-Parc 1 combines executive office, product showroom, warehouse, and clean production space with rapid NKVE and Guthrie Corridor Expressway (GCE) connectivity.',
        bmSummary: 'Kilang semi-D 3 tingkat pegangan bebas (Freehold) i-Parc 1 (iParc 1) di Bukit Jelutong (Seksyen U8), Shah Alam oleh Mah Sing Group (42 unit eksklusif) untuk dijual dan disewa.',
        facts: {
            developer: 'Mah Sing Group Berhad',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: '3-Storey Semi-Detached Corporate Factory',
            totalUnits: '42 Low-Density Units',
            landArea: '7,920 – 14,270 sq ft',
            builtUp: '5,400 – 7,300 sq ft',
            powerSupply: '150 Amp, 3-Phase',
            floorLoading: '7 kN/m² (Ground) / 5 kN/m² (Upper Floors)',
            ceilingHeight: '16 ft (Ground) / 13 ft (Upper Floors)',
            roadWidth: 'Wide Corporate Estate Roads'
        },
        highways: [
            'Guthrie Corridor Expressway (GCE) — 3 mins',
            'NKVE Highway — 4 mins',
            'ELITE & Federal Highway — 6 mins'
        ],
        suitableFor: [
            'Corporate Offices & Administration',
            'Warehousing & Distribution',
            'E-Commerce & Fulfilment',
            'Showrooms & Trade Outlets'
        ],
        highlights: [
            'Low-density Freehold estate of only 42 semi-detached corporate factories by Mah Sing Group.',
            'Prime Bukit Jelutong (Seksyen U8) corporate address with direct GCE & NKVE links.'
        ],
        faqs: [
            {
                q: 'What is the difference between i-Parc 1 and i-Parc 2 in Shah Alam?',
                a: 'Both are Freehold 3-storey semi-detached corporate factory developments by Mah Sing Group Berhad featuring 4-in-1 office/showroom/warehouse layouts. i-Parc 1 (42 units) is located in Bukit Jelutong (Seksyen U8) near GCE/NKVE, while i-Parc 2 (64 units) sits inside Hicom Industrial Park (Seksyen 26) near KESAS/ELITE.'
            },
            {
                q: 'What are the land size and built-up dimensions of i-Parc 1 @ Shah Alam?',
                a: 'i-Parc 1 units feature land areas from approximately 7,920 sq ft to 14,270 sq ft and built-up areas from 5,400 sq ft to 7,300 sq ft across 3-storey semi-detached corporate layouts.'
            },
            {
                q: 'What power supply and floor loading do i-Parc 1 factories provide?',
                a: 'Standard i-Parc 1 units are equipped with 150 Amp 3-phase power supply and floor loading of up to 7 kN/m² on the ground floor and 5 kN/m² on upper office floors.'
            }
        ],
        matchKeywords: ['i-parc 1', 'iparc 1', 'i-parc1', 'iparc1']
    },
    {
        slug: 'hicom-27-shah-alam',
        aliases: ['hicom-27', 'seksyen-27-shah-alam', 'hicom-industrial-estate'],
        name: 'Hicom 27',
        displayName: 'Hicom 27 Industrial Park @ Seksyen 27, Shah Alam',
        altNames: ['Hicom Section 27', 'Seksyen 27 Industrial Area'],
        city: 'Shah Alam',
        citySlug: 'shah-alam',
        section: 'Seksyen 27',
        state: 'Selangor',
        heroImage: '/assets/images/drone_shahalam.jpg',
        tagline: 'Established Medium & Heavy Manufacturing Hub in Seksyen 27, Shah Alam',
        metaTitleTemplate: 'Hicom 27 Shah Alam — Industrial Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Find factories, warehouses & industrial land in Hicom 27 (Seksyen 27 Shah Alam). High-amp power supply, heavy floor loads, next to ELITE & KESAS. {PRICE_SNIPPET}',
        summary: 'Hicom 27 (Seksyen 27, Shah Alam) is a major manufacturing and automotive supply-chain industrial zone neighboring Seksyen 26 (i-Parc 2 & Sekitar 26), renowned for heavy electrical capacity, detached industrial plants, and rapid ELITE & KESAS expressway access.',
        bmSummary: 'Kilang pembuatan, gudang dan tanah industri di Hicom 27 (Seksyen 27), Shah Alam berhampiran Lebuhraya ELITE dan KESAS.',
        facts: {
            tenure: 'Freehold / Leasehold (Plot-Dependent)',
            propertyType: 'Detached Factory, Semi-D Factory & Heavy Warehouse',
            landArea: '15,000 – 200,000+ sq ft',
            builtUp: '10,000 – 150,000+ sq ft',
            powerSupply: '200 – 1,000+ Amp, 3-Phase',
            floorLoading: '15 – 30 kN/m²',
            ceilingHeight: '28 – 42 ft Clear Height',
            roadWidth: 'Heavy Container Industrial Roads'
        },
        highways: [
            'ELITE Highway — 3 mins',
            'KESAS Highway — 4 mins',
            'LDP & Federal Highway — 10 mins'
        ],
        suitableFor: [
            'Manufacturing & Assembly',
            'Automotive & Engineering Workshops',
            'Heavy Warehousing & Logistics'
        ],
        highlights: [
            'Established heavy & medium industrial ecosystem with high TNB power capacity.',
            'Direct adjacency to ELITE Highway for rapid KLIA and North-South haulage.'
        ],
        faqs: [
            {
                q: 'Is Hicom 27 suitable for heavy manufacturing and high power loads?',
                a: 'Yes. Seksyen 27 (Hicom) hosts major automotive and industrial manufacturers with dedicated high-amp TNB substations (200A to 1,000+A) and heavy 15–30 kN/m² floor-loading slabs.'
            },
            {
                q: 'What factory sizes are available in Hicom 27 (Seksyen 27 Shah Alam)?',
                a: 'Hicom 27 features medium-to-large detached factories, semi-detached plants, and logistics warehouses ranging from 10,000 sq ft up to 150,000+ sq ft built-up.'
            },
            {
                q: 'How close is Hicom 27 to ELITE and KESAS expressways?',
                a: 'Hicom 27 is positioned just 3–4 minutes from both the ELITE and KESAS interchanges, giving direct freight corridors to KLIA, Subang Jaya, and Port Klang.'
            }
        ],
        matchKeywords: ['hicom 27', 'seksyen 27', 'section 27']
    },
    {
        slug: 'sime-uep-industrial-park-subang-jaya',
        aliases: ['sime-uep', 'sime-uep-industrial-park', 'uep-subang-jaya'],
        name: 'SIME UEP Industrial Park',
        displayName: 'SIME UEP Industrial Park @ Subang Jaya',
        altNames: ['Sime UEP', 'UEP Industrial Park USJ', 'Taman Perindustrian UEP'],
        city: 'Subang Jaya',
        citySlug: 'subang-jaya',
        section: 'USJ / Subang Jaya',
        state: 'Selangor',
        heroImage: '/assets/images/drone_subang.jpg',
        tagline: 'Master-Planned Freehold Logistics Warehouses & Corporate Factories in Subang Jaya',
        metaTitleTemplate: 'SIME UEP Industrial Park Subang Jaya — Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified Freehold factories, Grade-A warehouses, and corporate units in SIME UEP Industrial Park, Subang Jaya. Direct KESAS, ELITE & Federal Highway links. {PRICE_SNIPPET}',
        summary: 'SIME UEP Industrial Park in Subang Jaya is one of Selangor’s premier master-planned Freehold industrial parks, featuring expansive Grade-A logistics warehouses, semi-detached factories, and corporate headquarters strategically positioned at the junction of KESAS, ELITE, and Federal Highway.',
        bmSummary: 'Kilang dan gudang logistik pegangan bebas (Freehold) di SIME UEP Industrial Park, Subang Jaya untuk dijual dan disewa.',
        facts: {
            developer: 'Sime Darby Property',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Detached Warehouse, Semi-D Factory & Industrial Shoplots',
            powerSupply: '150 – 1,000+ Amp, 3-Phase',
            ceilingHeight: '28 – 42 ft Clear Height'
        },
        highways: [
            'KESAS Highway — 2 mins',
            'ELITE Expressway — 4 mins',
            'Federal Highway & LDP — 6 mins'
        ],
        suitableFor: [
            'Logistics & Supply Chain Operations',
            'Warehousing & Distribution',
            'E-Commerce & Fulfilment',
            'Corporate Offices & Manufacturing'
        ],
        highlights: [
            'Coveted Freehold Subang Jaya industrial estate by Sime Darby Property.',
            'Direct container haulage corridors to Port Klang, Shah Alam, and Kuala Lumpur.'
        ],
        faqs: [
            {
                q: 'What types of industrial properties are in SIME UEP Industrial Park?',
                a: 'SIME UEP Industrial Park includes large Grade-A distribution warehouses, semi-detached corporate factories, terraced light industrial units, and nearby commercial-industrial hubs such as Tiara Square.'
            }
        ],
        matchKeywords: ['sime uep', 'uep industrial', 'taman perindustrian uep']
    },
    {
        slug: 'subang-hi-tech-industrial-park-subang-jaya',
        aliases: ['subang-hi-tech', 'subang-hitech', 'subang-hi-tech-industrial-park'],
        name: 'Subang Hi-Tech Industrial Park',
        displayName: 'Subang Hi-Tech Industrial Park @ Subang Jaya',
        altNames: ['Subang HiTech', 'Subang Hi-Tech Batu Tiga'],
        city: 'Subang Jaya',
        citySlug: 'subang-jaya',
        section: 'Batu Tiga / Subang Jaya',
        state: 'Selangor',
        heroImage: '/assets/images/drone_subang.jpg',
        tagline: 'Freehold Clean Manufacturing, High-Tech HQ & Logistics Park in Subang Jaya',
        metaTitleTemplate: 'Subang Hi-Tech Industrial Park — Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Explore Freehold corporate factories and high-bay warehouses in Subang Hi-Tech Industrial Park, Subang Jaya. Clean industrial zoning, direct Federal Highway, ELITE & KESAS access. {PRICE_SNIPPET}',
        summary: 'Subang Hi-Tech Industrial Park is an established Freehold high-technology corporate and logistics hub situated along the Subang Jaya–Batu Tiga corridor, home to multinational electronics, pharmaceutical, biomedical, and regional 3PL distribution centers.',
        bmSummary: 'Kilang berteknologi tinggi dan gudang pegangan bebas (Freehold) di Subang Hi-Tech Industrial Park, Subang Jaya.',
        facts: {
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Detached Corporate Factory, Semi-D Factory & High-Bay Warehouse',
            powerSupply: '200 – 1,000+ Amp, 3-Phase',
            ceilingHeight: '30 – 40 ft Clear Height'
        },
        highways: [
            'Federal Highway — 2 mins',
            'ELITE & KESAS — 5 mins',
            'KTM Batu Tiga Station — 5 mins'
        ],
        suitableFor: [
            'High-Tech & Clean Manufacturing',
            'Pharmaceutical & Cold Chain Logistics',
            'Corporate HQ & Regional Distribution'
        ],
        highlights: [
            'Clean Freehold industrial zoning attracting Tier-1 MNCs and medical/tech operators.',
            'Unbeatable Federal Highway and ELITE connectivity between Shah Alam and Petaling Jaya.'
        ],
        faqs: [
            {
                q: 'Is Subang Hi-Tech Industrial Park Freehold?',
                a: 'Yes, Subang Hi-Tech Industrial Park offers highly sought-after Freehold industrial titles with modern clean-industry zoning.'
            }
        ],
        matchKeywords: ['subang hi-tech', 'subang hitech']
    },
    {
        slug: 'tiara-square-business-park-subang-jaya',
        aliases: ['tiara-square', 'tiara-square-business-park', 'tiara-square-business-centre'],
        name: 'Tiara Square Business Park',
        displayName: 'Tiara Square Business Park @ SIME UEP, Subang Jaya',
        altNames: ['Tiara Square Business Centre', 'Tiara Square USJ', 'Tiara Square Subang Jaya'],
        city: 'Subang Jaya',
        citySlug: 'subang-jaya',
        section: 'USJ',
        state: 'Selangor',
        heroImage: '/assets/images/drone_subang.jpg',
        tagline: 'Freehold Commercial-Industrial Shoplots, Offices & Showrooms in SIME UEP Subang Jaya',
        metaTitleTemplate: 'Tiara Square Business Park Subang Jaya — Shoplot & Office For Rent & Sale ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Find Freehold commercial-industrial shoplots, offices, and trade outlets at Tiara Square Business Park, SIME UEP Subang Jaya. Minutes to KESAS & ELITE. {PRICE_SNIPPET}',
        summary: 'Tiara Square Business Park (also known as Tiara Square Business Centre) sits within the thriving SIME UEP Industrial Park belt in Subang Jaya, developed by Titijaya Land Bhd. It offers practical Freehold commercial-industrial shoplots, corporate offices, and e-commerce trade outlets directly supporting surrounding factories and logistics hubs.',
        bmSummary: 'Kedai pejabat dan ruang perniagaan pegangan bebas (Freehold) oleh Titijaya Land Bhd di Tiara Square Business Park, SIME UEP Subang Jaya dengan akses pantas ke KESAS dan ELITE.',
        facts: {
            developer: 'Titijaya Land Bhd',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Commercial-Industrial Shoplot, Office & Showroom',
            landArea: '1,540 – 3,000+ sq ft',
            builtUp: '1,386 – 4,500+ sq ft',
            roadWidth: '66-ft Wide Access Roads'
        },
        highways: [
            'KESAS Highway — 3 mins',
            'ELITE & Federal Highway — 5 mins'
        ],
        suitableFor: [
            'Corporate Offices & Administration',
            'E-Commerce & Fulfilment',
            'Showrooms & Trade Outlets'
        ],
        highlights: [
            'Strategic Freehold commercial hub by Titijaya Land Bhd surrounded by SIME UEP factories and USJ townships.',
            'High practical value for SME offices, trading showrooms, and light storage.',
            'Minutes to KESAS, ELITE, and Federal Highway with established Subang Jaya workforce access.'
        ],
        faqs: [
            {
                q: 'What businesses operate at Tiara Square Business Park Subang Jaya?',
                a: 'Tiara Square hosts SME corporate offices, industrial supplier showrooms, logistics branches, and e-commerce fulfilment outfits serving Subang Jaya and Shah Alam.'
            }
        ],
        matchKeywords: ['tiara square', 'tiara square business centre']
    },
    {
        slug: 'prestij-16-subang-jaya',
        aliases: ['prestij-16', 'prestij-16-sime-uep'],
        name: 'Prestij 16',
        displayName: 'Prestij 16 @ SIME UEP, Subang Jaya',
        altNames: ['Prestij 16 SIME UEP', 'Prestij 16 Jalan TP 5A'],
        city: 'Subang Jaya',
        citySlug: 'subang-jaya',
        section: 'USJ',
        state: 'Selangor',
        heroImage: '/assets/images/drone_subang.jpg',
        tagline: 'Freehold Semi-Detached Corporate Factories by Binastra Corporation Bhd in SIME UEP Subang Jaya',
        metaTitleTemplate: 'Prestij 16 @ SIME UEP Subang Jaya — Semi-D Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified Prestij 16 Freehold semi-detached factories by Binastra Corporation Bhd along Jalan TP 5A, SIME UEP Subang Jaya. Minutes to KESAS & ELITE. {PRICE_SNIPPET}',
        summary: 'Prestij 16 is an exclusive Freehold semi-detached corporate factory enclave developed by Binastra Corporation Bhd along Jalan TP 5A inside SIME UEP Industrial Park, Subang Jaya. Designed for corporate headquarters, precision assembly, and warehousing, it offers modern frontage with direct access to KESAS and ELITE.',
        bmSummary: 'Senarai terkini kilang berkembar (Semi-D) pegangan bebas (Freehold) oleh Binastra Corporation Bhd di Prestij 16, SIME UEP Industrial Park, Subang Jaya dengan akses pantas ke KESAS dan ELITE.',
        facts: {
            developer: 'Binastra Corporation Bhd',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Semi-Detached Corporate Factory',
            landArea: '9,420+ sq ft',
            builtUp: '7,000+ sq ft',
            powerSupply: '150 Amp, 3-Phase',
            roadAddress: 'Jalan TP 5A'
        },
        highways: [
            'KESAS Highway — 2 mins',
            'ELITE Expressway — 4 mins',
            'Federal Highway & LDP — 6 mins'
        ],
        suitableFor: [
            'Corporate Headquarters & Showrooms',
            'Warehousing & Distribution',
            'Light Production & Assembly',
            'E-Commerce & Fulfilment'
        ],
        highlights: [
            'Freehold semi-detached corporate factory enclave developed by Binastra Corporation Bhd.',
            'Located along Jalan TP 5A with 150 Amp 3-phase power and practical loading frontage.',
            'Minutes to KESAS Highway, ELITE Expressway, Federal Highway, and LDP.'
        ],
        faqs: [
            {
                q: 'Who is the developer of Prestij 16 in SIME UEP Subang Jaya?',
                a: 'Prestij 16 is developed by Binastra Corporation Bhd along Jalan TP 5A within SIME UEP Industrial Park, Subang Jaya.'
            }
        ],
        matchKeywords: ['prestij 16']
    },
    {
        slug: 'tangkas-arena-subang-jaya',
        aliases: ['tangkas-arena', 'tangkas-arena-sime-uep'],
        name: 'Tangkas Arena',
        displayName: 'Tangkas Arena @ SIME UEP, Subang Jaya',
        altNames: ['Tangkas Arena SIME UEP', 'Tangkas Arena Jalan TP 3'],
        city: 'Subang Jaya',
        citySlug: 'subang-jaya',
        section: 'USJ',
        state: 'Selangor',
        heroImage: '/assets/images/drone_subang.jpg',
        tagline: 'Freehold Semi-Detached Corporate Factories by Mudahjuta Industries Sdn Bhd in SIME UEP Subang Jaya',
        metaTitleTemplate: 'Tangkas Arena @ SIME UEP Subang Jaya — Semi-D Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified Tangkas Arena Freehold semi-detached factories by Mudahjuta Industries Sdn Bhd along Jalan TP 3, SIME UEP Subang Jaya. 150A power & cargo lift. {PRICE_SNIPPET}',
        summary: 'Tangkas Arena is a Freehold semi-detached industrial development by Mudahjuta Industries Sdn Bhd located along Jalan TP 3 inside SIME UEP Industrial Park, Subang Jaya. Featuring functional multi-storey factory layouts, 150 Amp 3-phase power, and cargo lift access, it serves SME headquarters, distribution, and light manufacturing operators.',
        bmSummary: 'Senarai terkini kilang berkembar (Semi-D) pegangan bebas (Freehold) oleh Mudahjuta Industries Sdn Bhd di Tangkas Arena, SIME UEP Industrial Park, Subang Jaya dengan bekalan kuasa 150 Amp dan lif kargo.',
        facts: {
            developer: 'Mudahjuta Industries Sdn Bhd',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Semi-Detached Factory',
            landArea: '6,000+ sq ft',
            builtUp: '9,600+ sq ft',
            powerSupply: '150 Amp, 3-Phase',
            lift: 'Cargo / Service Lift',
            roadAddress: 'Jalan TP 3'
        },
        highways: [
            'KESAS Highway — 2 mins',
            'ELITE Expressway — 4 mins',
            'Federal Highway & LDP — 6 mins'
        ],
        suitableFor: [
            'Corporate Headquarters & Showrooms',
            'Warehousing & Distribution',
            'Light Production & Assembly',
            'E-Commerce & Fulfilment'
        ],
        highlights: [
            'Freehold semi-detached factory enclave developed by Mudahjuta Industries Sdn Bhd.',
            'Equipped with 150 Amp 3-phase power supply and built-in cargo/service lift along Jalan TP 3.',
            'Minutes to KESAS Highway, ELITE Expressway, Federal Highway, and LDP.'
        ],
        faqs: [
            {
                q: 'Who is the developer of Tangkas Arena in SIME UEP Subang Jaya?',
                a: 'Tangkas Arena is developed by Mudahjuta Industries Sdn Bhd along Jalan TP 3 within SIME UEP Industrial Park, Subang Jaya.'
            }
        ],
        matchKeywords: ['tangkas arena']
    },
    {
        slug: 'pj-51-business-centre-petaling-jaya',
        aliases: ['pj-51', 'pj-51-business-centre', 'pj-51-business-park', 'section-51-petaling-jaya'],
        name: 'PJ 51 Business Centre',
        displayName: 'PJ 51 Business Park / Section 51 @ Petaling Jaya',
        altNames: ['PJ 51 Business Park', 'Seksyen 51 Petaling Jaya', 'Section 51 PJ'],
        city: 'Petaling Jaya',
        citySlug: 'petaling-jaya',
        section: 'Seksyen 51',
        state: 'Selangor',
        heroImage: '/assets/images/drone_pj.jpg',
        tagline: 'Urban-Core Corporate Factories, Showrooms & Last-Mile Warehouses in Section 51, Petaling Jaya',
        metaTitleTemplate: 'PJ 51 Business Park / Section 51 Petaling Jaya — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified corporate factories, showrooms & last-mile warehouses for sale & rent at PJ 51 Business Centre / Section 51 Petaling Jaya. Direct Federal Highway & LDP access. {PRICE_SNIPPET}',
        summary: 'PJ 51 (Section 51, Petaling Jaya) is Petaling Jaya’s premier inner-city industrial and commercial transformation zone. Positioned right along Federal Highway and LDP within 15 minutes of Kuala Lumpur city center, PJ 51 is prized for last-mile e-commerce hubs, corporate showrooms, and modern semi-D factories.',
        bmSummary: 'Kilang korporat, bilik pameran dan gudang di PJ 51 Business Park / Seksyen 51 Petaling Jaya berdekatan Lebuhraya Persekutuan dan LDP.',
        facts: {
            tenure: 'Leasehold (99-Year Industrial)',
            propertyType: 'Semi-Detached Factory, Detached Corporate Building & Warehouse',
            builtUp: '6,000 – 40,000+ sq ft',
            powerSupply: '150 – 600 Amp, 3-Phase'
        },
        highways: [
            'Federal Highway — 1 min',
            'LDP & NPE — 4 mins',
            'Kuala Lumpur City Center — 15 mins'
        ],
        suitableFor: [
            'Corporate Offices & Administration',
            'Showrooms & Trade Outlets',
            'E-Commerce & Last-Mile Fulfilment',
            'Automotive & Service Centres'
        ],
        highlights: [
            'Unmatched urban visibility along Federal Highway in Petaling Jaya.',
            'Immediate proximity to KL consumer density, LRT Asia Jaya / Taman Paramount, and skilled workforce.'
        ],
        faqs: [
            {
                q: 'Why is Section 51 / PJ 51 so high in demand?',
                a: 'PJ 51 offers scarce inner-Klang Valley industrial zoning with instant Federal Highway and LDP access, making it ideal for corporate showrooms, automotive flagships, and same-day KL distribution.'
            }
        ],
        matchKeywords: ['pj 51', 'pj51', 'seksyen 51', 'section 51']
    },
    {
        slug: 'tiong-nam-industrial-park-pj',
        aliases: ['tiong-nam-pj', 'tiong-nam-petaling-jaya'],
        name: 'Tiong Nam Industrial Park @ PJ',
        displayName: 'Tiong Nam Industrial Park @ Petaling Jaya (Section 51)',
        altNames: ['Tiong Nam PJ', 'Tiong Nam Business Park PJ'],
        city: 'Petaling Jaya',
        citySlug: 'petaling-jaya',
        section: 'Seksyen 51',
        state: 'Selangor',
        heroImage: '/assets/images/drone_pj.jpg',
        tagline: 'Modern Semi-Detached Corporate Factories with Cargo Lifts in Section 51, Petaling Jaya',
        metaTitleTemplate: 'Tiong Nam Industrial Park @ PJ — Factory For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Explore modern semi-detached corporate factories at Tiong Nam Industrial Park @ PJ (Section 51 Petaling Jaya). High ceilings, cargo lifts, Federal Highway & LDP links. {PRICE_SNIPPET}',
        summary: 'Tiong Nam Industrial Park @ PJ in Seksyen 51, Petaling Jaya delivers modern semi-detached corporate factories with high ceilings, heavy cargo lifts, and direct access to Federal Highway and LDP for urban corporate headquarters and distribution.',
        bmSummary: 'Kilang semi-D korporat moden dengan lif kargo di Tiong Nam Industrial Park @ PJ, Seksyen 51 Petaling Jaya.',
        facts: {
            developer: 'Tiong Nam Properties',
            tenure: 'Leasehold',
            propertyType: '3-Storey Semi-Detached Corporate Factory',
            powerSupply: '150 – 200 Amp, 3-Phase',
            lift: 'Heavy-Duty Cargo / Passenger Lift'
        },
        highways: [
            'Federal Highway — 2 mins',
            'LDP & NPE — 5 mins'
        ],
        suitableFor: [
            'Corporate Offices & Showrooms',
            'E-Commerce & Fulfilment',
            'Urban Distribution & Warehousing'
        ],
        highlights: [
            'Rare modern semi-D factory cluster right inside Petaling Jaya Section 51.',
            'Equipped with wide access ways and cargo lift facilities for multi-storey operations.'
        ],
        faqs: [
            {
                q: 'Where is Tiong Nam Industrial Park @ PJ located?',
                a: 'It is situated in Seksyen 51, Petaling Jaya with rapid access to Federal Highway, LDP, and Kuala Lumpur.'
            }
        ],
        matchKeywords: ['tiong nam industrial park @ pj', 'tiong nam pj', 'tiong nam @ pj']
    },
    {
        slug: 'bandar-bukit-raja-industrial-park-klang',
        aliases: ['bandar-bukit-raja', 'bandar-bukit-raja-industrial-park', 'bukit-raja-klang'],
        name: 'Bandar Bukit Raja Industrial Park',
        displayName: 'Bandar Bukit Raja Industrial Park @ Klang',
        altNames: ['Bandar Bukit Raja Industrial Gateway', 'BBR Industrial Park Klang'],
        city: 'Klang',
        citySlug: 'klang',
        section: 'Bukit Raja',
        state: 'Selangor',
        heroImage: '/assets/images/drone_klang.jpg',
        tagline: 'Sime Darby Property Master-Planned Freehold Logistics & Port Klang Industrial Gateway',
        metaTitleTemplate: 'Bandar Bukit Raja Industrial Park Klang — Factory & Warehouse For Sale & Rent ({MONTH_YEAR}) | MyFactorySpace',
        metaDescTemplate: 'Verified Freehold factories, Grade-A logistics warehouses & industrial land in Bandar Bukit Raja Industrial Park, Klang. Direct WCE, NKVE, Shapadu & Port Klang access. {PRICE_SNIPPET}',
        summary: 'Bandar Bukit Raja Industrial Park (BBR) in Klang is Sime Darby Property’s flagship master-planned Freehold industrial township. Directly connected to Northport and Westport via the West Coast Expressway (WCE), Shapadu Highway, and NKVE, BBR is Selangor’s fastest-growing logistics and manufacturing powerhouse.',
        bmSummary: 'Kilang, gudang logistik Gred-A dan tanah industri pegangan bebas (Freehold) di Bandar Bukit Raja Industrial Park, Klang berhampiran Pelabuhan Klang dan WCE.',
        facts: {
            developer: 'Sime Darby Property',
            tenure: 'Freehold (Pegangan Bebas)',
            propertyType: 'Semi-Detached Factory, Detached Warehouse & Industrial Land',
            powerSupply: '150 – 1,000+ Amp, 3-Phase',
            ceilingHeight: '30 – 45 ft Clear Height',
            floorLoading: '15 – 30 kN/m²'
        },
        highways: [
            'West Coast Expressway (WCE) — Direct Interchange',
            'NKVE & Shapadu Highway — 5 mins',
            'Port Klang (Northport) — 15 mins'
        ],
        suitableFor: [
            'Logistics & Supply Chain Operations',
            'Warehousing & Distribution',
            'Manufacturing & Assembly',
            'Import/Export & Cold Chain Hubs'
        ],
        highlights: [
            'Master-planned Freehold industrial gateway with modern flood-mitigated infrastructure.',
            'Direct WCE, NKVE, and Shapadu connectivity to Port Klang terminals and Setia Alam.'
        ],
        faqs: [
            {
                q: 'Why is Bandar Bukit Raja popular for Port Klang logistics operators?',
                a: 'Bandar Bukit Raja offers Freehold modern warehouses, high floor loading, wide roads, and fast toll-efficient container routes to Northport and Westport via WCE and Shapadu Highway.'
            }
        ],
        matchKeywords: ['bukit raja', 'bandar bukit raja']
    }
];

function findCuratedParkBySlug(slug) {
    const clean = slugify(slug);
    if (!clean) return null;
    return PARK_PROFILES.find(p =>
        p.slug === clean || (Array.isArray(p.aliases) && p.aliases.includes(clean))
    ) || null;
}

function findCuratedParkByName(name, city) {
    if (!name) return null;
    const key = normalizeParkMatchKey(name);
    const cityKey = normalizeParkMatchKey(city);

    // Special disambiguation: Tiong Nam PJ vs Tiong Nam Shah Alam
    if (key.includes('tiongnam')) {
        if (key.includes('pj') || key.includes('petaling') || cityKey.includes('petaling')) {
            return PARK_PROFILES.find(p => p.slug === 'tiong-nam-industrial-park-pj') || null;
        }
        return PARK_PROFILES.find(p => p.slug === 'tiong-nam-industrial-park-shah-alam') || null;
    }

    for (const profile of PARK_PROFILES) {
        if (parksMatchLoose(name, profile.name)) return profile;
        if (Array.isArray(profile.matchKeywords)) {
            for (const kw of profile.matchKeywords) {
                if (parksMatchLoose(name, kw)) return profile;
            }
        }
    }
    return null;
}

function getCanonicalParkSlug(parkName, city) {
    const curated = findCuratedParkByName(parkName, city);
    if (curated) return curated.slug;
    const base = slugify(parkName);
    const citySlug = slugify(city);
    if (!base) return '';
    if (citySlug && !base.includes(citySlug)) return `${base}-${citySlug}`;
    return base;
}

function propertyBelongsToPark(prop, parkName, profile) {
    if (!prop) return false;
    const pPark = String(prop.park || '').trim();
    const pTitle = String(prop.title || '').trim();
    const pLoc = String(prop.location || '').trim();
    const pRoad = String(prop.road || '').trim();
    const combined = `${pPark} ${pTitle} ${pRoad}`;

    // Special disambiguation for Tiong Nam Shah Alam vs PJ
    if (profile && profile.slug === 'tiong-nam-industrial-park-pj') {
        const isTiongNam = combined.toLowerCase().includes('tiong nam');
        const isPj = pLoc.toLowerCase().includes('petaling') || combined.toLowerCase().includes('pj');
        return isTiongNam && isPj;
    }
    if (profile && profile.slug === 'tiong-nam-industrial-park-shah-alam') {
        const isTiongNam = combined.toLowerCase().includes('tiong nam');
        const isPj = pLoc.toLowerCase().includes('petaling') || /\bpj\b/i.test(combined);
        return isTiongNam && !isPj;
    }

    if (pPark && parksMatchLoose(pPark, parkName)) return true;
    if (profile && Array.isArray(profile.matchKeywords)) {
        const lowerCombined = combined.toLowerCase();
        for (const kw of profile.matchKeywords) {
            if (lowerCombined.includes(kw.toLowerCase())) return true;
        }
    }
    if (pTitle && parksMatchLoose(pTitle, parkName)) return true;
    return false;
}

function getHeroImageForCity(city) {
    const c = String(city || '').toLowerCase();
    if (c.includes('subang')) return '/assets/images/drone_subang.jpg';
    if (c.includes('petaling') || c === 'pj') return '/assets/images/drone_pj.jpg';
    if (c.includes('klang') || c.includes('port')) return '/assets/images/drone_klang.jpg';
    return '/assets/images/drone_shahalam.jpg';
}

function buildDynamicDisplayName(name, city) {
    const n = String(name || '').trim();
    const c = String(city || '').trim();
    if (!n) return c || 'Selangor Industrial Park';
    if (!c || n.toLowerCase().includes(c.toLowerCase())) return n;
    return `${n} @ ${c}`;
}

/**
 * Unified Live Park Directory Discovery:
 * Strictly driven by live Supabase `parks` (non-hidden) + Active `properties.park`.
 * Curated `PARK_PROFILES` serve purely as an SEO enrichment layer (specs, FAQs, BM copy,
 * canonical slugs) — deleted/removed parks NEVER ghost-appear in footer, nearby docks,
 * /parks/:slug, or /sitemap.xml.
 *
 * If Supabase is temporarily unreachable (`strictLive === false`), falls back to `PARK_PROFILES`
 * so crawlers never hit empty 500s during transient network outages.
 */
function discoverAllParkDirectoryEntries(parks, activeProperties, opts = {}) {
    const safeParks = Array.isArray(parks) ? parks : [];
    const safeProps = Array.isArray(activeProperties) ? activeProperties : [];
    const strictLive = opts.strictLive !== false;

    // Transient outage fallback ONLY when Supabase failed to respond at all
    if (!strictLive && safeParks.length === 0 && safeProps.length === 0) {
        return PARK_PROFILES.map(profile => ({
            slug: profile.slug,
            rawSlug: slugify(profile.name),
            aliases: profile.aliases || [],
            name: profile.name,
            displayName: profile.displayName,
            shortLabel: profile.displayName,
            city: profile.city,
            citySlug: profile.citySlug,
            section: profile.section,
            curated: true,
            profile,
            dbPark: null,
            activeListings: [],
            activeCount: 0,
            hasRichData: true
        }));
    }

    const hiddenParks = safeParks.filter(pk => pk && pk.hidden && pk.name);
    const isExplicitlyHidden = (name) => hiddenParks.some(h => parksMatchLoose(h.name, name));

    const entriesBySlug = new Map();

    function upsertLiveEntry(rawName, rawCity, dbParkObj, propSection) {
        const cleanName = String(rawName || '').trim();
        if (!cleanName || cleanName.length < 2) return;
        if (isExplicitlyHidden(cleanName)) return;

        const cleanCity = String(rawCity || (dbParkObj && dbParkObj.city) || 'Selangor').trim();
        const profile = findCuratedParkByName(cleanName, cleanCity);
        const slug = profile ? profile.slug : getCanonicalParkSlug(cleanName, cleanCity);
        if (!slug) return;

        if (entriesBySlug.has(slug)) {
            const existing = entriesBySlug.get(slug);
            if (dbParkObj && !existing.dbPark) existing.dbPark = dbParkObj;
            return;
        }

        const effectiveName = profile ? profile.name : cleanName;
        const matchedListings = safeProps.filter(p => propertyBelongsToPark(p, effectiveName, profile));
        const hasRichRemarks = Boolean(dbParkObj && dbParkObj.remarks && dbParkObj.remarks.length >= 60);
        const displayName = profile ? profile.displayName : buildDynamicDisplayName(cleanName, cleanCity);
        const effectiveCity = profile ? profile.city : cleanCity;
        const effectiveCitySlug = profile ? profile.citySlug : (slugify(effectiveCity) || 'shah-alam');
        const effectiveSection = (profile && profile.section) || (dbParkObj && dbParkObj.section) || propSection || effectiveCity;

        entriesBySlug.set(slug, {
            slug,
            rawSlug: slugify(effectiveName),
            aliases: (profile && Array.isArray(profile.aliases)) ? profile.aliases : [],
            name: effectiveName,
            displayName,
            shortLabel: cleanName.length <= 28 ? cleanName : displayName,
            city: effectiveCity,
            citySlug: effectiveCitySlug,
            section: effectiveSection,
            curated: Boolean(profile),
            profile: profile || null,
            dbPark: dbParkObj || null,
            activeListings: matchedListings,
            activeCount: matchedListings.length,
            hasRichData: Boolean(profile || matchedListings.length > 0 || hasRichRemarks)
        });
    }

    // 1. Live Active properties' parks first (highest priority, guarantees active inventory always appears)
    for (const prop of safeProps) {
        if (!prop || !prop.park) continue;
        upsertLiveEntry(prop.park, prop.location, null, prop.section || '');
    }

    // 2. Non-hidden parks registered in Dashboard > Manage Parks
    for (const pk of safeParks) {
        if (!pk || pk.hidden || !pk.name) continue;
        upsertLiveEntry(pk.name, pk.city, pk, pk.section || '');
    }

    return Array.from(entriesBySlug.values()).sort((a, b) => {
        // Prioritize i-Parc 2 first if present, then parks with active units, then alphabetical
        if (a.slug === 'i-parc-2-shah-alam') return -1;
        if (b.slug === 'i-parc-2-shah-alam') return 1;
        if ((b.activeCount > 0) !== (a.activeCount > 0)) return b.activeCount - a.activeCount;
        return a.displayName.localeCompare(b.displayName);
    });
}

/**
 * Returns footer featured parks list strictly from live Supabase parks & active properties.
 */
function getFooterFeaturedParks(parks, activeProperties, opts = {}) {
    const safeParks = Array.isArray(parks) ? parks : [];
    const entries = discoverAllParkDirectoryEntries(safeParks, activeProperties, opts)
        .slice()
        .sort((a, b) => {
            const secA = String(a.section || a.city || '').toLowerCase();
            const secB = String(b.section || b.city || '').toLowerCase();
            if (secA !== secB) return secA.localeCompare(secB);
            return String(a.name || '').toLowerCase().localeCompare(String(b.name || '').toLowerCase());
        });
    const out = [];
    const seenLabels = new Set();

    const pushPill = (label, href, citySlug, meta) => {
        const clean = String(label || '').trim();
        const key = clean.toLowerCase();
        if (!clean || seenLabels.has(key)) return;
        seenLabels.add(key);
        out.push(Object.assign({ label: clean, href, citySlug }, meta || {}));
    };

    for (const entry of entries) {
        const primaryLabel = entry.slug === 'i-parc-2-shah-alam'
            ? 'i-Parc 2 @ Shah Alam'
            : (entry.name.toLowerCase().includes(entry.city.toLowerCase()) || entry.name.length > 22
                ? entry.name
                : entry.displayName);
        const href = `/parks/${entry.slug}`;
        const sectionLabel = String(entry.section || entry.city || '').trim();
        pushPill(primaryLabel, href, entry.citySlug, { section: sectionLabel, isAlt: false });

        // Collect, deduplicate, and alphabetically sort Alternative Parks right after their parent park
        const entryNameNorm = String(entry.name || '').trim().toLowerCase();
        const altNames = [];
        const altSeen = new Set();
        const addAltRaw = (raw) => {
            if (!raw) return;
            String(raw).split(/[,;\n]+/).forEach(part => {
                const clean = part.trim();
                const key = clean.toLowerCase();
                if (!clean || key === entryNameNorm || altSeen.has(key)) return;
                altSeen.add(key);
                altNames.push(clean);
            });
        };

        for (const pk of safeParks) {
            if (!pk || pk.hidden || !pk.name) continue;
            if (!parksMatchLoose(pk.name, entry.name)) continue;
            addAltRaw(pk.alternative_park || (pk.specs && pk.specs.alternativePark));
        }
        for (const prop of (Array.isArray(entry.activeListings) ? entry.activeListings : [])) {
            if (!prop) continue;
            addAltRaw(prop.alternativePark || (prop.specs && prop.specs.alternativePark));
        }

        altNames.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
        for (const clean of altNames) {
            const altSlug = slugify(clean);
            const altHref = altSlug ? `${href}?alt=${encodeURIComponent(altSlug)}` : href;
            pushPill(clean, altHref, entry.citySlug, { section: sectionLabel, isAlt: true });
        }
    }

    return out;
}

module.exports = {
    PARK_PROFILES,
    findCuratedParkBySlug,
    findCuratedParkByName,
    getCanonicalParkSlug,
    propertyBelongsToPark,
    getHeroImageForCity,
    discoverAllParkDirectoryEntries,
    getFooterFeaturedParks
};
