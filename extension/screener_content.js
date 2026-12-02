/**
 * HIFY Screener Enhancer & Pro Highlighter
 * Features:
 * 1. Smart Auto-Consolidated & Staleness Engine (Auto-switches to Standalone if consolidated is >= 3 yrs outdated, e.g. COLPAL 2010)
 * 2. 1-Click Open in TradingView Chart
 * 3. In-page Action Toolbar (TradingView + HIFY ON/OFF Toggle + Standalone/Consolidated Switch)
 * 4. Ratio & YoY Financial Growth Highlighting (Zero-flicker architecture)
 * 5. Interactive Fundamentals & Shareholding Charts Modal
 */
(function () {
    'use strict';

    // Double-injection guard for instant dynamic injection
    if (window.__hifyScreenerLoaded) {
        if (typeof window.__hifyScreenerRun === 'function') {
            window.__hifyScreenerRun();
        }
        return;
    }
    window.__hifyScreenerLoaded = true;

    // Default Configuration
    const defaults = {
        isEnabled: true,
        autoConsolidated: true,
        pe_max: 70,
        roce_min: 12,
        debt_max: 0.25,
        pledge_max: 5,
        public_max: 30,
        high_red: 10,
        high_yellow: 30,
        sma_dark: 10,
        ath_yellow: 20,
        ath_green: 30
    };

    let chartInstances = {};
    let isUpdatingDOM = false;
    let observer = null;

    // Master Portal Origin from config.js (Single Source of Truth)
    const DEFAULT_PORTAL_ORIGIN = typeof HIFY_PORTAL_URL !== 'undefined' ? HIFY_PORTAL_URL : 'https://www.happy-investing.in';

    function resolvePortalOrigin(origin) {
        let base = typeof HIFY_PORTAL_URL !== 'undefined' && HIFY_PORTAL_URL ? HIFY_PORTAL_URL : origin;
        if (!base || typeof base !== 'string' || base.includes('localhost') || base.includes('127.0.0.1') || base.includes('dev.happy-investing.in') || base.includes('qa.happy-investing.in')) {
            base = DEFAULT_PORTAL_ORIGIN;
        }
        if (base === 'https://happy-investing.in' || base === 'http://happy-investing.in') {
            base = 'https://www.happy-investing.in';
        }
        return base;
    }

    // Small HIFY Brand Logo & TradingView SVG Marks
    const HIFY_LOGO_BASE64 = "data:image/png;base64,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";
    const HIFY_ICON_HTML = `<img src="${HIFY_LOGO_BASE64}" style="width:14px;height:14px;object-fit:contain;vertical-align:middle;display:inline-block;border-radius:2px;" alt="HIFY" />`;
    const TV_ICON_HTML = `<svg width="15" height="11" viewBox="0 0 36 26" fill="currentColor" style="display:inline-block;vertical-align:middle;flex-shrink:0;"><path d="M0 12a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V12zm13-9a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3V3zm13 9a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3V12z"/></svg>`;

    // Robust Extension Context Validator
    function isContextAlive() {
        try {
            return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
        } catch (e) {
            return false;
        }
    }

    // Safe Storage Getter with Fallback to localStorage
    function getStoredConfig(callback) {
        if (!isContextAlive()) {
            if (observer) {
                try { observer.disconnect(); } catch (e) {}
            }
            const localEnabled = localStorage.getItem('hify_is_enabled');
            callback({
                isEnabled: localEnabled !== null ? (localEnabled === 'true') : true,
                autoConsolidated: true,
                ...defaults
            });
            return;
        }

        try {
            chrome.storage.local.get({ isEnabled: true, autoConsolidated: true, ...defaults }, (config) => {
                if (chrome.runtime && chrome.runtime.lastError) {
                    if (observer) {
                        try { observer.disconnect(); } catch (e) {}
                    }
                    return;
                }
                if (config && typeof config.isEnabled !== 'undefined') {
                    localStorage.setItem('hify_is_enabled', config.isEnabled ? 'true' : 'false');
                }
                callback(config || defaults);
            });
        } catch (err) {
            if (observer) {
                try { observer.disconnect(); } catch (e) {}
            }
            const localEnabled = localStorage.getItem('hify_is_enabled');
            callback({
                isEnabled: localEnabled !== null ? (localEnabled === 'true') : true,
                autoConsolidated: true,
                ...defaults
            });
        }
    }

    // Safe Storage Setter
    function setStoredState(data, callback) {
        if (typeof data.isEnabled !== 'undefined') {
            localStorage.setItem('hify_is_enabled', data.isEnabled ? 'true' : 'false');
        }
        if (!isContextAlive()) {
            if (callback) callback();
            return;
        }
        try {
            chrome.storage.local.set(data, () => {
                if (callback) callback();
            });
        } catch (err) {
            if (callback) callback();
        }
    }

    // Extract ticker from current URL (e.g. /company/COLPAL/ -> COLPAL)
    function getScreenerTicker() {
        const match = window.location.pathname.match(/\/company\/([^\/]+)/i);
        return match ? match[1].toUpperCase() : null;
    }

    // Track manual user navigation clicks between Consolidated and Standalone
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (!link || !link.href) return;
        const ticker = getScreenerTicker();
        if (!ticker) return;

        const hrefLower = link.href.toLowerCase();
        if (hrefLower.includes(`/company/${ticker.toLowerCase()}`)) {
            if (hrefLower.includes('/consolidated')) {
                localStorage.setItem(`hify_view_pref_${ticker}`, 'consolidated');
            } else {
                localStorage.setItem(`hify_view_pref_${ticker}`, 'standalone');
            }
        }
    }, true);

    /**
     * 1. SMART AUTO-CONSOLIDATED & STALENESS ENGINE
     * Checks if consolidated data is obsolete (e.g. COLPAL only filed till 2010!)
     */
    function isConsolidatedStale() {
        const sec = document.querySelector('#profit-loss') || document.querySelector('#quarters');
        if (!sec) return { isStale: false, maxYear: 0 };
        const headers = Array.from(sec.querySelectorAll('thead th')).map(th => (th.innerText || th.textContent || '').trim());
        let maxYear = 0;
        headers.forEach(h => {
            const m = h.match(/\b(19\d\d|20\d\d)\b/);
            if (m) {
                const yr = parseInt(m[1], 10);
                if (yr > maxYear) maxYear = yr;
            }
        });
        const currentYear = new Date().getFullYear();
        // If maxYear found and it is >= 3 years old (e.g. 2010 for COLPAL!), mark stale!
        if (maxYear > 0 && (currentYear - maxYear) >= 3) {
            return { isStale: true, maxYear };
        }
        return { isStale: false, maxYear };
    }

    function handleAutoConsolidated(config) {
        if (!config.isEnabled || !config.autoConsolidated) return;

        const ticker = getScreenerTicker();
        if (!ticker) return;

        const path = window.location.pathname.toLowerCase();
        const isConsolidatedPage = path.includes('/consolidated');

        // Check user explicit manual preference for this ticker
        const userPref = localStorage.getItem(`hify_view_pref_${ticker}`);

        // 1. If user explicitly preferred standalone (or marked stale earlier), NEVER redirect to consolidated!
        if (userPref === 'standalone') {
            if (isConsolidatedPage) {
                console.log(`[HIFY Screener] User preference is Standalone for ${ticker}. Switching from consolidated.`);
                window.location.replace(`https://www.screener.in/company/${ticker}/`);
            }
            return;
        }

        // 2. If user explicitly preferred consolidated:
        if (userPref === 'consolidated') {
            if (!isConsolidatedPage) {
                window.location.replace(`https://www.screener.in/company/${ticker}/consolidated/`);
            }
            return;
        }

        // 3. If currently on consolidated page, check if data is stale (e.g. COLPAL 2010!)
        if (isConsolidatedPage) {
            const staleness = isConsolidatedStale();
            if (staleness && staleness.isStale) {
                console.log(`[HIFY Screener] Consolidated data for ${ticker} is STALE (ended in ${staleness.maxYear}). Auto-switching to Standalone.`);
                localStorage.setItem(`hify_view_pref_${ticker}`, 'standalone');
                window.location.replace(`https://www.screener.in/company/${ticker}/`);
            }
            return;
        }

        // 4. Default behavior (neither preference explicitly set):
        // If arrived from consolidated, don't redirect back
        if (document.referrer.includes('/consolidated') && document.referrer.toLowerCase().includes(ticker.toLowerCase())) {
            localStorage.setItem(`hify_view_pref_${ticker}`, 'standalone');
            return;
        }

        // Check loop guard
        const loopKey = `hify_redir_guard_${ticker}`;
        if (sessionStorage.getItem(loopKey)) return;

        // Check if page has a Consolidated link
        const consolidatedLink = document.querySelector('a[href*="/consolidated"]');
        if (consolidatedLink) {
            sessionStorage.setItem(loopKey, 'true');
            console.log(`[HIFY Screener] Defaulting ${ticker} to Consolidated financials...`);
            window.location.replace(`https://www.screener.in/company/${ticker}/consolidated/`);
        }
    }

    /**
     * 2. INJECT ACTION TOOLBAR (TradingView + HIFY Screener ON/OFF Toggle + Standalone/Consolidated Switch)
     * Placed directly to the left of "Export to Excel"
     */
    function findExportToExcelElement() {
        const candidates = Array.from(document.querySelectorAll('button, a, form'));
        for (const el of candidates) {
            const txt = (el.textContent || '').trim().toLowerCase();
            if (txt.includes('export to excel') || txt.includes('export to company excel')) {
                return el.closest('form') || el;
            }
        }
        return document.querySelector('form[action*="/excel/"]') ||
               document.querySelector('a[href*="/excel/"]');
    }

    function injectToolbar(isEnabled, isAuthorized = true, portalUrl = DEFAULT_PORTAL_ORIGIN) {
        if (!document.getElementById('hify-screener-toolbar-css')) {
            const style = document.createElement('style');
            style.id = 'hify-screener-toolbar-css';
            style.textContent = `
                #hify-screener-toolbar {
                    display: inline-flex !important;
                    align-items: center !important;
                    gap: 6px !important;
                    margin-right: 8px !important;
                    vertical-align: middle !important;
                    flex-shrink: 0 !important;
                }
                #hify-screener-toolbar .hify-btn {
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    gap: 5px !important;
                    height: var(--hify-btn-h, 30px) !important;
                    min-height: var(--hify-btn-h, 30px) !important;
                    max-height: var(--hify-btn-h, 30px) !important;
                    padding: var(--hify-btn-p, 5px 11px) !important;
                    font-size: var(--hify-btn-fs, 12px) !important;
                    font-weight: 600 !important;
                    border-radius: var(--hify-btn-r, 4px) !important;
                    line-height: 1 !important;
                    white-space: nowrap !important;
                    flex-shrink: 0 !important;
                    box-sizing: border-box !important;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05) !important;
                    transition: all 0.15s ease !important;
                    font-family: inherit !important;
                    cursor: pointer !important;
                    text-decoration: none !important;
                }
            `;
            document.head.appendChild(style);
        }

        // When not authorized, do not show any toolbar (the activation banner is already shown)
        if (!isAuthorized) {
            document.getElementById('hify-screener-toolbar')?.remove();
            return;
        }

        const ticker = getScreenerTicker();
        if (!ticker) return;

        let toolbar = document.getElementById('hify-screener-toolbar');
        const excelEl = findExportToExcelElement();

        // Dynamically measure native "Export to Excel" button to synchronize exact height and styling
        let targetHeight = '30px';
        let targetRadius = '4px';
        let targetPadding = '5px 11px';
        let targetFontSize = '12px';

        if (excelEl) {
            const actualBtn = excelEl.matches('button, a, input[type="submit"]') ? excelEl : excelEl.querySelector('button, a, input[type="submit"]');
            if (actualBtn) {
                const comp = window.getComputedStyle(actualBtn);
                if (comp.height && comp.height !== '0px' && comp.height !== 'auto') {
                    targetHeight = comp.height;
                }
                if (comp.borderRadius) targetRadius = comp.borderRadius;
                if (comp.padding && comp.padding !== '0px') targetPadding = comp.padding;
                if (comp.fontSize) targetFontSize = comp.fontSize;
            }
        }

        if (!toolbar) {
            toolbar = document.createElement('div');
            toolbar.id = 'hify-screener-toolbar';
            if (excelEl && excelEl.parentElement) {
                excelEl.parentElement.insertBefore(toolbar, excelEl);
            } else {
                const fallback = document.querySelector('.company-links') || 
                                 document.querySelector('.company-info') || 
                                 document.querySelector('#top-ratios');
                if (fallback && fallback.parentElement) {
                    fallback.parentElement.insertBefore(toolbar, fallback);
                } else if (document.body) {
                    document.body.insertBefore(toolbar, document.body.firstChild);
                }
            }
        }

        // Apply synchronized dimensional variables
        toolbar.style.setProperty('--hify-btn-h', targetHeight);
        toolbar.style.setProperty('--hify-btn-r', targetRadius);
        toolbar.style.setProperty('--hify-btn-p', targetPadding);
        toolbar.style.setProperty('--hify-btn-fs', targetFontSize);

        // Pro User: Remove temporary elements if any
        document.getElementById('hify-screener-reviewer-toolbar-btn')?.remove();

        // Handle authorized Pro user: Show TradingView, Toggle, and Consolidated switcher
        // 1. TradingView Button
        let tvBtn = document.getElementById('hify-tv-launch-btn');
        if (!tvBtn) {
            tvBtn = document.createElement('a');
            tvBtn.id = 'hify-tv-launch-btn';
            tvBtn.href = `https://in.tradingview.com/chart/?symbol=NSE:${ticker}`;
            tvBtn.target = '_blank';
            tvBtn.rel = 'noopener noreferrer';
            tvBtn.title = `Open ${ticker} in TradingView Chart`;
            tvBtn.className = 'button button-secondary hify-btn';
            tvBtn.style.color = '#8E6C20';
            tvBtn.style.backgroundColor = 'var(--button-background, #ffffff)';
            tvBtn.style.border = '1px solid #C8A951';
            tvBtn.innerHTML = `${TV_ICON_HTML} TradingView ↗`;
            tvBtn.onmouseover = () => { tvBtn.style.background = '#C8A951'; tvBtn.style.color = '#18181B'; };
            tvBtn.onmouseout = () => { tvBtn.style.background = '#FFFFFF'; tvBtn.style.color = '#8E6C20'; };
            const firstChild = toolbar.firstChild;
            if (firstChild) toolbar.insertBefore(tvBtn, firstChild);
            else toolbar.appendChild(tvBtn);
        } else {
            tvBtn.innerHTML = `${TV_ICON_HTML} TradingView ↗`;
        }

        // 2. HIFY Screener ON/OFF Toggle Button
        let toggleBtn = document.getElementById('hify-screener-toggle-btn');
        if (!toggleBtn) {
            toggleBtn = document.createElement('button');
            toggleBtn.id = 'hify-screener-toggle-btn';
            toggleBtn.type = 'button';
            toggleBtn.className = 'button button-secondary hify-btn';
            toolbar.appendChild(toggleBtn);
        }
        updateToggleBtnStyle(toggleBtn, isEnabled, true);

        toggleBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            getStoredConfig((st) => {
                const newState = !st.isEnabled;
                setStoredState({ isEnabled: newState }, () => {
                    updateToggleBtnStyle(toggleBtn, newState, true);
                    if (newState) {
                        applyAllHighlights(st);
                        injectVizButtons();
                    } else {
                        removeHighlightsAndViz();
                    }
                });
            });
        };

        // 3. Consolidated / Standalone Quick Switcher
        const isConsolidated = window.location.pathname.toLowerCase().includes('/consolidated');
        let viewBtn = document.getElementById('hify-view-switch-btn');
        if (!viewBtn) {
            viewBtn = document.createElement('button');
            viewBtn.id = 'hify-view-switch-btn';
            viewBtn.type = 'button';
            viewBtn.title = isConsolidated ? 'Switch to Standalone view (remembers preference)' : 'Switch to Consolidated view';
            viewBtn.className = 'button button-secondary hify-btn';
            viewBtn.style.color = 'var(--ink-700, #495057)';
            viewBtn.style.backgroundColor = 'var(--button-background, #ffffff)';
            viewBtn.style.border = '1px solid var(--button-border, #ced4da)';
            viewBtn.innerHTML = isConsolidated ? `<span>📄</span> Standalone` : `<span>📑</span> Consolidated`;
            viewBtn.onmouseover = () => { viewBtn.style.background = 'var(--page-base, #f1f5f9)'; };
            viewBtn.onmouseout = () => { viewBtn.style.background = 'var(--button-background, #ffffff)'; };

            viewBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isConsolidated) {
                    localStorage.setItem(`hify_view_pref_${ticker}`, 'standalone');
                    window.location.href = `https://www.screener.in/company/${ticker}/`;
                } else {
                    localStorage.setItem(`hify_view_pref_${ticker}`, 'consolidated');
                    window.location.href = `https://www.screener.in/company/${ticker}/consolidated/`;
                }
            };
            toolbar.appendChild(viewBtn);
        } else {
            viewBtn.title = isConsolidated ? 'Switch to Standalone view (remembers preference)' : 'Switch to Consolidated view';
            viewBtn.innerHTML = isConsolidated ? `<span>📄</span> Standalone` : `<span>📑</span> Consolidated`;
        }
    }

    function updateToggleBtnStyle(btn, isEnabled) {
        if (!btn) return;
        if (isEnabled) {
            btn.style.color = '#089981';
            btn.style.backgroundColor = '#e6f7f2';
            btn.style.border = '1px solid #089981';
            btn.innerHTML = `${HIFY_ICON_HTML} HIFY: <b>ON</b>`;
            btn.title = 'HIFY Screener Highlighter is ON. Click to toggle OFF.';
        } else {
            btn.style.color = '#dc3545';
            btn.style.backgroundColor = '#fff5f5';
            btn.style.border = '1px solid #dc3545';
            btn.innerHTML = `${HIFY_ICON_HTML} HIFY: <b>OFF</b>`;
            btn.title = 'HIFY Screener Highlighter is OFF. Click to toggle ON.';
        }
    }

    /**
     * 3. RATIO HIGHLIGHTER ENGINE (ZERO FLICKER)
     */
    function applyAllHighlights(cfg) {
        const topTiles = document.querySelectorAll('#top-ratios li');
        let stockPE = null, cmp = null;

        topTiles.forEach(li => {
            const name = li.querySelector('.name')?.innerText.toLowerCase() || "";
            const val = parseFloat(li.querySelector('.value')?.innerText.replace(/,/g, ''));
            if (!isNaN(val)) {
                if (name.includes("stock p/e") || name === "p/e") stockPE = val;
                if (name.includes("current price") || name === "cmp") cmp = val;
            }
        });

        topTiles.forEach(li => {
            const nameNode = li.querySelector('.name'), valNode = li.querySelector('.value');
            if (!nameNode || !valNode) return;
            const name = nameNode.innerText.toLowerCase().trim();
            const val = parseFloat(valNode.innerText.replace(/,/g, '').replace(/%/g, ''));
            if (isNaN(val)) return;

            let bg = "", txt = "black";

            if (name === "stock p/e" || name === "p/e") {
                bg = val > cfg.pe_max ? "#ffcccc" : "#d1ffd1";
            } else if (name.includes("pe") && (
                name.includes("3y") || name.includes("3 yr") || name.includes("3-yr") || name.includes("3 years") ||
                name.includes("5y") || name.includes("5 yr") || name.includes("5-yr") || name.includes("5 years") ||
                name.includes("10y") || name.includes("10 yr") || name.includes("10-yr") || name.includes("10 years")
            )) {
                bg = (stockPE && val > stockPE) ? "#d1ffd1" : "#ffcccc";
            } else if (name === "book value") {
                bg = (cmp && val < cmp) ? "#d1ffd1" : "";
            } else if (name === "roce" || name === "roe") {
                bg = val < cfg.roce_min ? "#ffcccc" : "#d1ffd1";
            } else if (name.includes("52w high")) {
                const drop = Math.abs(val);
                if (drop < cfg.high_red) bg = "#ffcccc";
                else if (drop < cfg.high_yellow) bg = "#fff3cd";
                else bg = "#d1ffd1";
            } else if (name.includes("debt to equity")) {
                bg = val < cfg.debt_max ? "#d1ffd1" : "#ffcccc";
            } else if (name.includes("200sma") || name.includes("200 sma") || name.includes("200 dma") || name.includes("200 day") || name.includes("down from 200")) {
                // Match the other ratio green and color palette (soft pastel green/yellow/red, black text)
                if (val >= cfg.sma_dark) {
                    bg = "#d1ffd1";
                    txt = "black";
                } else if (val >= 0) {
                    bg = "#fff3cd";
                    txt = "black";
                } else {
                    bg = "#ffcccc";
                    txt = "black";
                }
            } else if (name.includes("ath")) {
                const drop = Math.abs(val);
                bg = drop > cfg.ath_green ? "#d1ffd1" : (drop > cfg.ath_yellow ? "#fff3cd" : "");
            } else if (name.includes("pledge")) {
                bg = val < cfg.pledge_max ? "#d1ffd1" : "#ffcccc";
            } else if (name.includes("public holding")) {
                bg = val < cfg.public_max ? "#d1ffd1" : "#fff3cd";
            }

            if (bg) {
                if (li.style.backgroundColor !== bg) li.style.setProperty("background-color", bg, "important");
                if (li.style.color !== txt) li.style.setProperty("color", txt, "important");
                li.style.setProperty("font-weight", "bold", "important");
                li.style.setProperty("border-radius", "4px", "important");
            }
        });

        ["#quarters", "#profit-loss", "#balance-sheet"].forEach(id => highlightTables(id));
        highlightPeers();
        highlightShareholding();
        scheduleScreenerMetricsSync();
    }

    /**
     * HIFY Screener DOM Bridge for TradingView Extension
     * Extracts Screener-specific fields (Promoter Pledge %, Public Shareholding %, 5Y/10Y Median PE, 10Y Peak Sales & PAT)
     * and persists them in chrome.storage.local for zero-latency live access in TradingView.
     */
    let syncMetricsDebounceTimer = null;
    function scheduleScreenerMetricsSync() {
        if (syncMetricsDebounceTimer) clearTimeout(syncMetricsDebounceTimer);
        syncMetricsDebounceTimer = setTimeout(syncScreenerMetricsToStorage, 350);
    }

    function syncScreenerMetricsToStorage() {
        const ticker = getScreenerTicker();
        if (!ticker) return;

        let promoterPledge = null;
        let publicHolding = null;
        let peMedian3Y = null;
        let peMedian5Y = null;
        let peMedian10Y = null;
        let roce = null;
        let roe = null;
        let debtToEquity = null;
        let netDebtToEquity = null;
        let downFrom52wHigh = null;
        let downFrom200Sma = null;
        let downFromAth = null;
        let bookValue = null;
        let priceToBook = null;
        let pegRatio = null;
        let dividendYield = null;
        let eps = null;
        let marketCap = null;
        let netProfit = null;

        // 1. From #top-ratios
        const topTiles = document.querySelectorAll('#top-ratios li');
        topTiles.forEach(li => {
            const nameNode = li.querySelector('.name'), valNode = li.querySelector('.value');
            if (!nameNode || !valNode) return;
            const name = nameNode.innerText.toLowerCase().trim();
            const rawVal = valNode.innerText.replace(/,/g, '').replace(/%/g, '').trim();
            const val = parseFloat(rawVal);
            if (isNaN(val)) return;

            if (name.includes('pledge')) {
                promoterPledge = val;
            } else if (name.includes('public holding') || name.includes('public shareholding') || (name.includes('public') && name.includes('%'))) {
                publicHolding = val;
            } else if ((name.includes('3y') || name.includes('3 yr') || name.includes('3-yr')) && name.includes('pe')) {
                peMedian3Y = val;
            } else if ((name.includes('5y') || name.includes('5 yr') || name.includes('5-yr')) && name.includes('pe')) {
                peMedian5Y = val;
            } else if ((name.includes('10y') || name.includes('10 yr') || name.includes('10-yr')) && name.includes('pe')) {
                peMedian10Y = val;
            } else if (name.includes('median pe') || name.includes('median p/e')) {
                if (peMedian5Y === null) peMedian5Y = val;
            } else if (name === 'roce') {
                roce = val;
            } else if (name === 'roe') {
                roe = val;
            } else if (name.includes('net debt to equity') || name.includes('net d/e')) {
                netDebtToEquity = val;
            } else if (name.includes('debt to equity') || name === 'd/e') {
                debtToEquity = val;
            } else if (name.includes('200sma') || name.includes('200 sma') || name.includes('200 dma') || name.includes('down from 200')) {
                downFrom200Sma = val;
            } else if (name.includes('52w high') || name.includes('52 week high')) {
                downFrom52wHigh = val;
            } else if (name.includes('ath') || name.includes('all time high')) {
                downFromAth = val;
            } else if (name === 'book value') {
                bookValue = val;
            } else if (name.includes('price to book')) {
                priceToBook = val;
            } else if (name.includes('peg')) {
                pegRatio = val;
            } else if (name.includes('dividend yield')) {
                dividendYield = val;
            } else if (name === 'eps') {
                eps = val;
            } else if (name.includes('market cap')) {
                marketCap = val;
            } else if (name.includes('net profit')) {
                netProfit = val;
            }
        });

        // 2. From #shareholding table (latest available quarter)
        if (publicHolding === null) {
            const pubVals = getVals("#shareholding", "Public");
            if (pubVals && pubVals.length > 0) {
                publicHolding = pubVals[pubVals.length - 1];
            }
        }
        if (promoterPledge === null) {
            const pldVals = getVals("#shareholding", "Pledged");
            if (pldVals && pldVals.length > 0) {
                promoterPledge = pldVals[pldVals.length - 1];
            }
        }

        // 3. From #profit-loss table (10-Yr Peak Sales & 10-Yr Peak PAT)
        const salesVals = getVals("#profit-loss", "Sales").filter(v => typeof v === 'number' && !isNaN(v) && v > 0);
        const patVals = getVals("#profit-loss", "Net Profit").filter(v => typeof v === 'number' && !isNaN(v));
        const peakSales10Y = salesVals.length > 0 ? Math.max(...salesVals) : null;
        const latestSales = salesVals.length > 0 ? salesVals[salesVals.length - 1] : null;
        const peakPat10Y = patVals.length > 0 ? Math.max(...patVals) : null;
        const latestPat = patVals.length > 0 ? patVals[patVals.length - 1] : null;

        if (!isContextAlive() || !chrome.storage?.local) return;

        try {
            chrome.storage.local.get(['hify_screener_metrics'], (res) => {
                const metricsMap = (res && res.hify_screener_metrics) ? res.hify_screener_metrics : {};
                const existing = metricsMap[ticker] || {};
                metricsMap[ticker] = {
                    ...existing,
                    ticker,
                    promoterPledge: promoterPledge !== null ? promoterPledge : (existing.promoterPledge ?? 0.0),
                    publicHolding: publicHolding !== null ? publicHolding : (existing.publicHolding ?? null),
                    peMedian3Y: peMedian3Y !== null ? peMedian3Y : (existing.peMedian3Y ?? null),
                    peMedian5Y: peMedian5Y !== null ? peMedian5Y : (existing.peMedian5Y ?? null),
                    peMedian10Y: peMedian10Y !== null ? peMedian10Y : (existing.peMedian10Y ?? null),
                    roce: roce !== null ? roce : (existing.roce ?? null),
                    roe: roe !== null ? roe : (existing.roe ?? null),
                    debtToEquity: debtToEquity !== null ? debtToEquity : (existing.debtToEquity ?? null),
                    netDebtToEquity: netDebtToEquity !== null ? netDebtToEquity : (existing.netDebtToEquity ?? null),
                    downFrom200Sma: downFrom200Sma !== null ? downFrom200Sma : (existing.downFrom200Sma ?? null),
                    downFrom52wHigh: downFrom52wHigh !== null ? downFrom52wHigh : (existing.downFrom52wHigh ?? null),
                    downFromAth: downFromAth !== null ? downFromAth : (existing.downFromAth ?? null),
                    bookValue: bookValue !== null ? bookValue : (existing.bookValue ?? null),
                    priceToBook: priceToBook !== null ? priceToBook : (existing.priceToBook ?? null),
                    pegRatio: pegRatio !== null ? pegRatio : (existing.pegRatio ?? null),
                    dividendYield: dividendYield !== null ? dividendYield : (existing.dividendYield ?? null),
                    eps: eps !== null ? eps : (existing.eps ?? null),
                    marketCap: marketCap !== null ? marketCap : (existing.marketCap ?? null),
                    netProfit: netProfit !== null ? netProfit : (existing.netProfit ?? null),
                    peakSales10Y: peakSales10Y !== null ? peakSales10Y : (existing.peakSales10Y ?? null),
                    latestSales: latestSales !== null ? latestSales : (existing.latestSales ?? null),
                    peakPat10Y: peakPat10Y !== null ? peakPat10Y : (existing.peakPat10Y ?? null),
                    latestPat: latestPat !== null ? latestPat : (existing.latestPat ?? null),
                    updatedAt: Date.now()
                };
                chrome.storage.local.set({ hify_screener_metrics: metricsMap }, () => {
                    console.log('[HIFY Screener Bridge] Local metrics synced to chrome.storage.local for:', ticker, metricsMap[ticker]);
                });
            });
        } catch (err) {
            console.warn('[HIFY Screener Bridge] Sync error:', err);
        }
    }

    function isMedianIncomeRow(name) {
        const n = name.toLowerCase();
        return n.includes("other income") || 
               n.includes("exceptional") || 
               n.includes("normal income");
    }

    function isExpenseRow(name) {
        const n = name.toLowerCase();
        if (isMedianIncomeRow(n)) return false;
        if (n.includes("profit") || n.includes("sales") || n.includes("revenue") || 
            n.includes("margin") || n.includes("opm") || n.includes("income") || 
            n.includes("eps") || n.includes("tax") || n.includes("dividend")) {
            return false;
        }
        return n.includes("expense") || n.includes("material") || n.includes("cost") || 
               n.includes("power") || n.includes("fuel") || n.includes("freight") || 
               n.includes("employee") || n.includes("manufacturing");
    }

    function isReverseRow(name) {
        const n = name.toLowerCase();
        if (isMedianIncomeRow(n)) return false;
        // Guard against positive parameters where increase is good:
        if (n.includes("profit") || n.includes("sales") || n.includes("revenue") || 
            n.includes("opm") || n.includes("income") || n.includes("eps") || 
            n.includes("growth") || n.includes("dividend") || n.includes("margin")) {
            return false;
        }
        // Negative impact if increased:
        // Expenses, Interest, Depreciation, Tax, Borrowings/Debt
        if (isExpenseRow(n) || n.includes("depreciation") || n.includes("interest") || 
            n.includes("tax") || n.includes("borrowing") || n.includes("debt")) {
            return true;
        }
        return false;
    }

    function highlightTables(secId) {
        const sec = document.querySelector(secId);
        if (!sec) return;
        const table = sec.querySelector("table.data-table");
        if (!table) return;
        const headers = Array.from(table.querySelectorAll("thead th")).map(th => (th.innerText || th.textContent || '').trim());
        const rows = table.querySelectorAll("tbody tr");

        // 0. Extract Sales / Revenue baseline mapping (colIdx -> salesValue)
        const salesMap = {};
        rows.forEach(row => {
            const firstCell = row.querySelector("td.text, td:first-child");
            if (!firstCell) return;
            const rName = (firstCell.innerText || "").trim().toLowerCase();
            if ((rName.startsWith("sales") || rName.startsWith("revenue")) && !rName.includes("growth")) {
                const cells = Array.from(row.querySelectorAll("td"));
                cells.forEach((cell, idx) => {
                    if (idx === 0) return;
                    const val = parseFloat(cell.innerText.replace(/,/g, "").replace(/%/g, ""));
                    if (!isNaN(val) && val > 0) {
                        salesMap[idx] = val;
                    }
                });
            }
        });

        rows.forEach(row => {
            const firstCell = row.querySelector("td.text, td:first-child");
            if (!firstCell) return;
            const rowName = (firstCell.innerText || "").trim().toLowerCase();
            const cells = Array.from(row.querySelectorAll("td"));

            // 1. OTHER INCOME, EXCEPTIONAL INCOME & NORMAL INCOME ENGINE (Option B: Statistical Quartiles & Outlier Fences)
            if (isMedianIncomeRow(rowName)) {
                let validCells = [];
                cells.forEach((cell, idx) => {
                    if (idx === 0) return;
                    const val = parseFloat(cell.innerText.replace(/,/g, "").replace(/%/g, ""));
                    if (!isNaN(val)) {
                        validCells.push({ cell, val, idx });
                    }
                });

                if (validCells.length < 4) return;

                const isExceptional = rowName.includes("exceptional");
                const sortedVals = validCells.map(v => v.val).sort((a, b) => a - b);
                const n = sortedVals.length;
                const q1 = sortedVals[Math.floor(n * 0.25)];
                const med = sortedVals[Math.floor(n * 0.5)];
                const q3 = sortedVals[Math.floor(n * 0.75)];
                const iqr = Math.max(q3 - q1, Math.abs(med) * 0.2, 2);

                if (isExceptional) {
                    // Exceptional Items:
                    // Baseline is around 0; non-zero items indicate extraordinary shocks/gains.
                    const nonZeroAbs = sortedVals.map(x => Math.abs(x)).filter(x => x > 0).sort((a, b) => a - b);
                    const medianNonZero = nonZeroAbs.length > 0 ? nonZeroAbs[Math.floor(nonZeroAbs.length / 2)] : 1;
                    const lightThreshold = Math.max(4, medianNonZero * 1.2);
                    const darkPosThreshold = Math.max(15, medianNonZero * 3.0);
                    const darkNegThreshold = -Math.max(10, medianNonZero * 2.5);

                    validCells.forEach(({ cell, val }) => {
                        if (val <= darkNegThreshold || val >= darkPosThreshold) {
                            cell.style.setProperty("background-color", "#fdd835", "important");
                            cell.style.setProperty("color", "#18181b", "important");
                            cell.style.setProperty("font-weight", "bold", "important");
                            cell.style.setProperty("border-radius", "3px", "important");
                            cell.title = `Exceptional Outlier: ${val} (Extreme Shock)`;
                        } else if (Math.abs(val) >= lightThreshold) {
                            cell.style.setProperty("background-color", "#fff9c4", "important");
                            cell.style.setProperty("color", "#18181b", "important");
                            cell.style.setProperty("border-radius", "3px", "important");
                            cell.title = `Exceptional Item: ${val} (Watch Out)`;
                        }
                    });
                } else {
                    // Other Income & Normal Other Income:
                    const min = sortedVals[0];
                    const max = sortedVals[n - 1];
                    if (max - min < 3) return; // Flat row guard

                    const lightHigh = med + 0.18 * iqr;
                    const darkHigh = q3 + 0.2 * iqr;
                    const darkLow = q1 - 0.5 * iqr;
                    const lightLow = q1 - 0.2 * iqr;

                    validCells.forEach(({ cell, val }) => {
                        if (val >= darkHigh || (val <= darkLow && darkLow < 0)) {
                            cell.style.setProperty("background-color", "#fdd835", "important");
                            cell.style.setProperty("color", "#18181b", "important");
                            cell.style.setProperty("font-weight", "bold", "important");
                            cell.style.setProperty("border-radius", "3px", "important");
                            cell.title = `Other Income Spike: ${val} (Extreme Spike vs Med: ${med.toFixed(1)})`;
                        } else if (val >= lightHigh || (val <= lightLow && lightLow < 0)) {
                            cell.style.setProperty("background-color", "#fff9c4", "important");
                            cell.style.setProperty("color", "#18181b", "important");
                            cell.style.setProperty("border-radius", "3px", "important");
                            cell.title = `Other Income Elevated: ${val} (Above Med: ${med.toFixed(1)})`;
                        }
                    });
                }
                return;
            }

            // 2. EXPENSE AS % OF SALES ENGINE & STANDARD/REVERSE ROWS
            const isExpense = isExpenseRow(rowName);
            const isReverse = isReverseRow(rowName);
            let rowVals = [];

            cells.forEach((cell, idx) => {
                if (idx === 0) return;
                const val = parseFloat(cell.innerText.replace(/,/g, "").replace(/%/g, ""));
                if (isNaN(val)) return;

                // Determine ratio (for expense: (val / sales) * 100, else val)
                const sales = salesMap[idx];
                const ratio = (isExpense && sales && sales > 0) ? (val / sales) * 100 : val;
                rowVals.push({ cell, val, ratio, idx });

                // Find previous period for YoY / QoQ comparison
                let prevIdx = -1;
                const dateMatch = headers[idx]?.match(/([A-Z][a-z]{2}) (\d{4})/);
                if (dateMatch) {
                    const prevH = `${dateMatch[1]} ${parseInt(dateMatch[2]) - 1}`;
                    prevIdx = headers.indexOf(prevH);
                } else {
                    const yrMatch = headers[idx]?.match(/\b(19\d\d|20\d\d)\b/);
                    if (yrMatch) {
                        const prevYr = `${parseInt(yrMatch[1]) - 1}`;
                        prevIdx = headers.findIndex(h => h.includes(prevYr));
                    }
                }
                if (prevIdx === -1 && idx > 1) {
                    prevIdx = idx - 1;
                }

                if (prevIdx !== -1 && cells[prevIdx]) {
                    const pVal = parseFloat(cells[prevIdx].innerText.replace(/,/g, "").replace(/%/g, ""));
                    if (!isNaN(pVal)) {
                        if (isExpense) {
                            // User Rule for Expense:
                            // Calculate % of expense in sales.
                            // When increasing -> mark red (#ffcccc)
                            // When decreasing -> mark yellow (#fff9c4)
                            const pSales = salesMap[prevIdx];
                            const pRatio = (pSales && pSales > 0) ? (pVal / pSales) * 100 : pVal;

                            if (ratio > pRatio) {
                                cell.style.setProperty("background-color", "#ffcccc", "important");
                                cell.style.setProperty("color", "#18181b", "important");
                            } else if (ratio < pRatio) {
                                cell.style.setProperty("background-color", "#fff9c4", "important");
                                cell.style.setProperty("color", "#18181b", "important");
                            }
                            if (sales && sales > 0) {
                                cell.title = `Expense: ${ratio.toFixed(1)}% of Sales (Prev: ${pRatio.toFixed(1)}%)`;
                            }
                        } else if (isReverse) {
                            // Reverse logic for Interest, Depreciation, Tax, Borrowings:
                            // If increases -> light red (#ffcccc)
                            // If decreases -> light green (#d1ffd1)
                            if (val > pVal) {
                                cell.style.setProperty("background-color", "#ffcccc", "important");
                                cell.style.setProperty("color", "#18181b", "important");
                            } else if (val < pVal) {
                                cell.style.setProperty("background-color", "#d1ffd1", "important");
                                cell.style.setProperty("color", "#18181b", "important");
                            }
                        } else {
                            // Standard positive parameters (Sales, Operating Profit, Net Profit, EPS, etc.):
                            // If increases -> light green (#d1ffd1)
                            if (val > pVal) {
                                cell.style.setProperty("background-color", "#d1ffd1", "important");
                                cell.style.setProperty("color", "#18181b", "important");
                            }
                        }
                    }
                }
            });

            if (rowVals.length > 0) {
                if (isExpense) {
                    // User Rule:
                    // "keep highest % of expense as dark red and lowest % of expense is green"
                    const max = rowVals.reduce((p, c) => (p.ratio > c.ratio) ? p : c);
                    max.cell.style.setProperty("background-color", "#dc3545", "important");
                    max.cell.style.setProperty("color", "#ffffff", "important");
                    max.cell.style.setProperty("font-weight", "bold", "important");

                    const min = rowVals.reduce((p, c) => (p.ratio < c.ratio) ? p : c);
                    if (min !== max) {
                        min.cell.style.setProperty("background-color", "#28a745", "important");
                        min.cell.style.setProperty("color", "#ffffff", "important");
                        min.cell.style.setProperty("font-weight", "bold", "important");
                    }
                } else if (isReverse) {
                    // Lowest expense / interest / tax is best -> dark green (#28a745, white text)
                    const min = rowVals.reduce((p, c) => (p.val < c.val) ? p : c);
                    min.cell.style.setProperty("background-color", "#28a745", "important");
                    min.cell.style.setProperty("color", "#ffffff", "important");
                    min.cell.style.setProperty("font-weight", "bold", "important");

                    // Highest expense is worst -> dark red (#dc3545, white text)
                    const max = rowVals.reduce((p, c) => (p.val > c.val) ? p : c);
                    if (max !== min) {
                        max.cell.style.setProperty("background-color", "#dc3545", "important");
                        max.cell.style.setProperty("color", "#ffffff", "important");
                        max.cell.style.setProperty("font-weight", "bold", "important");
                    }
                } else {
                    // Standard increasing parameters: highest value is dark green (#28a745, white text)
                    const max = rowVals.reduce((p, c) => (p.val > c.val) ? p : c);
                    max.cell.style.setProperty("background-color", "#28a745", "important");
                    max.cell.style.setProperty("color", "#ffffff", "important");
                    max.cell.style.setProperty("font-weight", "bold", "important");
                }
            }
        });
    }

    function highlightShareholding() {
        const sec = document.querySelector("#shareholding");
        if (!sec) return;
        const table = sec.querySelector("table.data-table");
        if (!table) return;
        const rows = table.querySelectorAll("tbody tr");

        rows.forEach(row => {
            const firstCell = row.querySelector("td.text, td:first-child");
            if (!firstCell) return;
            const rowName = (firstCell.innerText || "").trim().toLowerCase();
            if (rowName.includes("no. of shareholder") || rowName.includes("total")) return;

            const isPublic = rowName.includes("public");
            const isShareholder = isPublic || 
                                  rowName.includes("promoter") || 
                                  rowName.includes("fii") || 
                                  rowName.includes("dii") || 
                                  rowName.includes("govt") || 
                                  rowName.includes("government") || 
                                  rowName.includes("other");
            if (!isShareholder) return;

            const cells = Array.from(row.querySelectorAll("td"));
            let rowVals = [];
            for (let i = 1; i < cells.length; i++) {
                const cell = cells[i];
                const val = parseFloat(cell.innerText.replace(/,/g, "").replace(/%/g, ""));
                if (!isNaN(val)) {
                    rowVals.push({ cell, val, idx: i });
                }
            }
            if (rowVals.length === 0) return;

            // QoQ sequential comparison: compare each quarter with the preceding quarter
            for (let k = 1; k < rowVals.length; k++) {
                const prev = rowVals[k - 1];
                const curr = rowVals[k];

                if (isPublic) {
                    // Lower public holding is good:
                    // Decreased holding -> subtle green (#d1ffd1)
                    // Increased holding -> subtle yellow (#fff3cd)
                    if (curr.val < prev.val) {
                        curr.cell.style.setProperty("background-color", "#d1ffd1", "important");
                        curr.cell.style.setProperty("color", "#18181b", "important");
                    } else if (curr.val > prev.val) {
                        curr.cell.style.setProperty("background-color", "#fff3cd", "important");
                        curr.cell.style.setProperty("color", "#18181b", "important");
                    }
                } else {
                    // Promoters, FIIs, DIIs, etc.:
                    // Increased holding -> subtle green (#d1ffd1)
                    // Decreased holding -> subtle yellow (#fff3cd)
                    if (curr.val > prev.val) {
                        curr.cell.style.setProperty("background-color", "#d1ffd1", "important");
                        curr.cell.style.setProperty("color", "#18181b", "important");
                    } else if (curr.val < prev.val) {
                        curr.cell.style.setProperty("background-color", "#fff3cd", "important");
                        curr.cell.style.setProperty("color", "#18181b", "important");
                    }
                }
            }

            // Extrema across the row:
            if (isPublic) {
                // Lowest public holding is best -> dark green (#28a745, white text)
                const min = rowVals.reduce((p, c) => (p.val < c.val) ? p : c);
                min.cell.style.setProperty("background-color", "#28a745", "important");
                min.cell.style.setProperty("color", "#ffffff", "important");
                min.cell.style.setProperty("font-weight", "bold", "important");
            } else {
                // Highest holding for Promoters/FIIs/DIIs is best -> dark green (#28a745, white text)
                const max = rowVals.reduce((p, c) => (p.val > c.val) ? p : c);
                max.cell.style.setProperty("background-color", "#28a745", "important");
                max.cell.style.setProperty("color", "#ffffff", "important");
                max.cell.style.setProperty("font-weight", "bold", "important");
            }
        });
    }

    function highlightPeers() {
        const sec = document.querySelector("#peers");
        if (!sec) return;
        const table = sec.querySelector("table.data-table");
        if (!table) return;
        const rows = Array.from(table.querySelectorAll("tbody tr"));
        const heads = Array.from(table.querySelectorAll("thead th"));
        
        for (let cIdx = 2; cIdx < heads.length; cIdx++) {
            let colData = [];
            let colName = heads[cIdx].innerText.toLowerCase();
            rows.forEach(r => {
                const cell = r.querySelectorAll("td")[cIdx];
                if (cell) {
                    const val = parseFloat(cell.innerText.replace(/,/g, ""));
                    if (!isNaN(val)) colData.push({ cell, val });
                }
            });
            if (colData.length > 0) {
                const isLowBetter = colName.includes("p/e") || colName.includes("debt");
                const best = colData.reduce((p, c) => isLowBetter ? (p.val < c.val ? p : c) : (p.val > c.val ? p : c));
                if (best.cell.style.backgroundColor !== '#28a745') {
                    best.cell.style.setProperty("background-color", "#28a745", "important");
                    best.cell.style.setProperty("color", "#fff", "important");
                }
            }
        }
    }

    /**
     * 4. VISUALIZATION CHARTS & MODAL
     */
    function injectVizButtons() {
        if (typeof Chart === 'undefined') return;
        if (document.getElementById('viz-btn-fund')) return;
        const b1 = createFloatingBtn('viz-btn-fund', '📊', '45%', 'Fundamentals');
        const b2 = createFloatingBtn('viz-btn-shd', '👥', '55%', 'Shareholding');
        b1.onclick = () => openVizModal('fund');
        b2.onclick = () => openVizModal('shd');
        document.body.append(b1, b2);
    }

    function createFloatingBtn(id, icon, top, title) {
        const b = document.createElement('button');
        b.id = id;
        b.title = title;
        b.innerHTML = `<span style="font-size:26px;">${icon}</span>`;
        b.style.cssText = `position:fixed; right:20px; top:${top}; z-index:999999; width:54px; height:54px; border-radius:50%; background:#28a745; color:white; border:2px solid white; cursor:pointer; box-shadow:0 4px 12px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center; transition:transform 0.2s;`;
        b.onmouseover = () => b.style.transform = 'scale(1.08)';
        b.onmouseout = () => b.style.transform = 'scale(1)';
        return b;
    }

    function openVizModal(type) {
        const m = getOrInitModal();
        m.style.display = 'block';
        Object.values(chartInstances).forEach(c => c.destroy());
        chartInstances = {};
        type === 'fund' ? renderFinancialCharts() : renderShareholdingCharts();
    }

    function getOrInitModal() {
        let m = document.getElementById('vizModal');
        if (!m) {
            m = document.createElement('div');
            m.id = 'vizModal';
            m.style.cssText = `display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); width:92%; height:88%; background:white; z-index:1000000; padding:20px; border-radius:12px; box-shadow:0 0 50px rgba(0,0,0,0.5); overflow-y:auto; font-family: sans-serif;`;
            m.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:10px;">
                    <h2 id="vizTitle" style="margin:0; color:#18181B;">⚡ HIFY Nexus Analytics</h2>
                    <button id="vizCloseBtn" style="cursor:pointer; padding:6px 14px; background:#f44336; color:white; border:none; border-radius:4px; font-weight:bold;">CLOSE ✖</button>
                </div>
                <div id="vizGrid" style="display:grid; grid-template-columns: 1fr 1fr; gap:20px; margin-top:20px;">
                    ${[1,2,3,4,5,6].map(i => `<div style="height:250px; border:1px solid #eee; border-radius:6px; padding:10px;"><canvas id="Chart${i}"></canvas></div>`).join('')}
                </div>
            `;
            document.body.appendChild(m);
            document.getElementById('vizCloseBtn').onclick = () => m.style.display = 'none';
        }
        return m;
    }

    function renderFinancialCharts() {
        const ql = getLabels("#quarters"), yl = getLabels("#profit-loss");
        draw('Chart1', 'Q Sales', ql, getVals("#quarters", "Sales"));
        draw('Chart2', 'Q Profit', ql, getVals("#quarters", "Net Profit"));
        draw('Chart3', 'Y Sales', yl, getVals("#profit-loss", "Sales"));
        draw('Chart4', 'Y Profit', yl, getVals("#profit-loss", "Net Profit"));
        document.getElementById('Chart5').parentElement.style.display = 'none';
        document.getElementById('Chart6').parentElement.style.display = 'none';
    }

    function renderShareholdingCharts() {
        const l = getLabels("#shareholding");
        draw('Chart1', 'Promoters %', l, getVals("#shareholding", "Promoters"));
        draw('Chart2', 'FIIs %', l, getVals("#shareholding", "FIIs"));
        draw('Chart3', 'DIIs %', l, getVals("#shareholding", "DIIs"));
        draw('Chart4', 'Public %', l, getVals("#shareholding", "Public"));
        draw('Chart5', 'Govt %', l, getVals("#shareholding", "Government"));
        draw('Chart6', 'Shareholders', l, getVals("#shareholding", "No. of Shareholders"));
        document.getElementById('Chart5').parentElement.style.display = 'block';
        document.getElementById('Chart6').parentElement.style.display = 'block';
    }

    function draw(id, title, labels, data) {
        const canvas = document.getElementById(id);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const colors = data.map((v, i) => (i > 0 && v < data[i-1]) ? '#f23645' : '#089981');
        chartInstances[id] = new Chart(ctx, {
            type: 'bar',
            data: { labels, datasets: [{ label: title, data, backgroundColor: colors }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, title: { display: true, text: title } } }
        });
    }

    function getVals(secId, label) {
        const sec = document.querySelector(secId);
        const row = sec ? Array.from(sec.querySelectorAll('tr')).find(r => r.innerText.includes(label)) : null;
        return row ? Array.from(row.querySelectorAll('td:not(.text)')).map(c => parseFloat(c.innerText.replace(/,/g, '')) || 0) : [];
    }

    function getLabels(secId) {
        const sec = document.querySelector(secId);
        return sec ? Array.from(sec.querySelectorAll('thead th:not(.text)')).map(h => h.innerText.trim()) : [];
    }

    function removeHighlightsAndViz() {
        document.getElementById('viz-btn-fund')?.remove();
        document.getElementById('viz-btn-shd')?.remove();
        document.getElementById('vizModal')?.remove();
        // Remove style highlights ONLY on our targeted tables and top ratios
        document.querySelectorAll('#top-ratios li, #quarters td, #profit-loss td, #balance-sheet td, #peers td, #shareholding td').forEach(el => {
            el.style.removeProperty('background-color');
            el.style.removeProperty('color');
            el.style.removeProperty('font-weight');
            el.style.removeProperty('border-radius');
        });
    }

    function removeUI() {
        document.getElementById('hify-screener-toolbar')?.remove();
        removeHighlightsAndViz();
    }

    async function requestTokenRefreshFromPortal() {
        return new Promise((resolve) => {
            let settled = false;
            const finish = (result) => {
                if (!settled) {
                    settled = true;
                    resolve(result);
                }
            };

            const timer = setTimeout(() => {
                finish({ success: false, error: 'TIMEOUT' });
            }, 4500);

            try {
                if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                    chrome.runtime.sendMessage({ action: 'REQUEST_TOKEN_REFRESH', forceRefresh: true }, (response) => {
                        clearTimeout(timer);
                        if (chrome.runtime.lastError) {
                            finish({ success: false, error: chrome.runtime.lastError.message });
                        } else {
                            finish(response || { success: false, error: 'EMPTY_RESPONSE' });
                        }
                    });
                } else {
                    clearTimeout(timer);
                    finish({ success: false, error: 'CONTEXT_DEAD' });
                }
            } catch (err) {
                clearTimeout(timer);
                finish({ success: false, error: err?.message });
            }
        });
    }

    function checkScreenerAuth(callback, isRetry = false) {
        if (!isContextAlive()) {
            callback(false, DEFAULT_PORTAL_ORIGIN);
            return;
        }
        chrome.storage.local.get(['hify_auth_status', 'hify_user_email', 'hify_portal_origin', 'hify_user_uid', 'hify_auth_token', 'hify_screener_auth_verified_at'], async (data) => {
            const rawOrigin = data?.hify_portal_origin;
            const portalUrl = resolvePortalOrigin(rawOrigin);
            const email = data?.hify_user_email;
            const uid = data?.hify_user_uid;
            const authStatus = data?.hify_auth_status;
            const authToken = data?.hify_auth_token;

            let effectiveAuthStatus = authStatus;
            if (effectiveAuthStatus === 'unlinked' && authToken && email) {
                effectiveAuthStatus = 'verifying';
                try { if (isContextAlive()) chrome.storage.local.set({ hify_auth_status: 'verifying' }); } catch (e) {}
            }

            // 1. If explicitly unlinked or no email, lock down immediately
            if (!email || (effectiveAuthStatus === 'unlinked' && !authToken)) {
                try { if (isContextAlive()) chrome.storage.local.remove(['hify_user_email', 'hify_user_uid', 'hify_auth_token', 'hify_screener_auth_verified_at']); } catch (e) {}
                if (rawOrigin && (rawOrigin.includes('localhost') || rawOrigin.includes('127.0.0.1') || rawOrigin.includes('dev.happy-investing.in') || rawOrigin.includes('qa.happy-investing.in') || rawOrigin !== DEFAULT_PORTAL_ORIGIN)) {
                    try { if (isContextAlive()) chrome.storage.local.set({ hify_portal_origin: DEFAULT_PORTAL_ORIGIN }); } catch (e) {}
                }
                callback(false, portalUrl);
                return;
            }

            // 2. High-Performance Local Cache Check (4-Hour TTL - Eliminates Vercel Quota Storm)
            const SCREENER_CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
            const lastVerified = data?.hify_screener_auth_verified_at || 0;
            const isCacheFresh = (Date.now() - lastVerified) < SCREENER_CACHE_TTL_MS;

            if (effectiveAuthStatus === 'authorized' && authToken && isCacheFresh && !isRetry) {
                const jwt = (typeof parseJwtPayload === 'function') ? parseJwtPayload(authToken) : null;
                const isTokenValid = jwt && (!jwt.exp || (jwt.exp * 1000 > Date.now())) && (!uid || !jwt.sub || jwt.sub === uid);
                if (isTokenValid) {
                    callback(true, portalUrl);
                    return;
                }
            }

            // 3. Server verification (Executed when cache expired, unlinked, or token refreshed)
            try {
                const endpoint = `${portalUrl}/api/extension/hydrate`;
                let effectiveAuthToken = authToken;
                if (effectiveAuthToken) {
                    const jwt = (typeof parseJwtPayload === 'function') ? parseJwtPayload(effectiveAuthToken) : null;
                    if (!jwt || (jwt.exp && jwt.exp * 1000 < Date.now()) || (uid && jwt.sub && jwt.sub !== uid)) {
                        console.warn('[HIFY Screener] Stale or mismatched token in storage. Discarding from request.');
                        effectiveAuthToken = null;
                        try { if (isContextAlive()) chrome.storage.local.remove(['hify_auth_token']); } catch (e) {}
                    }
                }
                const headers = { 'Content-Type': 'application/json' };
                if (effectiveAuthToken && typeof effectiveAuthToken === 'string' && effectiveAuthToken.trim().length > 0) {
                    headers['Authorization'] = `Bearer ${effectiveAuthToken.trim()}`;
                }
                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: headers,
                    body: JSON.stringify({ email, uid: uid || '', deviceId: 'screener_tab', deviceName: 'Screener Tab', portalOrigin: portalUrl })
                });
                const result = await res.json().catch(() => null);

                // Token Refresh & Single Retry Gate (Story 3C)
                const is401Rejection = (res.status === 401) || (result?.error === 'INVALID_TOKEN') || (result?.error === 'AUTHENTICATION_REQUIRED');
                if (is401Rejection && !isRetry) {
                    console.warn('[HIFY Screener] Token rejected (401). Requesting fresh token from portal...');
                    const refreshRes = await requestTokenRefreshFromPortal();
                    if (refreshRes?.success) {
                        console.log('[HIFY Screener] Fresh token received. Retrying auth check once...');
                        return checkScreenerAuth(callback, true);
                    }
                }

                // 200 Success: Verified identity + valid Nexus entitlement
                if (res.ok && result?.success && (result.status === 'active' || result.status === 'trial_active')) {
                    chrome.storage.local.set({ 
                        hify_auth_status: 'authorized', 
                        hify_user_email: email,
                        hify_portal_origin: portalUrl,
                        hify_screener_auth_verified_at: Date.now()
                    });
                    callback(true, portalUrl);
                    return;
                }

                // Auth failure: 401, 403, 404, or known error codes
                const AUTH_ERROR_CODES = new Set([
                    'AUTHENTICATION_REQUIRED',
                    'TRIAL_AVAILABLE',
                    'SUBSCRIPTION_EXPIRED',
                    'NEXUS_ACCESS_REQUIRED',
                    'USER_NOT_FOUND'
                ]);
                const isAuthFailure = (res.status === 401 || res.status === 403 || res.status === 404) ||
                    (result?.error && AUTH_ERROR_CODES.has(result.error));

                if (isAuthFailure) {
                    chrome.storage.local.set({ hify_auth_status: 'locked' });
                    callback(false, portalUrl);
                    return;
                }

                // 503 / Network / Non-auth failure -> Story 2C preservation of last-known-good
                console.warn(`[HIFY Screener] Non-auth failure (HTTP ${res.status}). Preserving last-known-good state.`);
                if (authStatus === 'authorized') {
                    callback(true, portalUrl);
                } else {
                    callback(false, portalUrl);
                }
                return;
            } catch (e) {
                console.warn('[HIFY Screener] Network failure during auth check. Preserving last-known-good state.');
                if (authStatus === 'authorized') {
                    callback(true, portalUrl);
                } else {
                    callback(false, portalUrl);
                }
                return;
            }
        });
    }

    function injectAuthBanner(portalUrl = DEFAULT_PORTAL_ORIGIN) {
        const targetUrl = resolvePortalOrigin(portalUrl);
        const existing = document.getElementById('hify-screener-auth-banner');
        if (existing) {
            const btn = existing.querySelector('a');
            if (btn) btn.href = `${targetUrl}/nexus`;
            return;
        }
        if (!getScreenerTicker()) return;

        const banner = document.createElement('div');
        banner.id = 'hify-screener-auth-banner';
        banner.style.cssText = 'background: #FFFFFF; color: #18181B; padding: 12px 18px; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; border-radius: 8px; margin: 12px 0; border: 1px solid #E4E4E7; box-shadow: 0 4px 16px rgba(0,0,0,0.06); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; z-index: 99999; transition: all 0.3s ease; flex-wrap: wrap; gap: 10px;';
        banner.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <span style="background:#eab308;color:#000;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:900;letter-spacing:0.5px;text-transform:uppercase;">HIFY Nexus Pro</span>
                <span>Sign in or activate your Nexus Pro pass on HIFY to unlock Screener Pro Highlights & visual charts.</span>
            </div>
            <a href="${targetUrl}/nexus" target="_blank" style="background:#C8A951;color:#18181B;border:1px solid #B6933A;padding:6px 14px;border-radius:6px;text-decoration:none;font-size:11px;font-weight:800;text-transform:uppercase;white-space:nowrap;display:inline-block;">Activate Pass ↗</a>
        `;
        const target = document.querySelector('#top-ratios') || 
                       document.querySelector('.company-info') || 
                       document.querySelector('.company-links') || 
                       document.querySelector('nav') || 
                       document.body.firstChild;
        if (target && target.parentNode) {
            target.parentNode.insertBefore(banner, target);
        }
    }

    /**
     * 5. MASTER RUNNER
     */
    function run() {
        if (!isContextAlive()) {
            if (observer) {
                try { observer.disconnect(); } catch (e) {}
            }
            return;
        }
        if (isUpdatingDOM) return;

        checkScreenerAuth((isAuthorized, portalUrl) => {
            getStoredConfig((config) => {
                isUpdatingDOM = true;
                try {
                    if (!isAuthorized) {
                        // Unauthorized: Clean screen, NO colors, NO other buttons, ONLY activate banner
                        removeHighlightsAndViz();
                        document.getElementById('hify-screener-toolbar')?.remove();
                        injectAuthBanner(portalUrl);
                        return;
                    }

                    // Authorized Pro user: Remove banner, show full toolbar
                    const existingBanner = document.getElementById('hify-screener-auth-banner');
                    if (existingBanner) existingBanner.remove();

                    injectToolbar(config.isEnabled, true, portalUrl);

                    if (!config.isEnabled) {
                        removeHighlightsAndViz();
                        return;
                    }

                    handleAutoConsolidated(config);
                    applyAllHighlights(config);
                    injectVizButtons();
                } finally {
                    setTimeout(() => { isUpdatingDOM = false; }, 150);
                }
            });
        });
    }

    window.__hifyScreenerRun = run;

    // Reactive Cross-Tab Listeners
    if (isContextAlive()) {
        try {
            if (chrome.storage?.onChanged) {
                chrome.storage.onChanged.addListener((changes, areaName) => {
                    if (areaName === 'local') {
                        if (changes.hify_auth_status || changes.hify_user_email || changes.isEnabled) {
                            run();
                        }
                    }
                });
            }

            if (chrome.runtime?.onMessage) {
                chrome.runtime.onMessage.addListener((message) => {
                    if (!isContextAlive()) return;
                    if (message.action === "UPDATE_UI" || message.action === "AUTH_STATE_CHANGED") {
                        run();
                    }
                });
            }
        } catch (e) {}
    }

    // Auto-recheck instantly when user switches back to this tab
    window.addEventListener('focus', () => {
        run();
    });

    // Auto-recheck on client-side navigation
    window.addEventListener('popstate', () => {
        setTimeout(run, 200);
    });

    run();

    // Re-run on dynamic DOM mutations (Screener AJAX searches / tabs)
    observer = new MutationObserver(() => {
        if (!isContextAlive()) {
            try { observer.disconnect(); } catch (e) {}
            return;
        }
        if (isUpdatingDOM) return;
        clearTimeout(window.hifyScrTimer);
        window.hifyScrTimer = setTimeout(run, 400);
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
