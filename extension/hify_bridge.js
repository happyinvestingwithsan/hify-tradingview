// HIFY Nexus - Automatic Session Bridge
// Syncs authenticated session from HIFY web app to Chrome Storage
(function() {
    'use strict';

    const MASTER_PORTAL = typeof HIFY_PORTAL_URL !== 'undefined' ? HIFY_PORTAL_URL : 'https://www.happy-investing.in';
    let targetOrigin = '';
    try {
        targetOrigin = new URL(MASTER_PORTAL).origin;
    } catch (e) {
        targetOrigin = MASTER_PORTAL;
    }
    if (targetOrigin === 'https://happy-investing.in' || targetOrigin === 'http://happy-investing.in') {
        targetOrigin = 'https://www.happy-investing.in';
    }

    const isProd = (targetOrigin === 'https://www.happy-investing.in');

    function isAllowedPortalOrigin(origin) {
        if (!origin || typeof origin !== 'string') return false;
        try {
            const parsedOrigin = new URL(origin).origin;
            if (isProd) {
                return parsedOrigin === 'https://www.happy-investing.in' || parsedOrigin === 'https://happy-investing.in';
            }
            return parsedOrigin === targetOrigin;
        } catch (e) {
            return false;
        }
    }

    // Do not allow a DEV extension to communicate with production portal tabs
    if (typeof window !== 'undefined' && !isAllowedPortalOrigin(window.location?.origin)) {
        return;
    }

    let lastEmail = null;
    let lastUid = null;
    let lastStatus = null;

    function isContextAlive() {
        try {
            return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
        } catch (e) {
            return false;
        }
    }

    let pendingRefresh = false;

    function extractFromIndexedDB() {
        return new Promise((resolve) => {
            try {
                if (typeof indexedDB === 'undefined') return resolve(null);
                const req = indexedDB.open('firebaseLocalStorageDb');
                req.onerror = () => resolve(null);
                req.onsuccess = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains('firebaseLocalStorage')) {
                        db.close();
                        return resolve(null);
                    }
                    const tx = db.transaction('firebaseLocalStorage', 'readonly');
                    const store = tx.objectStore('firebaseLocalStorage');
                    const getAllReq = store.getAll();
                    getAllReq.onsuccess = () => {
                        const records = getAllReq.result || [];
                        for (const rec of records) {
                            const val = rec?.value;
                            if (val?.email && (val?.stsTokenManager?.refreshToken || val?.stsTokenManager?.accessToken)) {
                                db.close();
                                return resolve({
                                    email: val.email,
                                    uid: val.uid,
                                    token: val.stsTokenManager?.accessToken,
                                    refreshToken: val.stsTokenManager?.refreshToken,
                                    expirationTime: val.stsTokenManager?.expirationTime
                                });
                            }
                        }
                        db.close();
                        resolve(null);
                    };
                    getAllReq.onerror = () => {
                        db.close();
                        resolve(null);
                    };
                };
            } catch (e) {
                resolve(null);
            }
        });
    }

    function checkIsFromExtension() {
        if (typeof window === 'undefined') return false;
        try {
            if (window.location.search && window.location.search.includes('from_extension=1')) {
                if (typeof sessionStorage !== 'undefined') {
                    sessionStorage.setItem('hify_from_extension', '1');
                }
                return true;
            }
            if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('hify_from_extension') === '1') {
                return true;
            }
        } catch (e) {}
        return false;
    }

    function notifyExtensionConnectedAndClose(email) {
        if (typeof window === 'undefined') return;
        const isFromExt = checkIsFromExtension();
        if (!isFromExt) return;

        try {
            if (typeof sessionStorage !== 'undefined') {
                sessionStorage.removeItem('hify_from_extension');
            }
        } catch (e) {}

        const banner = document.createElement('div');
        banner.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(24,24,27,0.96);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9999999;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;text-align:center;padding:24px;';
        banner.innerHTML = `
            <div style="font-size:42px;margin-bottom:12px;">⚡</div>
            <h2 style="font-size:20px;font-weight:800;color:#C8A951;margin:0 0 8px 0;">Connected to HIFY Nexus Pro!</h2>
            <p style="font-size:14px;color:#D4D4D8;margin:0 0 16px 0;">Google account <strong>${email || 'verified'}</strong> is now paired with your extension.</p>
            <div style="font-size:12px;color:#A1A1AA;">You can now return to TradingView. Window closing...</div>
        `;
        try { document.body.appendChild(banner); } catch (e) {}

        try {
            chrome.runtime?.sendMessage?.({ action: 'AUTH_SUCCESS_CLOSE_WINDOW', email });
        } catch (e) {}

        setTimeout(() => {
            try { window.close(); } catch (e) {}
        }, 1200);
    }

    function syncPortalStrategies() {
        try {
            if (!isContextAlive() || !chrome.storage?.local) return;
            const priorityKeys = [
                'hify_nexus_stocks_v2_pro',
                'hify_nexus_stocks_v2_member',
                'hify_nexus_stocks_v2_admin',
                'hify_nexus_stocks_v2_learner',
                'hify_nexus_stocks_v2_guest'
            ];
            let foundStocks = null;
            for (const k of priorityKeys) {
                const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(k) : null;
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed?.stocks && Array.isArray(parsed.stocks) && parsed.stocks.length > 0) {
                            foundStocks = parsed.stocks;
                            break;
                        }
                    } catch (_) {}
                }
            }
            if (!foundStocks && typeof localStorage !== 'undefined') {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('hify_nexus_stocks_v2_')) {
                        try {
                            const parsed = JSON.parse(localStorage.getItem(k));
                            if (parsed?.stocks && Array.isArray(parsed.stocks) && parsed.stocks.length > 0) {
                                foundStocks = parsed.stocks;
                                break;
                            }
                        } catch (_) {}
                    }
                }
            }
            if (foundStocks && Array.isArray(foundStocks) && foundStocks.length > 0) {
                const stratMap = { 
                    Envelope: [], 
                    '52WHL': [], 
                    Rally20: [], 
                    SMA: [],
                    _byTicker: {},
                    _lastUpdated: Date.now(),
                    _isHydrated: true
                };
                foundStocks.forEach(s => {
                    const t = (s.Ticker || '').toUpperCase().trim();
                    if (!t) return;
                    stratMap._byTicker[t] = s.Strategies || {};
                    if (s.Strategies?.Envelope) stratMap.Envelope.push(t);
                    if (s.Strategies?.['52WHL'] || s.Strategies?.['52 Week High Low']) stratMap['52WHL'].push(t);
                    if (s.Strategies?.Rally20 || s.Strategies?.['Rally 20']) stratMap.Rally20.push(t);
                    if (s.Strategies?.SMA) stratMap.SMA.push(t);
                });
                chrome.storage.local.set({ hify_stock_strategies: stratMap }, () => {
                    try {
                        chrome.runtime?.sendMessage?.({ action: 'STRATEGIES_UPDATED', strategies: stratMap });
                    } catch (e) {}
                });
            }
        } catch (e) {}
    }

    async function handleTokenHandoff(payload) {
        if (!isContextAlive() || !chrome.storage?.local) return;

        let token = payload?.token;
        let refreshToken = payload?.refreshToken || null;
        let email = payload?.email || (typeof localStorage !== 'undefined' ? localStorage.getItem('hify_user_email') : null);
        let uid = payload?.uid || null;

        // Fallback: If refreshToken or token is missing, attempt IndexedDB extraction
        if (!refreshToken || !token || !email) {
            const idbData = await extractFromIndexedDB().catch(() => null);
            if (idbData) {
                if (!token) token = idbData.token;
                if (!refreshToken) refreshToken = idbData.refreshToken;
                if (!email) email = idbData.email;
                if (!uid) uid = idbData.uid;
            }
        }

        if (!token || typeof token !== 'string' || token.trim().length === 0) {
            if (pendingRefresh) {
                pendingRefresh = false;
                try {
                    const isLoggedOut = (typeof localStorage !== 'undefined' && localStorage.getItem('hify_logged_out') === 'true');
                    chrome.runtime?.sendMessage?.({ action: 'TOKEN_REFRESH_RESULT', success: false, error: isLoggedOut ? 'LOGGED_OUT' : 'NO_ACTIVE_USER' });
                } catch (e) {}
            }
            return;
        }

        const trimmedToken = token.trim();
        const jwt = (typeof parseJwtPayload === 'function') ? parseJwtPayload(trimmedToken) : null;

        // Validation 1: Token must be well-formed JWT
        if (!jwt || !jwt.sub) {
            console.warn('[HIFY Bridge] Malformed token rejected');
            return;
        }

        if (!uid) uid = jwt.sub;

        // Valid token confirmed from portal: clear any stale logout flag
        if (typeof localStorage !== 'undefined' && localStorage.getItem('hify_logged_out') === 'true') {
            localStorage.removeItem('hify_logged_out');
        }

        const storageUpdates = {
            hify_auth_token: trimmedToken,
            hify_portal_origin: targetOrigin,
            hify_auth_status: 'authorized'
        };
        if (email) storageUpdates.hify_user_email = email;
        if (uid) storageUpdates.hify_user_uid = uid;
        if (refreshToken) storageUpdates.hify_refresh_token = refreshToken;
        if (jwt.exp) storageUpdates.hify_auth_token_exp = jwt.exp * 1000;

        lastStatus = 'authorized';
        if (email) lastEmail = email;
        if (uid) lastUid = uid;

        chrome.storage.local.remove(['hify_explicit_signout'], () => {
            chrome.storage.local.set(storageUpdates, () => {
                if (pendingRefresh) {
                    pendingRefresh = false;
                    try {
                        chrome.runtime?.sendMessage?.({ action: 'TOKEN_REFRESH_RESULT', success: true, token: trimmedToken, uid });
                    } catch (e) {}
                }
                try {
                    chrome.runtime?.sendMessage?.({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized', email, uid });
                } catch (e) {}
                syncPortalStrategies();
                notifyExtensionConnectedAndClose(email);
            });
        });
    }

    function handleMessage(event) {
        // 1. Must originate from the current window
        if (event.source !== window) return;

        // 2. Origin protection: validate the expected HIFY origin
        if (!isAllowedPortalOrigin(event.origin) || event.origin !== window.location.origin) {
            return;
        }

        // 3. Match explicit handoff message
        if (event.data?.type === 'HIFY_AUTH_TOKEN_HANDOFF') {
            handleTokenHandoff(event.data);
        }
    }

    function requestToken(forceRefresh = false) {
        try {
            if (typeof window !== 'undefined' && isAllowedPortalOrigin(window.location.origin)) {
                window.postMessage({ 
                    type: 'HIFY_AUTH_TOKEN_REQUEST', 
                    forceRefresh: Boolean(forceRefresh) 
                }, window.location.origin);
            }
        } catch (e) {}
    }

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message?.action === 'TRIGGER_PORTAL_TOKEN_REFRESH') {
                const isLoggedOut = (typeof localStorage !== 'undefined' && localStorage.getItem('hify_logged_out') === 'true');
                const hasSession = Boolean(typeof localStorage !== 'undefined' && (localStorage.getItem('hify_user_uid') || localStorage.getItem('hify_user_email')));
                if (isLoggedOut && !hasSession) {
                    try {
                        chrome.runtime?.sendMessage?.({ action: 'TOKEN_REFRESH_RESULT', success: false, error: 'LOGGED_OUT' });
                    } catch (e) {}
                    if (sendResponse) sendResponse({ received: true, loggedOut: true });
                    return true;
                }
                chrome.storage.local.get(['hify_auth_status', 'hify_explicit_signout'], (extData) => {
                    if ((extData?.hify_auth_status === 'unlinked' || extData?.hify_explicit_signout) && !checkIsFromExtension()) {
                        try {
                            chrome.runtime?.sendMessage?.({ action: 'TOKEN_REFRESH_RESULT', success: false, error: 'USER_UNLINKED' });
                        } catch (e) {}
                        if (sendResponse) sendResponse({ received: true, loggedOut: true });
                        return;
                    }
                    pendingRefresh = true;
                    requestToken(Boolean(message?.forceRefresh));
                    if (sendResponse) sendResponse({ received: true });
                });
                return true;
            }

            if ((message?.action === 'AUTH_STATE_CHANGED' && message?.authStatus === 'unlinked') || message?.action === 'EXTENSION_EXPLICIT_SIGNOUT') {
                lastEmail = null;
                lastUid = null;
                lastStatus = 'unlinked';
                if (sendResponse) sendResponse({ received: true });
                return true;
            }
        });
    }

    async function syncSession() {
        try {
            if (!isContextAlive() || !chrome.storage?.local) return;

            const isLoggedOut = (typeof localStorage !== 'undefined' && localStorage.getItem('hify_logged_out') === 'true');
            if (isLoggedOut) {
                lastEmail = null;
                lastUid = null;
                lastStatus = 'unlinked';
                chrome.storage.local.remove(['hify_user_email', 'hify_user_uid', 'hify_auth_token', 'hify_refresh_token'], () => {
                    chrome.storage.local.set({ 
                        hify_portal_origin: targetOrigin,
                        hify_auth_status: 'unlinked' 
                    }, () => {
                        try {
                            chrome.runtime?.sendMessage?.({ action: "AUTH_STATE_CHANGED", authStatus: 'unlinked' });
                        } catch (e) {}
                    });
                });
                return;
            }

            // Check if extension was explicitly unlinked / signed out
            const extState = await new Promise((resolve) => {
                chrome.storage.local.get(['hify_auth_status', 'hify_explicit_signout'], (data) => resolve(data || {}));
            }).catch(() => ({}));

            if ((extState.hify_auth_status === 'unlinked' || extState.hify_explicit_signout) && !checkIsFromExtension()) {
                return;
            }

            // 1. Try reading IndexedDB first (most reliable, holds stsTokenManager.refreshToken)
            const idbData = await extractFromIndexedDB().catch(() => null);
            if (idbData && idbData.token && idbData.email) {
                handleTokenHandoff(idbData);
                return;
            }

            // 2. Fallback to localStorage
            const email = typeof localStorage !== 'undefined' ? localStorage.getItem('hify_user_email') : null;
            const uid = typeof localStorage !== 'undefined' ? localStorage.getItem('hify_user_uid') : null;

            if (email) {
                if (email !== lastEmail || uid !== lastUid) {
                    lastEmail = email;
                    lastUid = uid;
                    lastStatus = null;

                    chrome.storage.local.set({ 
                        hify_user_email: email, 
                        hify_user_uid: uid || '',
                        hify_portal_origin: targetOrigin
                    }, () => {
                        try {
                            chrome.runtime?.sendMessage?.({ action: "AUTH_STATE_CHANGED", email, uid: uid || '' });
                        } catch (e) {}
                    });
                }
            }
        } catch (e) {
            // Ignore cross-origin or storage access limits
        }
    }

    // Initial check and periodic polling if from_extension=1
    syncSession();
    syncPortalStrategies();
    if (checkIsFromExtension()) {
        const extPollTimer = setInterval(() => {
            syncSession();
        }, 500);
        setTimeout(() => clearInterval(extPollTimer), 60000); // Poll up to 60s
    }
    requestToken();

    // Check on storage change and custom auth events
    window.addEventListener('storage', syncSession);
    window.addEventListener('hify_auth_changed', (e) => {
        if (e?.detail?.action === 'logout') {
            lastEmail = null;
            lastUid = null;
            lastStatus = 'unlinked';
            if (isContextAlive() && chrome.storage?.local) {
                chrome.storage.local.remove(['hify_auth_token', 'hify_user_email', 'hify_user_uid'], () => {
                    chrome.storage.local.set({ hify_auth_status: 'unlinked', hify_portal_origin: targetOrigin }, () => {
                        try {
                            chrome.runtime?.sendMessage?.({ action: "AUTH_STATE_CHANGED", authStatus: 'unlinked' });
                        } catch (err) {}
                    });
                });
            }
        } else {
            syncSession();
            requestToken();
        }
    });
    window.addEventListener('message', handleMessage);
})();
