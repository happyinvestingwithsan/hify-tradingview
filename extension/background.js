/**
 * HIFY Nexus Background Service Worker (Manifest V3)
 * Provides instant content script injection upon installation/activation
 * without requiring the user to manually refresh already-opened tabs.
 */
importScripts('config.js');

const TARGET_PORTAL = typeof HIFY_PORTAL_URL !== 'undefined' ? HIFY_PORTAL_URL : 'https://www.happy-investing.in';
try { globalThis.TARGET_PORTAL = TARGET_PORTAL; } catch (e) {}

// Module-scoped tracking for SSO authentication popup window
let authWindowId = null;
if (typeof chrome !== 'undefined' && chrome.windows?.onRemoved) {
    chrome.windows.onRemoved.addListener((winId) => {
        if (authWindowId && winId === authWindowId) {
            authWindowId = null;
        }
    });
}

// Platform Boundary & Symbol Canonicalization Helpers
const LEGACY_TO_CANONICAL_TICKER_MAP = {
    'BAJAJ_AUTO': 'BAJAJ-AUTO',
    'NAM_INDIA': 'NAM-INDIA',
    'M_M': 'M&M',
    'M_MFIN': 'M&MFIN',
    'ARE_M': 'ARE&M',
    'GVT_D': 'GVT&D',
    'J_KBANK': 'J&KBANK',
    'BK': 'BNY',
    'SQ': 'XYZ',
    'MMC': 'MRSH',
    'SJW': 'HTO',
    'EQR': 'VMRK'
};

function toCanonicalSymbol(symbol, defaultExchange = 'NSE') {
    if (!symbol || typeof symbol !== 'string') return '';
    const trimmed = symbol.trim();
    if (!trimmed) return '';

    let exchange = '';
    let ticker = trimmed;

    if (trimmed.includes(':')) {
        const parts = trimmed.split(':');
        exchange = (parts[0] || '').trim().toUpperCase();
        ticker = parts.slice(1).join(':').trim();
    }

    ticker = ticker.toUpperCase();

    // Map known legacy/TradingView aliases back to canonical ticker
    if (LEGACY_TO_CANONICAL_TICKER_MAP[ticker]) {
        ticker = LEGACY_TO_CANONICAL_TICKER_MAP[ticker];
    }

    const usMap = (typeof US_STOCKS_MAP !== 'undefined') ? US_STOCKS_MAP : (typeof globalThis !== 'undefined' && globalThis.US_STOCKS_MAP) ? globalThis.US_STOCKS_MAP : {};

    // Heal mistaken or outdated exchange prefix for US stocks
    if (exchange) {
        if (usMap[ticker]) {
            exchange = usMap[ticker];
        }
        return `${exchange}:${ticker}`;
    }

    // Auto-detect exchange from US stocks map or fallback to default
    if (usMap[ticker]) {
        exchange = usMap[ticker];
    } else {
        exchange = defaultExchange || 'NSE';
    }

    return `${exchange}:${ticker}`;
}

function toTradingViewSymbol(symbol, defaultExchange = 'NSE') {
    if (!symbol || typeof symbol !== 'string') return '';
    const trimmed = symbol.trim();
    if (!trimmed) return '';

    let exchange = '';
    let ticker = trimmed;

    if (trimmed.includes(':')) {
        const parts = trimmed.split(':');
        exchange = (parts[0] || '').trim().toUpperCase();
        ticker = parts.slice(1).join(':').trim();
    }

    ticker = ticker.toUpperCase();

    // Convert hyphens and ampersands to underscores for TradingView
    ticker = ticker.replace(/[-&]/g, '_');

    const usMap = (typeof US_STOCKS_MAP !== 'undefined') ? US_STOCKS_MAP : (typeof globalThis !== 'undefined' && globalThis.US_STOCKS_MAP) ? globalThis.US_STOCKS_MAP : {};

    if (exchange) {
        if (usMap[ticker]) {
            exchange = usMap[ticker];
        }
        return `${exchange}:${ticker}`;
    }

    if (usMap[ticker]) {
        exchange = usMap[ticker];
    } else {
        exchange = defaultExchange || 'NSE';
    }

    return `${exchange}:${ticker}`;
}

function toScreenerSymbol(symbol, defaultExchange = 'NSE') {
    if (!symbol || typeof symbol !== 'string') return '';
    const trimmed = symbol.trim();
    if (!trimmed) return '';

    let ticker = trimmed;
    if (ticker.includes(':')) {
        ticker = ticker.split(':').slice(1).join(':').trim();
    }

    ticker = ticker.toUpperCase();

    // Recover known legacy TradingView representation via explicit reverse-alias map
    if (LEGACY_TO_CANONICAL_TICKER_MAP[ticker]) {
        return LEGACY_TO_CANONICAL_TICKER_MAP[ticker];
    }

    return ticker;
}

async function injectScriptsIntoExistingTabs() {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query || !chrome.scripting?.executeScript) {
        return;
    }

    try {
        const cleanTarget = TARGET_PORTAL.replace(/\/+$/, '');
        const portalPatterns = [`${cleanTarget}/*`];

        const tabs = await chrome.tabs.query({
            url: [
                "https://*.tradingview.com/chart/*",
                "https://tradingview.com/chart/*",
                "https://in.tradingview.com/chart/*",
                "https://*.screener.in/*",
                "https://screener.in/*",
                ...portalPatterns
            ]
        });

        for (const tab of tabs) {
            if (!tab.id || !tab.url) continue;

            try {
                if (tab.url.includes('screener.in')) {
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['config.js', 'chart.min.js', 'screener_content.js']
                    });
                } else if (tab.url.includes('tradingview.com')) {
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['config.js', 'content.js']
                    });
                } else if (tab.url.startsWith(cleanTarget)) {
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['config.js', 'hify_bridge.js']
                    });
                }
            } catch (err) {
                // Ignore tabs where execution is restricted or already injected
            }
        }
    } catch (e) {
        console.warn('[HIFY Background] Error injecting into existing tabs:', e);
    }
}

// 1. Triggered immediately when extension is installed, updated, or reloaded
chrome.runtime.onInstalled.addListener(() => {
    // Purge any stale legacy watchlists from cache
    chrome.storage.local.get(['hify_cached_watchlists'], (data) => {
        const cached = data?.hify_cached_watchlists;
        if (cached && typeof cached === 'object') {
            const hasLegacy = Object.keys(cached).some(k => k.includes('Flagship') || k.includes('Large Cap') || k.includes('Mid Cap'));
            if (hasLegacy) {
                chrome.storage.local.remove(['hify_cached_watchlists']);
            }
        }
    });
    // Purge any stale localhost or non-production origin and synchronize with HIFY_PORTAL_URL
    chrome.storage.local.get(['hify_portal_origin'], (data) => {
        const current = data?.hify_portal_origin;
        if (!current || current.includes('localhost') || current.includes('127.0.0.1') || current.includes('dev.happy-investing.in') || current.includes('qa.happy-investing.in') || current !== TARGET_PORTAL) {
            chrome.storage.local.set({ hify_portal_origin: TARGET_PORTAL });
        }
    });

    // Migration: Recover canonical symbols from legacy TradingView-formatted storage
    chrome.storage.local.get(null, (data) => {
        if (!data || typeof data !== 'object') return;
        const updates = {};
        const migrateLists = (obj) => {
            if (!obj || typeof obj !== 'object') return false;
            let changed = false;
            for (const key of Object.keys(obj)) {
                if (Array.isArray(obj[key])) {
                    obj[key] = obj[key].map(sym => {
                        const canonical = toCanonicalSymbol(sym);
                        if (canonical && canonical !== sym) {
                            changed = true;
                            return canonical;
                        }
                        return sym;
                    });
                }
            }
            return changed;
        };

        for (const [k, v] of Object.entries(data)) {
            if ((k === 'hify_cached_watchlists' || k === 'hify_custom_watchlists' || k.startsWith('hify_custom_watchlists_')) && v && typeof v === 'object') {
                if (migrateLists(v)) {
                    updates[k] = v;
                }
            }
        }
        if (Object.keys(updates).length > 0) {
            chrome.storage.local.set(updates);
        }
    });

    // Instantly inject into all currently open tabs
    injectScriptsIntoExistingTabs();
    fetchAndCacheDashboardStrategies();
});

// 2. Triggered when browser opens
chrome.runtime.onStartup.addListener(() => {
    injectScriptsIntoExistingTabs();
    fetchAndCacheDashboardStrategies();
});

// 3. Autonomous Single-Flight Token Refresh & Headless STS Engine
let activeTokenRefreshPromise = null;
let serverTimeSkewMs = 0;

function broadcastToTabs(message) {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    try {
        chrome.tabs.query({}, (tabs) => {
            for (const tab of tabs) {
                if (tab.id) {
                    try {
                        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
                    } catch (e) {}
                }
            }
        });
    } catch (e) {}
}

async function evaluateOfflineGrace() {
    const session = await chrome.storage.local.get(['hify_auth_token_exp', 'server_time_skew_ms', 'hify_auth_status']);
    const skew = session.server_time_skew_ms || 0;
    const exp = session.hify_auth_token_exp || 0;
    const effectiveNow = Date.now() + skew;
    // 48-Hour offline grace period (172,800,000 ms)
    if (exp > 0 && (effectiveNow - exp) <= 172800000) {
        await chrome.storage.local.set({ hify_auth_status: 'authorized_offline' });
        broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized_offline' });
    } else {
        await chrome.storage.local.set({ hify_auth_status: 'locked', hify_auth_error: 'OFFLINE_EXPIRED' });
        broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'locked' });
    }
}

async function requestTokenFromOpenPortalTab() {
    try {
        if (typeof chrome === 'undefined' || !chrome.tabs?.query) return null;
        const tabs = await chrome.tabs.query({
            url: [
                "https://*.happy-investing.in/*",
                "https://happy-investing.in/*"
            ]
        });
        if (!tabs || tabs.length === 0) return null;
        for (const tab of tabs) {
            if (!tab?.id) continue;
            try {
                const res = await new Promise((resolve) => {
                    chrome.tabs.sendMessage(tab.id, { action: 'TRIGGER_PORTAL_TOKEN_REFRESH', forceRefresh: true }, (response) => {
                        if (chrome.runtime.lastError) return resolve(null);
                        resolve(response);
                    });
                });
                if (res && res.received && !res.loggedOut) {
                    // Give bridge up to 2 seconds to write new token into storage
                    for (let i = 0; i < 4; i++) {
                        await new Promise(r => setTimeout(r, 500));
                        const stored = await chrome.storage.local.get(['hify_auth_token', 'hify_refresh_token']);
                        if (stored.hify_auth_token) {
                            return { token: stored.hify_auth_token, refreshToken: stored.hify_refresh_token };
                        }
                    }
                }
            } catch (tabErr) {}
        }
    } catch (e) {}
    return null;
}

async function executeAutonomousStsRefresh(refreshToken) {
    if (!refreshToken) {
        const currentData = await chrome.storage.local.get(['hify_refresh_token']);
        refreshToken = currentData.hify_refresh_token;
        if (!refreshToken) {
            // Attempt to sync from an already-open portal tab before declaring unlinked
            const openTabSession = await requestTokenFromOpenPortalTab().catch(() => null);
            if (openTabSession && openTabSession.token) {
                return openTabSession.token;
            }
            await chrome.storage.local.set({ hify_auth_status: 'unlinked', hify_auth_error: 'NO_REFRESH_TOKEN' });
            throw new Error('NO_REFRESH_TOKEN');
        }
    }

    const apiKey = typeof getFirebaseApiKey === 'function' ? getFirebaseApiKey() : 'AIzaSyCnIuxBrSfnstBcAacJc2lb-SrFDNKzl98';
    const endpoint = `https://securetoken.googleapis.com/v1/token?key=${apiKey}`;

    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: refreshToken
            })
        });
    } catch (networkError) {
        console.warn('[HIFY STS] Network failure during refresh:', networkError);
        await evaluateOfflineGrace();
        throw new Error('NETWORK_FAILURE');
    }

    const dateHeader = response.headers.get('Date');
    if (dateHeader) {
        const serverTime = new Date(dateHeader).getTime();
        if (!isNaN(serverTime)) {
            serverTimeSkewMs = serverTime - Date.now();
            await chrome.storage.local.set({ server_time_skew_ms: serverTimeSkewMs });
        }
    }

    if (!response.ok) {
        let errorData = {};
        try { errorData = await response.json(); } catch (_) {}
        const errCode = errorData?.error?.message || `HTTP_${response.status}`;

        if (errCode === 'TOKEN_EXPIRED' || errCode === 'USER_DISABLED' || errCode === 'USER_NOT_FOUND' || response.status === 400) {
            console.error('[HIFY STS] Permanent refresh token revocation:', errCode);
            await chrome.storage.local.set({
                hify_auth_status: 'unlinked',
                hify_auth_error: errCode,
                hify_auth_token: null,
                hify_refresh_token: null
            });
            broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'unlinked' });
        }
        throw new Error(errCode);
    }

    const payload = await response.json();
    const newIdToken = payload.id_token;
    const newRefreshToken = payload.refresh_token || refreshToken;
    const expiresInMs = (parseInt(payload.expires_in, 10) || 3600) * 1000;
    const newExpiry = Date.now() + serverTimeSkewMs + expiresInMs;

    await chrome.storage.local.set({
        hify_auth_token: newIdToken,
        hify_refresh_token: newRefreshToken,
        hify_auth_token_exp: newExpiry,
        hify_auth_status: 'authorized',
        hify_auth_error: null
    });

    broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized' });
    return newIdToken;
}

async function getValidAuthToken(forceRefresh = false) {
    const session = await chrome.storage.local.get([
        'hify_auth_token',
        'hify_auth_token_exp',
        'hify_refresh_token',
        'hify_auth_status',
        'hify_explicit_signout',
        'server_time_skew_ms'
    ]);

    if (session.hify_auth_status === 'unlinked' || session.hify_explicit_signout) {
        throw new Error('USER_UNLINKED');
    }

    if (session.server_time_skew_ms !== undefined) {
        serverTimeSkewMs = session.server_time_skew_ms;
    }

    const effectiveNow = Date.now() + serverTimeSkewMs;
    const isExpiringSoon = !session.hify_auth_token_exp || (effectiveNow > session.hify_auth_token_exp - 300000); // 5-minute buffer

    if (!forceRefresh && session.hify_auth_token && !isExpiringSoon && session.hify_auth_status === 'authorized') {
        return session.hify_auth_token;
    }

    if (activeTokenRefreshPromise) {
        return activeTokenRefreshPromise;
    }

    activeTokenRefreshPromise = executeAutonomousStsRefresh(session.hify_refresh_token)
        .finally(() => {
            activeTokenRefreshPromise = null;
        });

    return activeTokenRefreshPromise;
}

// 4. Cloud Sync Engine (Deferred to future update)
let activeDriveTokenPromise = null;
let driveSyncQueuePromise = Promise.resolve();

async function syncGoogleDriveData(interactive = false) {
    return { success: true, deferred: true };
}

// 5. Server Hydration & Seat Management Engine
let activeHydrationPromise = null;
const HYDRATION_CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

async function executeHydrationRequest(claimSeat = false, forceReset = false) {
    if (!forceReset && !claimSeat && activeHydrationPromise) {
        console.log('[HIFY Background] Hydration request already in flight. Reusing active promise (single-flight mutex).');
        return activeHydrationPromise;
    }

    const doExecute = async () => {
        const data = await chrome.storage.local.get([
            'hify_portal_origin',
            'hify_device_id',
            'hify_device_name',
            'hify_user_email',
            'hify_user_uid',
            'hify_auth_status',
            'hify_watchlists_updated_at',
            'hify_watchlists_email',
            'hify_cached_watchlists',
            'hify_market_stock_caps'
        ]);

        const lastHydrate = data.hify_watchlists_updated_at || 0;
        const lastHydrateEmail = (data.hify_watchlists_email || '').toLowerCase();
        const currentEmail = (data.hify_user_email || '').toLowerCase();
        const isSameAccount = Boolean(!currentEmail || !lastHydrateEmail || currentEmail === lastHydrateEmail);
        const isAuthorized = (data.hify_auth_status === 'authorized' || data.hify_auth_status === 'authorized_offline');
        const hasCachedLists = Boolean(data.hify_cached_watchlists && Object.keys(data.hify_cached_watchlists).length > 0);

        // 4-Hour Cache Check: Return cached data directly without making HTTP request to Vercel
        if (!forceReset && !claimSeat && isAuthorized && isSameAccount && hasCachedLists && (Date.now() - lastHydrate < HYDRATION_CACHE_TTL_MS)) {
            console.log('[HIFY Background] Using fresh cached watchlists (TTL 4h). Skipping server hydrate call.');
            return {
                success: true,
                cached: true,
                data: {
                    success: true,
                    watchlists: data.hify_cached_watchlists,
                    stock_caps: data.hify_market_stock_caps
                },
                watchlists: data.hify_cached_watchlists
            };
        }

        const portalBase = (data.hify_portal_origin || TARGET_PORTAL).replace(/\/+$/, '');
        let deviceId = data.hify_device_id;
        if (!deviceId) {
            deviceId = 'device_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
            await chrome.storage.local.set({ hify_device_id: deviceId });
        }

        const deviceName = data.hify_device_name || 'TradingView Browser';
        let token;
        try {
            token = await getValidAuthToken();
        } catch (tokenErr) {
            return { success: false, error: tokenErr.message };
        }

        const endpoint = `${portalBase}/api/extension/hydrate`;
        let response;
        try {
            response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    deviceId,
                    deviceName,
                    claimSeat: Boolean(claimSeat),
                    portalOrigin: portalBase
                })
            });
        } catch (netErr) {
            console.warn('[HIFY Background] Hydration network failure:', netErr);
            await evaluateOfflineGrace();
            return { success: false, error: 'NETWORK_FAILURE' };
        }

        const dateHeader = response.headers.get('Date');
        if (dateHeader) {
            const serverTime = new Date(dateHeader).getTime();
            if (!isNaN(serverTime)) {
                serverTimeSkewMs = serverTime - Date.now();
                await chrome.storage.local.set({ server_time_skew_ms: serverTimeSkewMs });
            }
        }

        const resData = await response.json().catch(() => ({}));

        if (response.status === 403 && resData.error === 'DEVICE_DISPLACED') {
            console.warn('[HIFY Background] Device displaced by another active session:', resData);
            await chrome.storage.local.set({
                hify_auth_status: 'displaced',
                hify_displaced_info: {
                    displaced_by: resData.displaced_by || 'Another Computer',
                    displaced_at: resData.displaced_at || new Date().toISOString()
                }
            });
            broadcastToTabs({
                action: 'AUTH_STATE_CHANGED',
                authStatus: 'displaced',
                displacedInfo: resData
            });
            return { success: false, error: 'DEVICE_DISPLACED', data: resData };
        }

        if (!response.ok) {
            if (response.status === 401) {
                try {
                    token = await getValidAuthToken(true);
                    return executeHydrationRequest(claimSeat, forceReset);
                } catch (_) {}
            }
            return { success: false, error: resData.error || `HTTP_${response.status}` };
        }

        if (resData.success && resData.watchlists) {
            await chrome.storage.local.set({
                hify_cached_watchlists: resData.watchlists,
                hify_auth_status: 'authorized',
                hify_auth_error: null,
                hify_last_seat_check: Date.now(),
                hify_watchlists_updated_at: Date.now(),
                hify_watchlists_email: data.hify_user_email || ''
            });
            if (resData.stock_caps) {
                await chrome.storage.local.set({ hify_market_stock_caps: resData.stock_caps });
            }
            if (resData.stock_strategies) {
                await chrome.storage.local.set({ hify_stock_strategies: resData.stock_strategies });
                broadcastToTabs({
                    action: 'STRATEGIES_UPDATED',
                    strategies: resData.stock_strategies
                });
            } else {
                fetchAndCacheDashboardStrategies(token);
            }
            broadcastToTabs({
                action: 'HYDRATE_WATCHLISTS',
                watchlists: resData.watchlists
            });
            if (data.hify_auth_status !== 'authorized') {
                broadcastToTabs({
                    action: 'AUTH_STATE_CHANGED',
                    authStatus: 'authorized'
                });
            }
            return { success: true, data: resData, watchlists: resData.watchlists };
        }

        return { success: false, error: 'INVALID_PAYLOAD' };
    };

    if (!forceReset && !claimSeat) {
        activeHydrationPromise = doExecute().finally(() => {
            activeHydrationPromise = null;
        });
        return activeHydrationPromise;
    }

    return doExecute();
}

async function fetchAndCacheDashboardStrategies(customToken = null) {
    try {
        const data = await chrome.storage.local.get(['hify_auth_token', 'hify_user_email']);
        const token = customToken || data?.hify_auth_token;
        const headers = {};
        if (token && typeof token === 'string' && token.trim().length > 0) {
            headers['Authorization'] = `Bearer ${token.trim()}`;
        }

        const backendEndpoint = (typeof HIFY_BACKEND_API_URL !== 'undefined' ? HIFY_BACKEND_API_URL : 'https://hify-backend-198420183028.us-central1.run.app/api') + '/dashboard';
        const res = await fetch(backendEndpoint, { headers }).catch(() => null);
        if (res && res.ok) {
            const stocks = await res.json();
            if (Array.isArray(stocks) && stocks.length > 0) {
                const stratMap = { 
                    Envelope: [], 
                    '52WHL': [], 
                    Rally20: [], 
                    SMA: [],
                    _byTicker: {},
                    _lastUpdated: Date.now(),
                    _isHydrated: true
                };
                stocks.forEach(s => {
                    const t = (s.Ticker || '').toUpperCase().trim();
                    if (!t) return;
                    stratMap._byTicker[t] = s.Strategies || {};
                    if (s.Strategies?.Envelope) stratMap.Envelope.push(t);
                    if (s.Strategies?.['52WHL'] || s.Strategies?.['52 Week High Low']) stratMap['52WHL'].push(t);
                    if (s.Strategies?.Rally20 || s.Strategies?.['Rally 20']) stratMap.Rally20.push(t);
                    if (s.Strategies?.SMA) stratMap.SMA.push(t);
                });
                await chrome.storage.local.set({ hify_stock_strategies: stratMap });
                broadcastToTabs({
                    action: 'STRATEGIES_UPDATED',
                    strategies: stratMap
                });
                console.log(`[HIFY Background] Dashboard strategies synchronized: ${stocks.length} stocks processed. Active: Envelope=${stratMap.Envelope.length}, 52WHL=${stratMap['52WHL'].length}, Rally20=${stratMap.Rally20.length}, SMA=${stratMap.SMA.length}`);
                return stratMap;
            }
        }
    } catch (e) {
        console.warn('[HIFY Background] Dashboard strategies fetch failed:', e);
    }
    return null;
}

// Setup periodic alarms
if (typeof chrome !== 'undefined' && chrome.alarms) {
    chrome.alarms.create('hify_auth_refresh', { periodInMinutes: 45 });
    chrome.alarms.onAlarm.addListener((alarm) => {
        if (alarm.name === 'hify_auth_refresh') {
            getValidAuthToken().catch(() => {});
        }
    });
}

// Helper for calculating StockResearch stats
function calculateStockResearchStats(html) {
    if (!html) return null;
    const m = html.match(/\\?"history\\?"\s*:\s*\{\\?"start\\?"\s*:\s*\\?"([^"\\]+)\\?"\s*,\s*\\?"scale\\?"\s*:\s*(\d+)\s*,\s*\\?"deltas\\?"\s*:\s*(\[[^\]]+\])/);
    if (!m) return null;

    try {
        const startStr = m[1];
        const scale = parseFloat(m[2]) || 100;
        const deltas = JSON.parse(m[3]);
        const startDays = Math.round(Date.parse(`${startStr.slice(0, 10)}T00:00:00Z`) / 864e5);
        let l = 0;
        const series = [];
        for (let s = 0; s < deltas.length; s++) {
            const d = deltas[s];
            if (d !== null) l += d;
            series.push({
                days: startDays + s * 7,
                val: d === null ? null : l / scale
            });
        }
        const last = series[series.length - 1];
        if (!last) return null;

        const getStats = (years) => {
            const lastDt = new Date(last.days * 864e5);
            const cutoffDt = new Date(lastDt);
            cutoffDt.setUTCFullYear(cutoffDt.getUTCFullYear() - years);
            const cutoffDays = Math.round(cutoffDt.getTime() / 864e5);

            const filtered = series.filter(x => x.days >= cutoffDays && x.val !== null).map(x => x.val);
            if (!filtered.length) return null;
            filtered.sort((a, b) => a - b);
            const mid = Math.floor(filtered.length / 2);
            const median = filtered.length % 2 !== 0 ? filtered[mid] : (filtered[mid - 1] + filtered[mid]) / 2;
            return {
                median: Math.round(median * 10) / 10,
                low: Math.round(filtered[0] * 10) / 10,
                high: Math.round(filtered[filtered.length - 1] * 10) / 10,
                count: filtered.length
            };
        };

        return {
            y3: getStats(3),
            y5: getStats(5),
            y10: getStats(10)
        };
    } catch (e) {
        console.warn('[HIFY TV BG] Failed to calculate stockresearch stats:', e);
        return null;
    }
}

// 6. Central message relay across content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.action === 'SIGN_OUT') {
        activeTokenRefreshPromise = null;
        activeDriveTokenPromise = null;
        activeHydrationPromise = null;

        const keysToRemove = [
            'hify_user_email',
            'hify_user_uid',
            'hify_auth_token',
            'hify_refresh_token',
            'hify_auth_token_exp',
            'hify_cached_watchlists',
            'hify_displaced_info',
            'hify_auth_error',
            'hify_watchlists_updated_at',
            'hify_watchlists_email'
        ];

        chrome.storage.local.remove(keysToRemove, () => {
            chrome.storage.local.set({
                hify_auth_status: 'unlinked',
                hify_explicit_signout: true,
                hify_portal_origin: TARGET_PORTAL
            }, () => {
                broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'unlinked' });
                broadcastToTabs({ action: 'EXTENSION_EXPLICIT_SIGNOUT' });
                broadcastToTabs({ action: 'UPDATE_UI' });
                sendResponse({ success: true });
            });
        });
        return true;
    }
    if (message?.action === 'FETCH_STRATEGIES') {
        fetchAndCacheDashboardStrategies()
            .then(res => sendResponse({ success: Boolean(res), strategies: res }))
            .catch(err => sendResponse({ success: false, error: err?.message || 'FETCH_STRATEGIES_FAILED' }));
        return true;
    }
    async function ensureTvMainBridgeInjected(tabId) {
        const check = await chrome.scripting.executeScript({
            target: { tabId },
            world: 'MAIN',
            func: () => Boolean(window.__hifyTvMainBridgeListenerRegistered)
        });
        if (!check?.[0]?.result) {
            await chrome.scripting.executeScript({
                target: { tabId },
                world: 'MAIN',
                files: ['tv_main_bridge.js']
            });
        }
    }

    if (message?.action === 'HIFY_GET_TV_SYMBOL') {
        const tabId = sender?.tab?.id;
        if (!tabId) {
            sendResponse({ ok: false, symbol: null });
            return false;
        }
        (async () => {
            try {
                await ensureTvMainBridgeInjected(tabId);
                const results = await chrome.scripting.executeScript({
                    target: { tabId },
                    world: 'MAIN',
                    func: () => typeof window.__hifyGetActiveChartSymbol === 'function'
                        ? window.__hifyGetActiveChartSymbol()
                        : null
                });
                sendResponse({ ok: true, symbol: results?.[0]?.result || null });
            } catch (err) {
                sendResponse({ ok: false, symbol: null });
            }
        })();
        return true;
    }
    if (message?.action === 'HIFY_CAPTURE_TV_DRAWINGS') {
        const tabId = sender?.tab?.id;
        if (!tabId) {
            sendResponse({ ok: false, error: 'Missing active tab ID' });
            return false;
        }
        (async () => {
            try {
                await ensureTvMainBridgeInjected(tabId);
                const results = await chrome.scripting.executeScript({
                    target: { tabId },
                    world: 'MAIN',
                    func: () => {
                        if (typeof window.__hifyCaptureActiveChartDrawings !== 'function') {
                            return { ok: false, error: 'Chart bridge not initialized in MAIN world' };
                        }
                        return window.__hifyCaptureActiveChartDrawings();
                    }
                });
                const payload = results?.[0]?.result;
                sendResponse(payload || { ok: false, error: 'Empty response from MAIN world bridge' });
            } catch (err) {
                sendResponse({ ok: false, error: err?.message || String(err) });
            }
        })();
        return true;
    }
    if (message?.action === 'HIFY_CLEAR_TV_DRAWINGS') {
        const tabId = sender?.tab?.id;
        if (!tabId) {
            sendResponse({ ok: false, error: 'Missing active tab ID' });
            return false;
        }
        (async () => {
            try {
                await ensureTvMainBridgeInjected(tabId);
                const results = await chrome.scripting.executeScript({
                    target: { tabId },
                    world: 'MAIN',
                    func: () => {
                        if (typeof window.__hifyClearActiveChartDrawings !== 'function') {
                            return { ok: false, error: 'Clear bridge not initialized in MAIN world' };
                        }
                        return window.__hifyClearActiveChartDrawings();
                    }
                });
                sendResponse(results?.[0]?.result || { ok: false, error: 'Empty response from MAIN world bridge' });
            } catch (err) {
                sendResponse({ ok: false, error: err?.message || String(err) });
            }
        })();
        return true;
    }
    if (message?.action === 'HIFY_RESTORE_TV_DRAWINGS') {
        const tabId = sender?.tab?.id;
        if (!tabId) {
            sendResponse({ ok: false, error: 'Missing active tab ID' });
            return false;
        }
        const drawings = Array.isArray(message?.drawings) ? message.drawings : [];
        (async () => {
            try {
                await ensureTvMainBridgeInjected(tabId);
                const results = await chrome.scripting.executeScript({
                    target: { tabId },
                    world: 'MAIN',
                    args: [drawings],
                    func: (items) => {
                        if (typeof window.__hifyRestoreChartDrawings !== 'function') {
                            return { ok: false, error: 'Restore bridge not initialized in MAIN world' };
                        }
                        return window.__hifyRestoreChartDrawings(items);
                    }
                });
                sendResponse(results?.[0]?.result || { ok: false, error: 'Empty response from MAIN world bridge' });
            } catch (err) {
                sendResponse({ ok: false, error: err?.message || String(err) });
            }
        })();
        return true;
    }

    if (message?.action === 'GET_VALID_TOKEN' || message?.action === 'REQUEST_TOKEN_REFRESH') {
        getValidAuthToken(Boolean(message.forceRefresh))
            .then(token => sendResponse({ success: true, token }))
            .catch(err => sendResponse({ success: false, error: err?.message || 'TOKEN_REFRESH_FAILED' }));
        return true;
    }

    if (message?.action === 'FORCE_TOKEN_REFRESH') {
        getValidAuthToken(true)
            .then(token => sendResponse({ success: true, token }))
            .catch(err => sendResponse({ success: false, error: err?.message || 'TOKEN_REFRESH_FAILED' }));
        return true;
    }

    if (message?.action === 'SYNC_DRIVE_NOW') {
        syncGoogleDriveData(Boolean(message.interactive))
            .then(res => sendResponse(res))
            .catch(err => sendResponse({ success: false, error: err?.message || 'SYNC_FAILED' }));
        return true;
    }

    if (message?.action === 'CLAIM_DEVICE_SEAT') {
        executeHydrationRequest(true, true)
            .then(res => sendResponse(res))
            .catch(err => sendResponse({ success: false, error: err?.message || 'CLAIM_FAILED' }));
        return true;
    }

    if (message?.action === 'HEARTBEAT_CHECK') {
        chrome.storage.local.get(['hify_last_seat_check', 'hify_auth_status'], (cData) => {
            const lastCheck = cData?.hify_last_seat_check || 0;
            if (cData?.hify_auth_status === 'authorized' && (Date.now() - lastCheck < 15 * 60 * 1000)) {
                sendResponse({ success: true, throttled: true });
                return;
            }
            executeHydrationRequest(false, false)
                .then(res => sendResponse(res))
                .catch(err => sendResponse({ success: false, error: err?.message || 'HEARTBEAT_FAILED' }));
        });
        return true;
    }

    if (message?.action === 'EXECUTE_HYDRATION') {
        executeHydrationRequest(Boolean(message.claimSeat), Boolean(message.forceReset))
            .then(res => sendResponse(res))
            .catch(err => sendResponse({ success: false, error: err?.message || 'HYDRATE_FAILED' }));
        return true;
    }

    if (message?.action === 'START_GOOGLE_SSO') {
        const portalUrl = TARGET_PORTAL.replace(/\/+$/, '');
        const authUrl = `${portalUrl}/login?from_extension=1`;
        chrome.windows.create({
            url: authUrl,
            type: 'popup',
            width: 520,
            height: 680,
            focused: true
        }, (newWin) => {
            if (newWin?.id) authWindowId = newWin.id;
        });
        sendResponse({ success: true });
        return true;
    }

    if (message?.action === 'AUTH_SUCCESS_CLOSE_WINDOW') {
        const winToClose = authWindowId || sender?.tab?.windowId;
        if (winToClose) {
            chrome.windows.remove(winToClose).catch(() => {});
            authWindowId = null;
        }
        broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized', email: message?.email });
        sendResponse({ success: true });
        return true;
    }

    if (message?.action === 'SCAN_FINANCIALS') {
        const validRegions = ['america', 'global', 'futures', 'cfd', 'crypto', 'forex'];
        const region = validRegions.includes(message.region) ? message.region : 'india';
        const url = `https://scanner.tradingview.com/${region}/scan`;
        const fetchOpts = {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({
                symbols: { tickers: message.tickers || [] },
                columns: message.columns || []
            })
        };
        fetch(url, fetchOpts)
        .then(async (res) => {
            if (!res.ok) {
                if (res.status === 429) {
                    await new Promise(r => setTimeout(r, 600));
                    const retryRes = await fetch(url, fetchOpts);
                    if (retryRes.ok) return retryRes.json();
                }
                const text = await res.text().catch(() => '');
                throw new Error(`Scanner responded ${res.status}: ${text}`);
            }
            return res.json();
        })
        .then((data) => {
            sendResponse({ success: true, data });
        })
        .catch((err) => {
            console.warn('[HIFY TV BG] Scanner fetch error:', err);
            sendResponse({ success: false, error: err?.message || 'SCAN_FAILED' });
        });
        return true;
    }

    if (message?.action === 'FETCH_US_STOCK_VALUATION') {
        const ticker = (message.ticker || '').toUpperCase();
        if (!ticker) {
            sendResponse({ success: false, error: 'NO_TICKER' });
            return true;
        }

        const url = `https://www.stockresearch.app/stocks/${ticker}`;
        Promise.all([
            fetch(url).then(r => r.text()).catch(e => { console.warn('[HIFY TV BG] StockResearch fetch error:', e); return ''; }),
            fetch(`https://stockanalysis.com/stocks/${ticker.toLowerCase()}/financials/income-statement/`, {
                headers: {
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9'
                }
            }).then(r => r.ok ? r.text() : '').catch(e => { console.warn('[HIFY TV BG] StockAnalysis fetch error:', e); return ''; })
        ])
            .then(([html, saHtml]) => {
                let pe3y = null;
                let pe3yLow = null;
                let pe3yHigh = null;
                let pe5y = null;
                let pe5yLow = null;
                let pe5yHigh = null;
                let pe10y = null;
                let pe10yLow = null;
                let pe10yHigh = null;
                let interestCoverage = null;

                if (html) {
                    const stats = calculateStockResearchStats(html);
                    if (stats) {
                        if (stats.y3) {
                            pe3y = stats.y3.median;
                            pe3yLow = stats.y3.low;
                            pe3yHigh = stats.y3.high;
                        }
                        if (stats.y5) {
                            pe5y = stats.y5.median;
                            pe5yLow = stats.y5.low;
                            pe5yHigh = stats.y5.high;
                        }
                        if (stats.y10) {
                            pe10y = stats.y10.median;
                            pe10yLow = stats.y10.low;
                            pe10yHigh = stats.y10.high;
                        }
                    }

                    // 1. JSON extraction fallback/override
                    const mJson5 = html.match(/(?:\\?"|")median5y(?:\\?"|")\s*:\s*([\d\.]+)/i);
                    if (mJson5) pe5y = parseFloat(mJson5[1]);
                    const mJson10 = html.match(/(?:\\?"|")median10y(?:\\?"|")\s*:\s*([\d\.]+)/i);
                    if (mJson10) pe10y = parseFloat(mJson10[1]);

                    // 2. HTML fallback extraction
                    if (pe5y === null) {
                        const mHtml5 = html.match(/5-year median<\/dt><dd[^>]*>([\d\.]+)×?<\/dd>/i);
                        if (mHtml5) pe5y = parseFloat(mHtml5[1]);
                    }
                    if (pe10y === null) {
                        const mHtml10 = html.match(/10-year median<\/dt><dd[^>]*>([\d\.]+)×?<\/dd>/i);
                        if (mHtml10) pe10y = parseFloat(mHtml10[1]);
                    }
                }

                // 3. StockAnalysis Income Statement extraction for Interest Coverage & 15-Year True Peaks
                let peakRev15Y = null;
                let peakNetIncome15Y = null;

                if (saHtml) {
                    const rows = saHtml.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
                    let opInc = null, intExp = null;
                    for (const r of rows) {
                        const tds = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
                        if (!tds.length) continue;
                        const hdr = tds[0].toLowerCase();

                        // Peak Revenue across all annual historical columns (scaled from millions to raw dollars)
                        if ((hdr === 'revenue' || hdr === 'total revenue') && peakRev15Y === null) {
                            const revs = tds.slice(1).map(v => {
                                const num = parseFloat(v.replace(/[,\$]/g, ''));
                                return !isNaN(num) && num > 0 ? num * 1e6 : null;
                            }).filter(v => v !== null);
                            if (revs.length > 0) peakRev15Y = Math.max(...revs);
                        }

                        // Peak Net Income across all annual historical columns
                        if ((hdr === 'net income' || hdr === 'net income (common)') && peakNetIncome15Y === null) {
                            const nis = tds.slice(1).map(v => {
                                const isNeg = v.includes('(') || v.includes('-');
                                const num = parseFloat(v.replace(/[,\$\(\)]/g, ''));
                                return !isNaN(num) ? (isNeg ? -num : num) * 1e6 : null;
                            }).filter(v => v !== null);
                            if (nis.length > 0) peakNetIncome15Y = Math.max(...nis);
                        }

                        if ((hdr.startsWith('operating income') || hdr.startsWith('ebit')) && opInc === null && tds[1]) {
                            const val = parseFloat(tds[1].replace(/[,\$]/g, ''));
                            if (!isNaN(val)) opInc = val;
                        } else if (hdr.startsWith('interest expense') && intExp === null && tds[1]) {
                            const val = parseFloat(tds[1].replace(/[,\$]/g, '').replace(/\((.*?)\)/, '-$1'));
                            if (!isNaN(val)) intExp = Math.abs(val);
                        }
                    }
                    if (opInc !== null && intExp !== null && intExp > 0) {
                        interestCoverage = opInc / intExp;
                    } else if (opInc !== null && (intExp === null || intExp === 0)) {
                        interestCoverage = 99.0;
                    }
                }

                if (interestCoverage === null && typeof US_INTEREST_COVERAGE_MAP !== 'undefined' && US_INTEREST_COVERAGE_MAP[ticker]) {
                    interestCoverage = US_INTEREST_COVERAGE_MAP[ticker];
                }

                const data = {
                    ticker,
                    peMedian3Y: pe3y,
                    peLow3Y: pe3yLow,
                    peHigh3Y: pe3yHigh,
                    peMedian5Y: pe5y,
                    peLow5Y: pe5yLow,
                    peHigh5Y: pe5yHigh,
                    peMedian10Y: pe10y,
                    peLow10Y: pe10yLow,
                    peHigh10Y: pe10yHigh,
                    interestCoverage,
                    peakRev15Y,
                    peakNetIncome15Y,
                    updatedAt: Date.now()
                };

                // Persist into chrome.storage.local for instant 0ms retrieval
                chrome.storage.local.get(['hify_us_stock_metrics'], (res) => {
                    const metrics = (res && res.hify_us_stock_metrics) ? res.hify_us_stock_metrics : {};
                    metrics[ticker] = { ...(metrics[ticker] || {}), ...data };
                    chrome.storage.local.set({ hify_us_stock_metrics: metrics });
                });

                sendResponse({ success: true, data });
            })
            .catch(err => {
                sendResponse({ success: false, error: err?.message || 'FETCH_FAILED' });
            });
        return true;
    }

    if (message?.action === 'FETCH_INDIAN_STOCK_VALUATION') {
        const ticker = (message.ticker || '').toUpperCase();
        if (!ticker) {
            sendResponse({ success: false, error: 'NO_TICKER' });
            return true;
        }

        const url = `https://www.screener.in/company/${ticker}/consolidated/`;
        fetch(url)
            .then(r => {
                if (!r.ok) {
                    // Try standalone if consolidated doesn't exist
                    return fetch(`https://www.screener.in/company/${ticker}/`).then(s => s.text());
                }
                return r.text();
            })
            .then(async (html) => {
                const mId = html.match(/data-company-id=["'](\d+)["']/i);
                const companyId = mId ? mId[1] : null;

                // 1. Shareholding
                let publicHolding = null;
                let promoterPledge = null;

                const shIdx = html.indexOf('id="shareholding"');
                if (shIdx !== -1) {
                    const shSection = html.substring(shIdx, shIdx + 15000);
                    const pubIdx = shSection.indexOf('Public');
                    if (pubIdx !== -1) {
                        const pubRow = shSection.substring(pubIdx, pubIdx + 500);
                        const matches = [...pubRow.matchAll(/([\d\.]+)\s*%/g)];
                        if (matches.length > 0) {
                            publicHolding = parseFloat(matches[matches.length - 1][1]);
                        }
                    }
                    const pldIdx = shSection.indexOf('Pledged');
                    if (pldIdx !== -1) {
                        const pldRow = shSection.substring(pldIdx, pldIdx + 500);
                        const matches = [...pldRow.matchAll(/([\d\.]+)\s*%/g)];
                        if (matches.length > 0) {
                            promoterPledge = parseFloat(matches[matches.length - 1][1]);
                        }
                    }
                }

                // 2. 3Y, 5Y, 10Y Median PE via Chart API
                let pe5y = null, pe10y = null, pe3y = null;
                if (companyId) {
                    try {
                        const fetchChartMetric = async (days) => {
                            const cUrl = `https://www.screener.in/api/company/${companyId}/chart/?q=Price+to+Earning-Median+PE-EPS&days=${days}&consolidated=true`;
                            const cRes = await fetch(cUrl);
                            if (cRes.ok) {
                                const cJson = await cRes.json();
                                const ds = cJson.datasets?.find(d => d.metric === 'Median PE');
                                if (ds?.values?.length) {
                                    return parseFloat(ds.values[ds.values.length - 1][1]);
                                }
                            }
                            return null;
                        };

                        const [v5, v10, v3] = await Promise.all([
                            fetchChartMetric(1825),
                            fetchChartMetric(3650),
                            fetchChartMetric(1095)
                        ]);
                        pe5y = v5;
                        pe10y = v10;
                        pe3y = v3;
                    } catch (chartErr) {
                        console.warn('[HIFY TV] Screener chart fetch error:', chartErr);
                    }
                }

                // 3. Interest Coverage via Profit & Loss
                let interestCoverage = null;
                const plIdx = html.indexOf('id="profit-loss"');
                if (plIdx !== -1) {
                    const plSection = html.substring(plIdx, plIdx + 25000);
                    const rows = plSection.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
                    let opProfit = null, interest = null;
                    for (const r of rows) {
                        const tds = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
                        if (!tds.length) continue;
                        const hdr = tds[0].toLowerCase();
                        if (hdr.includes('operating profit') && opProfit === null && tds.length > 1) {
                            const val = parseFloat(tds[tds.length - 1].replace(/,/g, ''));
                            if (!isNaN(val)) opProfit = val;
                        } else if (hdr.includes('interest') && interest === null && tds.length > 1) {
                            const val = parseFloat(tds[tds.length - 1].replace(/,/g, ''));
                            if (!isNaN(val)) interest = Math.abs(val);
                        }
                    }
                    if (opProfit !== null && interest !== null && interest > 0) {
                        interestCoverage = opProfit / interest;
                    } else if (opProfit !== null && (interest === null || interest === 0)) {
                        interestCoverage = 99.0;
                    }
                }

                const data = {
                    ticker,
                    peMedian3Y: pe3y,
                    peMedian5Y: pe5y,
                    peMedian10Y: pe10y,
                    publicHolding,
                    promoterPledge: promoterPledge !== null ? promoterPledge : 0.0,
                    interestCoverage,
                    updatedAt: Date.now()
                };

                // Persist into chrome.storage.local under hify_screener_metrics
                chrome.storage.local.get(['hify_screener_metrics'], (res) => {
                    const metrics = (res && res.hify_screener_metrics) ? res.hify_screener_metrics : {};
                    metrics[ticker] = { ...(metrics[ticker] || {}), ...data };
                    chrome.storage.local.set({ hify_screener_metrics: metrics });
                });

                sendResponse({ success: true, data });
            })
            .catch(err => {
                sendResponse({ success: false, error: err?.message || 'FETCH_FAILED' });
            });
        return true;
    }

    if (message?.action === 'VCP_DATA_EXTRACTED' && message?.data?.ticker) {
        const ticker = message.data.ticker.toUpperCase();
        chrome.storage.local.get(['hify_us_fundamentals'], (res) => {
            const fundamentals = (res && res.hify_us_fundamentals) ? res.hify_us_fundamentals : {};
            fundamentals[ticker] = { ...(fundamentals[ticker] || {}), ...message.data, updatedAt: Date.now() };
            chrome.storage.local.set({ hify_us_fundamentals: fundamentals });
        });
        sendResponse({ success: true });
        return true;
    }

    if (message?.action === "AUTH_STATE_CHANGED" || message?.action === "UPDATE_UI" || message?.action === "HYDRATE_WATCHLISTS") {
        chrome.tabs.query({}, (tabs) => {
            for (const tab of tabs) {
                if (tab.id && tab.id !== sender?.tab?.id) {
                    try {
                        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
                    } catch (e) {}
                }
            }
        });
    }
});
