/**
 * =========================================================================================
 * HIFY NEXUS MASTER PORTAL CONFIGURATION (SINGLE SOURCE OF TRUTH)
 * =========================================================================================
 * ALL extension development in this repository connects EXCLUSIVELY to PRODUCTION:
 * 'https://www.happy-investing.in'
 * =========================================================================================
 */
const HIFY_PORTAL_URL = 'https://www.happy-investing.in';
const HIFY_BACKEND_API_URL = 'https://hify-backend-198420183028.us-central1.run.app/api';
const HIFY_EXTENSION_VERSION = '1.9.0';
const HIFY_BUILD_DATE = 'Nov 26, 2026 22:36';

/**
 * Dual-Authority Authentication & Cloud Sync Configuration
 */
const FIREBASE_API_KEYS = {
    dev: 'AIzaSyBd81igKeMofxdDHIoyBr8ApGxx88FKpO8',
    prod: 'AIzaSyCnIuxBrSfnstBcAacJc2lb-SrFDNKzl98'
};

function getFirebaseApiKey() {
    const isProd = HIFY_PORTAL_URL.includes('www.happy-investing.in') || 
        (HIFY_PORTAL_URL.includes('happy-investing.in') && !HIFY_PORTAL_URL.includes('dev.') && !HIFY_PORTAL_URL.includes('qa.'));
    return isProd ? FIREBASE_API_KEYS.prod : FIREBASE_API_KEYS.dev;
}

const GOOGLE_STS_TOKEN_ENDPOINT = 'https://securetoken.googleapis.com/v1/token';

/**
 * Cloud Sync Tombstone Merging Engine (LWW)
 */
function mergeWatchlistEnvelopes(localEnv, remoteEnv) {
    const mergedWatchlists = {};
    const allNames = new Set([
        ...Object.keys(localEnv?.watchlists || {}),
        ...Object.keys(remoteEnv?.watchlists || {})
    ]);

    for (const name of allNames) {
        const lList = localEnv?.watchlists?.[name];
        const rList = remoteEnv?.watchlists?.[name];

        if (lList && !rList) {
            mergedWatchlists[name] = lList;
            continue;
        }
        if (!lList && rList) {
            mergedWatchlists[name] = rList;
            continue;
        }

        const lDeleted = lList?.deleted_at || 0;
        const rDeleted = rList?.deleted_at || 0;
        const maxDeletedAt = Math.max(lDeleted, rDeleted);

        const mergedList = {
            id: lList?.id || rList?.id || ('wl_' + Math.random().toString(36).substring(2, 10)),
            name: name,
            created_at: Math.min(lList?.created_at || Date.now(), rList?.created_at || Date.now()),
            updated_at: Math.max(lList?.updated_at || 0, rList?.updated_at || 0),
            deleted_at: maxDeletedAt > 0 ? maxDeletedAt : undefined,
            items: {}
        };

        const allSymbols = new Set([
            ...Object.keys(lList?.items || {}),
            ...Object.keys(rList?.items || {})
        ]);

        for (const sym of allSymbols) {
            const lItem = lList?.items?.[sym];
            const rItem = rList?.items?.[sym];

            if (lItem && !rItem) {
                mergedList.items[sym] = lItem;
            } else if (!lItem && rItem) {
                mergedList.items[sym] = rItem;
            } else {
                const addedAt = Math.max(lItem?.added_at || 0, rItem?.added_at || 0);
                const removedAt = Math.max(lItem?.removed_at || 0, rItem?.removed_at || 0);
                const latestNotes = (lItem?.added_at || 0) >= (rItem?.added_at || 0) ? lItem?.notes : rItem?.notes;

                mergedList.items[sym] = {
                    symbol: sym,
                    added_at: addedAt,
                    removed_at: removedAt > 0 ? removedAt : undefined,
                    notes: latestNotes
                };
            }
        }

        mergedWatchlists[name] = mergedList;
    }

    // Merge Ticker-Specific Date-Wise Stock Notes (LWW CRDT)
    const mergedStockNotes = {};
    const allNoteSymbols = new Set([
        ...Object.keys(localEnv?.stock_notes || {}),
        ...Object.keys(remoteEnv?.stock_notes || {})
    ]);

    for (const sym of allNoteSymbols) {
        const lNotes = Array.isArray(localEnv?.stock_notes?.[sym]) ? localEnv.stock_notes[sym] : [];
        const rNotes = Array.isArray(remoteEnv?.stock_notes?.[sym]) ? remoteEnv.stock_notes[sym] : [];

        const noteMap = new Map();
        const getTs = (n) => Math.max(n?.updated_at || 0, n?.deleted_at || 0, n?.created_at || 0);

        for (const n of lNotes) {
            if (n && n.id) {
                noteMap.set(n.id, n);
            }
        }

        for (const r of rNotes) {
            if (!r || !r.id) continue;
            if (!noteMap.has(r.id)) {
                noteMap.set(r.id, r);
            } else {
                const existing = noteMap.get(r.id);
                if (getTs(r) >= getTs(existing)) {
                    noteMap.set(r.id, r);
                }
            }
        }

        // Sort chronological descending (newest on top)
        mergedStockNotes[sym] = Array.from(noteMap.values()).sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    }

    return {
        version: 2,
        schema: 'hify_user_cloud_sync_v2',
        last_modified: Math.max(localEnv?.last_modified || 0, remoteEnv?.last_modified || 0, Date.now()),
        device_id: localEnv?.device_id || remoteEnv?.device_id || 'unknown_device',
        watchlists: mergedWatchlists,
        stock_notes: mergedStockNotes
    };
}

/**
 * Extracts active ticker symbols from a structured WatchlistRecord
 */
function getActiveTickersFromRecord(record) {
    if (!record || record.deleted_at) return [];
    return Object.values(record.items || {})
        .filter(item => (item.added_at || 0) > (item.removed_at || 0))
        .map(item => item.symbol);
}

/**
 * Converts legacy primitive array custom watchlists into structured WatchlistRecords
 */
function convertLegacyWatchlistsToRecords(legacyCustom) {
    if (!legacyCustom || typeof legacyCustom !== 'object') return {};
    const now = Date.now();
    const records = {};

    for (const [name, value] of Object.entries(legacyCustom)) {
        if (value && typeof value === 'object' && value.items && typeof value.items === 'object') {
            // Already in structured format
            records[name] = value;
        } else if (Array.isArray(value)) {
            // Convert primitive string array
            const items = {};
            for (const sym of value) {
                if (typeof sym === 'string' && sym.trim()) {
                    items[sym.trim()] = {
                        symbol: sym.trim(),
                        added_at: now
                    };
                }
            }
            records[name] = {
                id: 'wl_' + name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Math.random().toString(36).substring(2, 6),
                name: name,
                created_at: now,
                updated_at: now,
                items: items
            };
        }
    }
    return records;
}

// Expose globally to all scripts (Content Scripts, Popup, Service Worker)
function parseJwtPayload(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    try {
        const base64Url = parts[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

/**
 * =========================================================================================
 * US STOCKS & GLOBAL EQUITIES DIRECTORY
 * Maps common US tickers to their primary exchanges (NYSE, NASDAQ, AMEX)
 * enables instant, zero-latency resolution when adding US stocks without typing exchange prefix.
 * =========================================================================
 */
const US_STOCKS_MAP = {
    'A': 'NYSE',
    'AAL': 'NASDAQ',
    'AAP': 'NYSE',
    'AAPL': 'NASDAQ',
    'ABBV': 'NYSE',
    'ABNB': 'NASDAQ',
    'ABT': 'NYSE',
    'ACGL': 'NASDAQ',
    'ACI': 'NYSE',
    'ACN': 'NYSE',
    'ADBE': 'NASDAQ',
    'ADC': 'NYSE',
    'ADI': 'NASDAQ',
    'ADSK': 'NASDAQ',
    'AEE': 'NYSE',
    'AEP': 'NASDAQ',
    'AHG': 'NASDAQ',
    'AHR': 'NYSE',
    'AIG': 'NYSE',
    'ALB': 'NYSE',
    'ALC': 'NYSE',
    'ALGM': 'NASDAQ',
    'ALHC': 'NASDAQ',
    'ALK': 'NYSE',
    'ALL': 'NYSE',
    'ALNY': 'NASDAQ',
    'AMAT': 'NASDAQ',
    'AMCR': 'NYSE',
    'AMD': 'NASDAQ',
    'AME': 'NYSE',
    'AMGN': 'NASDAQ',
    'AMH': 'NYSE',
    'AMT': 'NYSE',
    'AMZN': 'NASDAQ',
    'ANET': 'NYSE',
    'ANF': 'NYSE',
    'AON': 'NYSE',
    'APD': 'NYSE',
    'APP': 'NASDAQ',
    'ARIS': 'NYSE',
    'ARKK': 'CBOE',
    'ARM': 'NASDAQ',
    'ARWR': 'NASDAQ',
    'ASML': 'NASDAQ',
    'ASTS': 'NASDAQ',
    'ATO': 'NYSE',
    'ATR': 'NYSE',
    'AUB': 'NYSE',
    'AVGO': 'NASDAQ',
    'AVY': 'NYSE',
    'AWK': 'NYSE',
    'AWR': 'NYSE',
    'AX': 'NYSE',
    'AXON': 'NASDAQ',
    'AXP': 'NYSE',
    'AZO': 'NYSE',
    'BA': 'NYSE',
    'BABA': 'NYSE',
    'BAC': 'NYSE',
    'BAH': 'NYSE',
    'BALL': 'NYSE',
    'BAX': 'NYSE',
    'BBY': 'NYSE',
    'BDX': 'NYSE',
    'BEAM': 'NASDAQ',
    'BF.B': 'NYSE',
    'BIDU': 'NASDAQ',
    'BIIB': 'NASDAQ',
    'BJ': 'NYSE',
    'BK': 'NYSE',
    'BKNG': 'NASDAQ',
    'BKR': 'NASDAQ',
    'BLDR': 'NYSE',
    'BLK': 'NYSE',
    'BMRN': 'NASDAQ',
    'BMY': 'NYSE',
    'BNTX': 'NASDAQ',
    'BNY': 'NYSE',
    'BR': 'NYSE',
    'BRBR': 'NYSE',
    'BRK.A': 'NYSE',
    'BRK.B': 'NYSE',
    'BROS': 'NYSE',
    'BRX': 'NYSE',
    'BSX': 'NYSE',
    'BTSG': 'NASDAQ',
    'BUD': 'NYSE',
    'BURL': 'NYSE',
    'BX': 'NYSE',
    'C': 'NYSE',
    'CAG': 'NYSE',
    'CAH': 'NYSE',
    'CARR': 'NYSE',
    'CAT': 'NYSE',
    'CATY': 'NASDAQ',
    'CAVA': 'NYSE',
    'CB': 'NYSE',
    'CBRE': 'NYSE',
    'CCI': 'NYSE',
    'CCK': 'NYSE',
    'CDNS': 'NASDAQ',
    'CDW': 'NASDAQ',
    'CE': 'NYSE',
    'CEG': 'NASDAQ',
    'CELH': 'NASDAQ',
    'CEVA': 'NASDAQ',
    'CFG': 'NYSE',
    'CHD': 'NYSE',
    'CHRD': 'NASDAQ',
    'CHRW': 'NASDAQ',
    'CHTR': 'NASDAQ',
    'CHWY': 'NYSE',
    'CI': 'NYSE',
    'CL': 'NYSE',
    'CLF': 'NYSE',
    'CLOV': 'NASDAQ',
    'CLX': 'NYSE',
    'CMCSA': 'NASDAQ',
    'CME': 'NASDAQ',
    'CMG': 'NYSE',
    'CMI': 'NYSE',
    'CMS': 'NYSE',
    'CNC': 'NYSE',
    'CNI': 'NYSE',
    'CNP': 'NYSE',
    'COF': 'NYSE',
    'COIN': 'NASDAQ',
    'COKE': 'NASDAQ',
    'COP': 'NYSE',
    'COR': 'NYSE',
    'COST': 'NASDAQ',
    'CP': 'NYSE',
    'CPB': 'NASDAQ',
    'CPRT': 'NASDAQ',
    'CPT': 'NYSE',
    'CRH': 'NYSE',
    'CRL': 'NYSE',
    'CRM': 'NYSE',
    'CROX': 'NASDAQ',
    'CRUS': 'NASDAQ',
    'CRWD': 'NASDAQ',
    'CSCO': 'NASDAQ',
    'CSGP': 'NASDAQ',
    'CSX': 'NASDAQ',
    'CTAS': 'NASDAQ',
    'CTSH': 'NASDAQ',
    'CTVA': 'NYSE',
    'CUBE': 'NYSE',
    'CVNA': 'NYSE',
    'CVS': 'NYSE',
    'CVX': 'NYSE',
    'CWK': 'NYSE',
    'CWT': 'NYSE',
    'D': 'NYSE',
    'DAL': 'NYSE',
    'DAR': 'NYSE',
    'DASH': 'NASDAQ',
    'DD': 'NYSE',
    'DDOG': 'NASDAQ',
    'DE': 'NYSE',
    'DECK': 'NYSE',
    'DELL': 'NYSE',
    'DG': 'NYSE',
    'DGII': 'NASDAQ',
    'DGX': 'NYSE',
    'DHI': 'NYSE',
    'DHR': 'NYSE',
    'DIA': 'AMEX',
    'DINO': 'NYSE',
    'DIS': 'NYSE',
    'DJI': 'DJ',
    'DK': 'NYSE',
    'DKS': 'NYSE',
    'DLR': 'NYSE',
    'DLTR': 'NASDAQ',
    'DOC': 'NYSE',
    'DOCU': 'NASDAQ',
    'DOV': 'NYSE',
    'DOW': 'NYSE',
    'DPZ': 'NASDAQ',
    'DRI': 'NYSE',
    'DTE': 'NYSE',
    'DUK': 'NYSE',
    'DVA': 'NYSE',
    'DVN': 'NYSE',
    'DXCM': 'NASDAQ',
    'EAT': 'NYSE',
    'EBAY': 'NASDAQ',
    'ECHO': 'NASDAQ',
    'ECL': 'NYSE',
    'ED': 'NYSE',
    'EGBN': 'NASDAQ',
    'EGP': 'NYSE',
    'EHC': 'NYSE',
    'EIX': 'NYSE',
    'EL': 'NYSE',
    'ELS': 'NYSE',
    'ELV': 'NYSE',
    'EMR': 'NYSE',
    'ENTG': 'NASDAQ',
    'EOG': 'NYSE',
    'EPAM': 'NYSE',
    'EPD': 'NYSE',
    'EQIX': 'NASDAQ',
    'EQR': 'NYSE',
    'EQT': 'NYSE',
    'ES': 'NYSE',
    'ESS': 'NYSE',
    'ET': 'AMEX',
    'ETN': 'NYSE',
    'ETR': 'NYSE',
    'ETSY': 'NYSE',
    'EVRG': 'NASDAQ',
    'EW': 'NYSE',
    'EXC': 'NASDAQ',
    'EXE': 'NASDAQ',
    'EXEL': 'NASDAQ',
    'EXP': 'NYSE',
    'EXPD': 'NYSE',
    'EXPE': 'NASDAQ',
    'EXR': 'NYSE',
    'F': 'NYSE',
    'FANG': 'NASDAQ',
    'FAST': 'NASDAQ',
    'FCNCA': 'NASDAQ',
    'FCX': 'NYSE',
    'FDX': 'NYSE',
    'FE': 'NYSE',
    'FIS': 'NYSE',
    'FITB': 'NYSE',
    'FIVE': 'NASDAQ',
    'FIZZ': 'NASDAQ',
    'FMS': 'NYSE',
    'FND': 'NYSE',
    'FOX': 'NASDAQ',
    'FOXA': 'NASDAQ',
    'FR': 'NYSE',
    'FRT': 'NYSE',
    'FTI': 'NYSE',
    'FTNT': 'NASDAQ',
    'FUBO': 'NYSE',
    'G': 'NYSE',
    'GAP': 'NYSE',
    'GBCI': 'NYSE',
    'GD': 'NYSE',
    'GE': 'NYSE',
    'GEHC': 'NASDAQ',
    'GEV': 'NYSE',
    'GILD': 'NASDAQ',
    'GIS': 'NYSE',
    'GLPI': 'NASDAQ',
    'GM': 'NYSE',
    'GME': 'NYSE',
    'GOOG': 'NASDAQ',
    'GOOGL': 'NASDAQ',
    'GPC': 'NYSE',
    'GPK': 'NYSE',
    'GRMN': 'NYSE',
    'GS': 'NYSE',
    'GXO': 'NYSE',
    'H': 'NYSE',
    'HAL': 'NYSE',
    'HBAN': 'NASDAQ',
    'HCA': 'NYSE',
    'HCI': 'NYSE',
    'HD': 'NYSE',
    'HE': 'NYSE',
    'HEI': 'NYSE',
    'HES': 'NYSE',
    'HLN': 'NYSE',
    'HLT': 'NASDAQ',
    'HNGE': 'NYSE',
    'HON': 'NASDAQ',
    'HONA': 'NASDAQ',
    'HOOD': 'NASDAQ',
    'HP': 'NYSE',
    'HPE': 'NYSE',
    'HPQ': 'NYSE',
    'HQY': 'NASDAQ',
    'HRL': 'NYSE',
    'HSIC': 'NASDAQ',
    'HSY': 'NYSE',
    'HTO': 'NASDAQ',
    'HUBS': 'NYSE',
    'HUM': 'NYSE',
    'HUN': 'NYSE',
    'HWM': 'NYSE',
    'IBKR': 'NASDAQ',
    'IBM': 'NYSE',
    'ICE': 'NYSE',
    'IDA': 'NYSE',
    'IDXX': 'NASDAQ',
    'IEX': 'NYSE',
    'IFF': 'NYSE',
    'ILMN': 'NASDAQ',
    'IMKTA': 'NASDAQ',
    'INCY': 'NASDAQ',
    'INTC': 'NASDAQ',
    'INTU': 'NASDAQ',
    'INVH': 'NYSE',
    'IONS': 'NASDAQ',
    'IP': 'NYSE',
    'IQV': 'NYSE',
    'IR': 'NYSE',
    'IRM': 'NYSE',
    'IRTC': 'NASDAQ',
    'ISRG': 'NASDAQ',
    'IT': 'NYSE',
    'ITW': 'NYSE',
    'IWM': 'AMEX',
    'JBHT': 'NASDAQ',
    'JBLU': 'NASDAQ',
    'JCI': 'NYSE',
    'JD': 'NASDAQ',
    'JHX': 'NYSE',
    'JLL': 'NYSE',
    'JNJ': 'NYSE',
    'JPM': 'NYSE',
    'KBH': 'NYSE',
    'KDP': 'NASDAQ',
    'KEY': 'NYSE',
    'KHC': 'NYSE',
    'KIM': 'NYSE',
    'KLAC': 'NASDAQ',
    'KLIC': 'NASDAQ',
    'KMB': 'NASDAQ',
    'KMI': 'NYSE',
    'KNSL': 'NYSE',
    'KO': 'NYSE',
    'KR': 'NYSE',
    'KVUE': 'NYSE',
    'LAMR': 'NASDAQ',
    'LCID': 'NASDAQ',
    'LDOS': 'NYSE',
    'LEN': 'NYSE',
    'LH': 'NYSE',
    'LHX': 'NYSE',
    'LIN': 'NASDAQ',
    'LINE': 'NASDAQ',
    'LLY': 'NYSE',
    'LMT': 'NYSE',
    'LNG': 'NYSE',
    'LNT': 'NASDAQ',
    'LOW': 'NYSE',
    'LRCX': 'NASDAQ',
    'LSCC': 'NASDAQ',
    'LULU': 'NASDAQ',
    'LUMN': 'NASDAQ',
    'LUV': 'NYSE',
    'LW': 'NYSE',
    'LYB': 'NYSE',
    'LYFT': 'NASDAQ',
    'LYV': 'NYSE',
    'MA': 'NYSE',
    'MAA': 'NYSE',
    'MANH': 'NASDAQ',
    'MAR': 'NASDAQ',
    'MAS': 'NYSE',
    'MCD': 'NYSE',
    'MCHP': 'NASDAQ',
    'MCK': 'NYSE',
    'MCO': 'NYSE',
    'MDB': 'NASDAQ',
    'MDLN': 'NASDAQ',
    'MDLZ': 'NASDAQ',
    'MDT': 'NYSE',
    'MET': 'NYSE',
    'META': 'NASDAQ',
    'MGEE': 'NASDAQ',
    'MHO': 'NYSE',
    'MKC': 'NYSE',
    'MLM': 'NYSE',
    'MMC': 'NYSE',
    'MMM': 'NYSE',
    'MNST': 'NASDAQ',
    'MO': 'NYSE',
    'MOH': 'NYSE',
    'MPC': 'NYSE',
    'MPLX': 'NYSE',
    'MPWR': 'NASDAQ',
    'MRK': 'NYSE',
    'MRNA': 'NASDAQ',
    'MRSH': 'NYSE',
    'MRVL': 'NASDAQ',
    'MS': 'NYSE',
    'MSFT': 'NASDAQ',
    'MSTR': 'NASDAQ',
    'MTB': 'NYSE',
    'MTCH': 'NASDAQ',
    'MTH': 'NYSE',
    'MU': 'NASDAQ',
    'NBIX': 'NASDAQ',
    'NDAQ': 'NASDAQ',
    'NEE': 'NYSE',
    'NEM': 'NYSE',
    'NET': 'NYSE',
    'NFG': 'NYSE',
    'NFLX': 'NASDAQ',
    'NGG': 'NYSE',
    'NI': 'NYSE',
    'NIC': 'NYSE',
    'NKE': 'NYSE',
    'NMRK': 'NASDAQ',
    'NNN': 'NYSE',
    'NOC': 'NYSE',
    'NOV': 'NYSE',
    'NOW': 'NYSE',
    'NRG': 'NYSE',
    'NSC': 'NYSE',
    'NTAP': 'NASDAQ',
    'NTLA': 'NASDAQ',
    'NTRA': 'NASDAQ',
    'NDX': 'NASDAQ',
    'NUE': 'NYSE',
    'NVDA': 'NASDAQ',
    'NVR': 'NYSE',
    'NVS': 'NYSE',
    'NWE': 'NASDAQ',
    'NWSA': 'NASDAQ',
    'NXST': 'NASDAQ',
    'O': 'NYSE',
    'ODFL': 'NASDAQ',
    'OGE': 'NYSE',
    'OGS': 'NYSE',
    'OHI': 'NYSE',
    'OKE': 'NYSE',
    'OKLO': 'NYSE',
    'OKTA': 'NASDAQ',
    'OLN': 'NYSE',
    'OMC': 'NYSE',
    'ON': 'NASDAQ',
    'ONTO': 'NYSE',
    'ORCL': 'NYSE',
    'ORLY': 'NASDAQ',
    'OSCR': 'NYSE',
    'OTIS': 'NYSE',
    'OXY': 'NYSE',
    'PANW': 'NASDAQ',
    'PAR': 'NYSE',
    'PARA': 'NASDAQ',
    'PATH': 'NYSE',
    'PAYC': 'NYSE',
    'PBF': 'NYSE',
    'PCAR': 'NASDAQ',
    'PCG': 'NYSE',
    'PDD': 'NASDAQ',
    'PECO': 'NASDAQ',
    'PEG': 'NYSE',
    'PEN': 'NYSE',
    'PEP': 'NASDAQ',
    'PFBC': 'NASDAQ',
    'PFE': 'NYSE',
    'PG': 'NYSE',
    'PGNY': 'NASDAQ',
    'PGR': 'NYSE',
    'PH': 'NYSE',
    'PHM': 'NYSE',
    'PINS': 'NYSE',
    'PKG': 'NYSE',
    'PLD': 'NYSE',
    'PLMR': 'NASDAQ',
    'PLTK': 'NASDAQ',
    'PLTR': 'NASDAQ',
    'PM': 'NYSE',
    'PNC': 'NYSE',
    'PNFP': 'NYSE',
    'PNW': 'NYSE',
    'PODD': 'NASDAQ',
    'POR': 'NYSE',
    'POST': 'NYSE',
    'PPC': 'NASDAQ',
    'PPG': 'NYSE',
    'PPL': 'NYSE',
    'PRU': 'NYSE',
    'PSA': 'NYSE',
    'PSMT': 'NASDAQ',
    'PSX': 'NYSE',
    'PTLO': 'NASDAQ',
    'PWR': 'NYSE',
    'PYPL': 'NASDAQ',
    'QCOM': 'NASDAQ',
    'QQQ': 'NASDAQ',
    'QRVO': 'NYSE',
    'RACE': 'NYSE',
    'RARE': 'NASDAQ',
    'RBLX': 'NYSE',
    'RCL': 'NYSE',
    'RDDT': 'NYSE',
    'REG': 'NASDAQ',
    'REGN': 'NASDAQ',
    'REXR': 'NYSE',
    'RF': 'NYSE',
    'RIVN': 'NASDAQ',
    'RJF': 'NYSE',
    'RMD': 'NYSE',
    'ROK': 'NYSE',
    'ROKU': 'NASDAQ',
    'ROST': 'NASDAQ',
    'RS': 'NYSE',
    'RSG': 'NYSE',
    'RTX': 'NYSE',
    'S': 'NYSE',
    'SAM': 'NYSE',
    'SBAC': 'NASDAQ',
    'SBGI': 'NASDAQ',
    'SBUX': 'NASDAQ',
    'SCCO': 'NYSE',
    'SCHW': 'NYSE',
    'SE': 'NYSE',
    'SFM': 'NASDAQ',
    'SHAK': 'NYSE',
    'SHOP': 'NASDAQ',
    'SHW': 'NYSE',
    'SITM': 'NASDAQ',
    'SJM': 'NYSE',
    'SJW': 'NASDAQ',
    'SLB': 'NYSE',
    'SLGN': 'NYSE',
    'SMCI': 'NASDAQ',
    'SMH': 'NASDAQ',
    'SNAP': 'NYSE',
    'SNDK': 'NASDAQ',
    'SNOW': 'NYSE',
    'SNPS': 'NASDAQ',
    'SO': 'NYSE',
    'SOFI': 'NASDAQ',
    'SON': 'NYSE',
    'SOXX': 'NASDAQ',
    'SPCX': 'NASDAQ',
    'SPG': 'NYSE',
    'SPGI': 'NYSE',
    'SPSC': 'NASDAQ',
    'SPOT': 'NYSE',
    'SPX': 'SP',
    'SPY': 'AMEX',
    'SQ': 'NYSE',
    'SQQQ': 'NASDAQ',
    'SR': 'NYSE',
    'SRE': 'NYSE',
    'SRPT': 'NASDAQ',
    'SSB': 'NYSE',
    'STLD': 'NASDAQ',
    'STX': 'NASDAQ',
    'STZ': 'NYSE',
    'SUI': 'NYSE',
    'SUN': 'AMEX',
    'SWKS': 'NASDAQ',
    'SWX': 'NYSE',
    'SYF': 'NYSE',
    'SYK': 'NYSE',
    'T': 'NYSE',
    'TAK': 'NYSE',
    'TAP': 'NYSE',
    'TDG': 'NYSE',
    'TDS': 'NYSE',
    'TEAM': 'NASDAQ',
    'TEM': 'NASDAQ',
    'TER': 'NASDAQ',
    'TEVA': 'NYSE',
    'TFC': 'NYSE',
    'TGT': 'NYSE',
    'THC': 'NYSE',
    'TJX': 'NYSE',
    'TKO': 'NYSE',
    'TLN': 'NASDAQ',
    'TM': 'NYSE',
    'TMO': 'NYSE',
    'TMUS': 'NASDAQ',
    'TOL': 'NYSE',
    'TPL': 'NYSE',
    'TQQQ': 'NASDAQ',
    'TRGP': 'NYSE',
    'TRV': 'NYSE',
    'TSCO': 'NASDAQ',
    'TSLA': 'NASDAQ',
    'TSM': 'NYSE',
    'TSN': 'NYSE',
    'TT': 'NYSE',
    'TTWO': 'NASDAQ',
    'TWLO': 'NYSE',
    'TXN': 'NASDAQ',
    'TXRH': 'NASDAQ',
    'TXT': 'NYSE',
    'TYL': 'NYSE',
    'UAL': 'NASDAQ',
    'UBER': 'NYSE',
    'UDR': 'NYSE',
    'UGI': 'NYSE',
    'ULTA': 'NASDAQ',
    'UNH': 'NYSE',
    'UNP': 'NYSE',
    'UPS': 'NYSE',
    'URBN': 'NASDAQ',
    'URI': 'NYSE',
    'USB': 'NYSE',
    'UTHR': 'NASDAQ',
    'UVXY': 'CBOE',
    'V': 'NYSE',
    'VEA': 'AMEX',
    'VEEV': 'NYSE',
    'VLO': 'NYSE',
    'VMC': 'NYSE',
    'VMRK': 'NYSE',
    'VOO': 'AMEX',
    'VRTX': 'NASDAQ',
    'VST': 'NYSE',
    'VTI': 'AMEX',
    'VTR': 'NYSE',
    'VWO': 'AMEX',
    'VZ': 'NYSE',
    'W': 'NYSE',
    'WAB': 'NYSE',
    'WAL': 'NYSE',
    'WAT': 'NYSE',
    'WBD': 'NASDAQ',
    'WDAY': 'NASDAQ',
    'WDC': 'NASDAQ',
    'WEC': 'NYSE',
    'WELL': 'NYSE',
    'WFC': 'NYSE',
    'WFG': 'NYSE',
    'WFRD': 'NASDAQ',
    'WH': 'NYSE',
    'WING': 'NASDAQ',
    'WM': 'NYSE',
    'WMB': 'NYSE',
    'WMG': 'NASDAQ',
    'WMK': 'NYSE',
    'WMT': 'NASDAQ',
    'WTRG': 'NYSE',
    'WY': 'NYSE',
    'XEL': 'NASDAQ',
    'XLB': 'AMEX',
    'XLE': 'AMEX',
    'XLF': 'AMEX',
    'XLI': 'AMEX',
    'XLK': 'AMEX',
    'XLP': 'AMEX',
    'XLRE': 'AMEX',
    'XLU': 'AMEX',
    'XLV': 'AMEX',
    'XLY': 'AMEX',
    'XOM': 'NYSE',
    'XYL': 'NYSE',
    'XYZ': 'NYSE',
    'YELP': 'NYSE',
    'YUM': 'NYSE',
    'ZBH': 'NYSE',
    'ZS': 'NASDAQ',
    'ZTS': 'NYSE'
};

/**
 * Verified Audited US Equities Interest Coverage Benchmarks (EBIT / Interest Expense)
 * Used for instant 0ms rendering and offline fallback.
 */
const US_INTEREST_COVERAGE_MAP = {
    'BKNG': 15.3,
    'NFLX': 18.2,
    'AAPL': 28.5,
    'MSFT': 42.1,
    'GOOGL': 99.0,
    'GOOG': 99.0,
    'AMZN': 12.8,
    'META': 99.0,
    'NVDA': 99.0,
    'TSLA': 99.0,
    'AZO': 14.5,
    'MCD': 8.6,
    'HD': 12.3,
    'DPZ': 4.6,
    'COST': 35.0,
    'WMT': 11.2,
    'LLY': 16.4,
    'UNH': 14.2,
    'JNJ': 32.0,
    'V': 38.0,
    'MA': 40.0,
    'ORCL': 5.8,
    'CRM': 19.5,
    'AMD': 99.0,
    'QCOM': 22.0,
    'TXN': 18.0,
    'INTC': 2.1,
    'AVGO': 4.2,
    'ADBE': 45.0,
    'CSCO': 24.0,
    'UBER': 8.2,
    'ABNB': 99.0
};

if (typeof window !== 'undefined') {
    window.HIFY_PORTAL_URL = HIFY_PORTAL_URL;
    window.HIFY_BACKEND_API_URL = HIFY_BACKEND_API_URL;
    window.parseJwtPayload = parseJwtPayload;
    window.US_STOCKS_MAP = US_STOCKS_MAP;
    window.US_INTEREST_COVERAGE_MAP = US_INTEREST_COVERAGE_MAP;
    window.FIREBASE_API_KEYS = FIREBASE_API_KEYS;
    window.getFirebaseApiKey = getFirebaseApiKey;
    window.GOOGLE_STS_TOKEN_ENDPOINT = GOOGLE_STS_TOKEN_ENDPOINT;
    window.mergeWatchlistEnvelopes = mergeWatchlistEnvelopes;
    window.getActiveTickersFromRecord = getActiveTickersFromRecord;
    window.convertLegacyWatchlistsToRecords = convertLegacyWatchlistsToRecords;
}
if (typeof globalThis !== 'undefined') {
    globalThis.HIFY_PORTAL_URL = HIFY_PORTAL_URL;
    globalThis.HIFY_BACKEND_API_URL = HIFY_BACKEND_API_URL;
    globalThis.parseJwtPayload = parseJwtPayload;
    globalThis.US_STOCKS_MAP = US_STOCKS_MAP;
    globalThis.US_INTEREST_COVERAGE_MAP = US_INTEREST_COVERAGE_MAP;
    globalThis.FIREBASE_API_KEYS = FIREBASE_API_KEYS;
    globalThis.getFirebaseApiKey = getFirebaseApiKey;
    globalThis.GOOGLE_STS_TOKEN_ENDPOINT = GOOGLE_STS_TOKEN_ENDPOINT;
    globalThis.mergeWatchlistEnvelopes = mergeWatchlistEnvelopes;
    globalThis.getActiveTickersFromRecord = getActiveTickersFromRecord;
    globalThis.convertLegacyWatchlistsToRecords = convertLegacyWatchlistsToRecords;
}
