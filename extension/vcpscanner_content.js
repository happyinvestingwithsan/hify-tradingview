/**
 * =========================================================================================
 * HIFY Nexus Pro - VCP Scanner Financial Visualizer & Pro Highlighter (v1.8.1)
 * =========================================================================================
 * Targets: https://vcpscanner.com/stock/:ticker/*
 * 
 * Features:
 * 1. Split-Table Financials Highlighter with Dynamic Direction Detection:
 *    - Automatically handles the Double Arrow column order reverse button (<path d="m16 3 4 4-4 4"></path>)
 *    - Resolves chronological predecessors by header date/quarter matching (100% immune to forward/reverse layout)
 *    - Full Screener.in Parity: strictly marks positive YoY growth in Light Green without arbitrary percentage gates
 * 2. Quarterly View YoY Matching:
 *    - Compares each quarter to the SAME quarter of the previous year (e.g. Q3'26 vs Q3'25, Q2'26 vs Q2'25)
 * 3. Comprehensive Balance Sheet Intelligence:
 *    - Debt / Borrowings: deleveraging is green, debt spike is red, cleanest balance sheet is dark green, peak leverage is dark red
 *    - Net Debt: negative net debt (Net Cash!) is highlighted green; peak net cash is dark green
 *    - Equity, Assets, Cash: expanding YoY is light green, contraction is blank, ATH peak is dark green
 *    - Working Capital & Liquidity: Current Ratio >= 1.5x green, < 1.0x red; Cash Conversion Cycle reduction is green
 * 4. Expense Ratio Efficiency Engine:
 *    - Pre-computed % of revenue rows: lower is better (efficiency gain is light yellow, drag is light red)
 * 5. Ticker Overview Intelligence (ROIC, 5Y Avg ROIC, ROE, Piotroski Score, Beat Rates)
 * 6. In-Page Action Toolbar (TradingView 1-Click Launch, ON/OFF Toggle, Quick Nav)
 * 7. Fundamental Data Extraction Bridge (Strictly Excludes P/E)
 * =========================================================================================
 */

(function () {
    'use strict';

    if (window.__HIFY_VCPSCANNER_INJECTED__) return;
    window.__HIFY_VCPSCANNER_INJECTED__ = true;

    console.log('[HIFY VCP Scanner] Initializing Highlighter & Visualizer (v1.8.1)...');

    // Master HIFY Color Palette (Parity with Screener Pro)
    const COLORS = {
        lightGreen: '#d1ffd1', // Growth, Margin expansion, Deleveraging
        darkGreen: '#28a745',  // All-Time Peak / ATH / Cleanest Balance Sheet / Strong Piotroski
        lightRed: '#ffcccc',   // Deterioration, Margin compression, Debt expansion
        darkRed: '#dc3545',    // Severe contraction, Peak leverage / worst drag
        lightYellow: '#fff9c4',// Expense efficiency gain (lower % of revenue) / Cost control
        darkYellow: '#fdd835', // Significant shock / Outlier
        textDark: '#0f172a',
        textWhite: '#ffffff',
        gold: '#F59E0B'
    };

    // State
    let isEnabled = true;
    try {
        const stored = localStorage.getItem('hify_vcp_highlighter_enabled');
        if (stored !== null) isEnabled = stored === 'true';
    } catch (e) {}

    let currentTicker = null;
    let observer = null;
    let scanTimeout = null;

    // Check if extension context is valid
    function isContextAlive() {
        try {
            return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
        } catch (e) {
            return false;
        }
    }

    /**
     * Extracts ticker and section info from URL path
     * Example: /stock/amat/financials/quarterly -> { ticker: 'AMAT', tab: 'financials', period: 'quarterly' }
     */
    function parseRoute() {
        const path = window.location.pathname;
        const match = path.match(/^\/stock\/([A-Za-z0-9\.\-]+)(?:\/([^\/]+))?(?:\/([^\/]+))?/);
        if (!match) return null;

        const ticker = match[1].toUpperCase();
        const tab = (match[2] || 'overview').toLowerCase();
        const period = (match[3] || (tab === 'financials' || tab === 'balance-sheet' ? 'annual' : '')).toLowerCase();

        return { ticker, tab, period, path };
    }

    /**
     * Resolves the primary exchange for US ticker (NASDAQ, NYSE, AMEX)
     */
    function resolveExchange(ticker) {
        if (typeof US_STOCKS_MAP !== 'undefined' && US_STOCKS_MAP[ticker]) {
            return US_STOCKS_MAP[ticker];
        }
        try {
            const headerText = document.body.innerText || '';
            if (headerText.includes('NASDAQ')) return 'NASDAQ';
            if (headerText.includes('NYSE')) return 'NYSE';
            if (headerText.includes('AMEX')) return 'AMEX';
        } catch (e) {}
        return 'NASDAQ';
    }

    /**
     * Robust number parser for vcpscanner formats:
     * "$30.84B", "9.23B", "500M", "1000K", "49.4%", "$332.72", "-2.15%", "(123M)", "145.14", "5.47x"
     */
    function parseNum(rawStr) {
        if (!rawStr) return null;
        let s = String(rawStr).trim().split(/[\n\r]+/)[0].trim();
        // Remove currency symbols, commas, percent, multiplier x
        s = s.replace(/[\$,₹,€,£\s%,xX]/g, '').trim();
        if (!s || s === '-' || s === '—' || s === '–' || s === 'N/A' || s === 'n/a' || s === 'None') return null;

        let isNegative = false;
        if (s.startsWith('(') && s.endsWith(')')) {
            isNegative = true;
            s = s.substring(1, s.length - 1).trim();
        } else if (s.startsWith('-')) {
            isNegative = true;
            s = s.substring(1).trim();
        }

        let mult = 1;
        if (/[tT]$/.test(s)) {
            mult = 1e12;
            s = s.slice(0, -1);
        } else if (/[bB]$/.test(s)) {
            mult = 1e9;
            s = s.slice(0, -1);
        } else if (/[mM]$/.test(s)) {
            mult = 1e6;
            s = s.slice(0, -1);
        } else if (/[kK]$/.test(s)) {
            mult = 1e3;
            s = s.slice(0, -1);
        }

        const val = parseFloat(s);
        if (isNaN(val)) return null;
        return (isNegative ? -val : val) * mult;
    }

    /**
     * Line item classification for vcpscanner financial rows
     */
    function categorizeRow(rawName) {
        if (!rawName) return 'OTHER';
        const n = rawName.toLowerCase().replace(/[^a-z0-9&\s\/%]/g, ' ').replace(/\s+/g, ' ').trim();

        // 1. Pre-computed Growth % rows
        if (n.includes('growth %') || n.includes('growth rate')) {
            return 'GROWTH_PCT';
        }

        // 2. Pre-computed Expense % of Revenue (Reverse logic: lower is better)
        if (n.includes('% of revenue') || n.includes('cogs %') || n.includes('opex %') || n.includes('sg&a %') || n.includes('r&d %')) {
            return 'EXPENSE_RATIO';
        }

        // 3. Pre-computed Margins (Higher is better)
        if (n.includes('margin %') || n.includes('gross margin') || n.includes('operating margin') ||
            n.includes('ebitda margin') || n.includes('net margin') || n.includes('pretax margin')) {
            return 'MARGIN';
        }

        // 4. Reverse Cost / Expense Items (Nominal)
        if (n.includes('interest expense') || n.includes('net interest expense') || n.includes('other operating expenses')) {
            return 'REVERSE_EXPENSE';
        }

        // 5. Balance Sheet Debt & Liabilities
        if (n === 'net debt') {
            return 'NET_DEBT';
        }
        if (n.includes('total debt') || n.includes('short term debt') || n.includes('long term debt') || n.includes('capital lease')) {
            return 'DEBT_NOMINAL';
        }
        if (n.includes('debt / equity') || n.includes('debt / ebitda') || n.includes('net debt / ebitda')) {
            return 'DEBT_RATIO';
        }

        // 6. Liquidity & Coverage Ratios
        if (n.includes('current ratio')) {
            return 'CURRENT_RATIO';
        }
        if (n.includes('quick ratio')) {
            return 'QUICK_RATIO';
        }
        if (n.includes('interest coverage')) {
            return 'INTEREST_COVERAGE';
        }
        if (n.includes('cash conversion cycle')) {
            return 'CASH_CONVERSION_CYCLE';
        }

        // 7. Core Top & Bottom Line Growth Metrics (Screener Parity)
        if (n.includes('sales') || n.includes('revenue') || n.includes('gross profit') ||
            n.includes('operating income') || n.includes('ebitda') || n.includes('ebit') ||
            n.includes('pretax income') || n.includes('net income') || n.includes('eps') ||
            n.includes('free cash flow') || n.includes('cash & short term') || n.includes('cash only') ||
            n.includes('total shareholders equity') || n.includes('total equity') || n.includes('book value per share') ||
            n.includes('retained earnings') || n.includes('total assets') || n.includes('property plant') ||
            n.includes('total current assets') || n.includes('total non current assets')) {
            return 'GROWTH_METRIC';
        }

        return 'OTHER';
    }

    /**
     * Builds dynamic Predecessor Mapping for every column by analyzing rendered header text.
     * This handles:
     * - Forward order (Newest-first): e.g. TTM, Oct'25, Oct'24...
     * - Reverse order (Oldest-first): e.g. Oct'96... Oct'24, Oct'25, TTM (when double arrow icon is clicked)
     * - Quarterly YoY: matches Q3'26 with Q3'25 (same quarter of previous year)
     * 
     * Returns an array `priorMap` where `priorMap[colIdx]` is the integer index of the prior column in `valCells`,
     * or `null` if no prior period exists.
     */
    function buildPredecessorMap(headers, isQuarterly) {
        // Headers array: index 0 is "Metric", index 1..N correspond to valCells 0..N-1
        const valCount = headers.length - 1;
        const priorMap = new Array(valCount).fill(null);

        // Map column names to header indexes
        const headerIndexMap = {};
        headers.forEach((h, idx) => {
            headerIndexMap[h.trim()] = idx;
        });

        // 1. QUARTERLY YOY MAPPING (Matches Q{x}'{yy} with Q{x}'{yy-1})
        if (isQuarterly) {
            for (let i = 0; i < valCount; i++) {
                const hName = headers[i + 1].trim();
                const m = hName.match(/Q([1-4])\s*['"]?(\d{2})/i);
                if (m) {
                    const q = m[1];
                    const rawYr = parseInt(m[2], 10);
                    const fullYr = rawYr >= 50 ? 1900 + rawYr : 2000 + rawYr;
                    const prevFullYr = fullYr - 1;
                    const targetStr = `Q${q}'${String(prevFullYr % 100).padStart(2, '0')}`;

                    // Search matching header in headers array
                    const targetHdrIdx = headers.findIndex(h => h.trim().toLowerCase() === targetStr.toLowerCase());
                    if (targetHdrIdx > 0 && targetHdrIdx - 1 < valCount) {
                        priorMap[i] = targetHdrIdx - 1;
                    }
                }
            }
            return priorMap;
        }

        // 2. ANNUAL YOY MAPPING
        // Collect all fiscal year headers formatted like Month'YY (e.g. "Oct'25", "Oct'99")
        // Resolve 4-digit full year so '25 (2025) > '99 (1999)
        const fyHeaders = [];
        for (let idx = 1; idx < headers.length; idx++) {
            const h = headers[idx].trim();
            const m = h.match(/^([A-Za-z]{3})\s*['"]?(\d{2})$/i);
            if (m) {
                const rawYr = parseInt(m[2], 10);
                const fullYear = rawYr >= 50 ? 1900 + rawYr : 2000 + rawYr;
                fyHeaders.push({
                    header: h,
                    month: m[1],
                    rawYr: rawYr,
                    fullYear: fullYear,
                    hdrIdx: idx
                });
            }
        }

        // Sort by fullYear descending to identify latest completed fiscal year for TTM (e.g. 2025 > 1999)
        const sortedFys = [...fyHeaders].sort((a, b) => b.fullYear - a.fullYear);
        const latestFy = sortedFys.length ? sortedFys[0] : null;

        for (let i = 0; i < valCount; i++) {
            const hName = headers[i + 1].trim();

            if (hName.toUpperCase() === 'TTM') {
                // TTM compares to the latest full fiscal year (e.g. Oct'25)
                if (latestFy && latestFy.hdrIdx - 1 < valCount) {
                    priorMap[i] = latestFy.hdrIdx - 1;
                }
            } else {
                const m = hName.match(/^([A-Za-z]{3})\s*['"]?(\d{2})$/i);
                if (m) {
                    const month = m[1];
                    const rawYr = parseInt(m[2], 10);
                    const fullYr = rawYr >= 50 ? 1900 + rawYr : 2000 + rawYr;
                    const prevFullYr = fullYr - 1;
                    const targetStr = `${month}'${String(prevFullYr % 100).padStart(2, '0')}`;

                    const targetHdrIdx = headers.findIndex(h => h.trim().toLowerCase() === targetStr.toLowerCase());
                    if (targetHdrIdx > 0 && targetHdrIdx - 1 < valCount) {
                        priorMap[i] = targetHdrIdx - 1;
                    }
                }
            }
        }

        // Fallback for edge cases without standard Month'YY headers:
        // Detect chronological direction from first two FY columns
        if (fyHeaders.length >= 2) {
            const isNewestFirst = fyHeaders[0].fullYear > fyHeaders[1].fullYear;
            for (let i = 0; i < valCount; i++) {
                if (priorMap[i] === null) {
                    const fallback = isNewestFirst ? i + 1 : i - 1;
                    if (fallback >= 0 && fallback < valCount) {
                        priorMap[i] = fallback;
                    }
                }
            }
        }

        return priorMap;
    }

    /**
     * Injects toolbar CSS styles into document head
     */
    function ensureToolbarStyles() {
        if (document.getElementById('hify-vcp-styles')) return;
        const style = document.createElement('style');
        style.id = 'hify-vcp-styles';
        style.textContent = `
            #hify-vcp-toolbar-container {
                display: flex !important;
                align-items: center !important;
                flex-wrap: wrap !important;
                gap: 8px !important;
                padding: 10px 14px !important;
                margin: 12px 0 16px 0 !important;
                background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
                border: 1px solid rgba(245, 158, 11, 0.35) !important;
                border-radius: 10px !important;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12) !important;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
                position: relative !important;
                z-index: 100 !important;
                pointer-events: auto !important;
                user-select: none !important;
            }
            .hify-vcp-brand {
                display: inline-flex !important;
                align-items: center !important;
                gap: 6px !important;
                color: #F59E0B !important;
                font-size: 13px !important;
                font-weight: 700 !important;
                letter-spacing: 0.5px !important;
                text-decoration: none !important;
                cursor: pointer !important;
                user-select: none !important;
                transition: opacity 0.15s ease !important;
            }
            .hify-vcp-brand:hover {
                color: #fbbf24 !important;
                opacity: 0.9 !important;
            }
            .hify-vcp-ticker-badge {
                display: inline-flex !important;
                align-items: center !important;
                padding: 3px 8px !important;
                background: rgba(245, 158, 11, 0.15) !important;
                border: 1px solid rgba(245, 158, 11, 0.4) !important;
                border-radius: 6px !important;
                color: #fbbf24 !important;
                font-size: 12px !important;
                font-weight: 700 !important;
                font-family: monospace !important;
            }
            .hify-vcp-btn {
                display: inline-flex !important;
                align-items: center !important;
                gap: 6px !important;
                padding: 5px 12px !important;
                border-radius: 6px !important;
                font-size: 12px !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                user-select: none !important;
                text-decoration: none !important;
                transition: all 0.15s ease !important;
                border: 1px solid transparent !important;
                white-space: nowrap !important;
                line-height: 1.2 !important;
            }
            .hify-vcp-btn-tv {
                background: #2962FF !important;
                color: #ffffff !important;
                box-shadow: 0 2px 6px rgba(41, 98, 255, 0.35) !important;
            }
            .hify-vcp-btn-tv:hover {
                background: #1e4bd8 !important;
                transform: translateY(-1px) !important;
            }
            .hify-vcp-btn-toggle {
                background: rgba(255, 255, 255, 0.1) !important;
                color: #f1f5f9 !important;
                border: 1px solid rgba(255, 255, 255, 0.2) !important;
            }
            .hify-vcp-btn-toggle:hover {
                background: rgba(255, 255, 255, 0.18) !important;
            }
            .hify-vcp-btn-toggle.hify-active {
                background: rgba(34, 197, 94, 0.2) !important;
                border-color: #22c55e !important;
                color: #4ade80 !important;
            }
            .hify-vcp-nav-group {
                display: inline-flex !important;
                align-items: center !important;
                gap: 4px !important;
                margin-left: auto !important;
                flex-wrap: wrap !important;
            }
            .hify-vcp-nav-pill {
                display: inline-flex !important;
                align-items: center !important;
                padding: 4px 9px !important;
                border-radius: 5px !important;
                font-size: 11.5px !important;
                font-weight: 500 !important;
                color: #94a3b8 !important;
                text-decoration: none !important;
                background: rgba(255, 255, 255, 0.05) !important;
                border: 1px solid rgba(255, 255, 255, 0.1) !important;
                transition: all 0.15s ease !important;
                cursor: pointer !important;
                user-select: none !important;
            }
            .hify-vcp-nav-pill:hover {
                color: #ffffff !important;
                background: rgba(255, 255, 255, 0.12) !important;
            }
            .hify-vcp-nav-pill.hify-nav-active {
                color: #fbbf24 !important;
                background: rgba(245, 158, 11, 0.15) !important;
                border-color: rgba(245, 158, 11, 0.4) !important;
                font-weight: 700 !important;
            }
            .hify-vcp-sync-badge {
                display: inline-flex !important;
                align-items: center !important;
                gap: 4px !important;
                font-size: 11px !important;
                color: #10b981 !important;
                background: rgba(16, 185, 129, 0.1) !important;
                border: 1px solid rgba(16, 185, 129, 0.3) !important;
                border-radius: 4px !important;
                padding: 2px 7px !important;
            }
            /* Table cell transition smoothness */
            td[data-hify-vcp-hl="true"] {
                transition: background-color 0.15s ease, color 0.15s ease !important;
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Injects the HIFY Toolbar onto vcpscanner pages
     */
    function injectToolbar(route) {
        if (!route || !route.ticker) return;
        ensureToolbarStyles();

        let toolbar = document.getElementById('hify-vcp-toolbar-container');
        if (!toolbar) {
            toolbar = document.createElement('div');
            toolbar.id = 'hify-vcp-toolbar-container';

            const mainEl = document.querySelector('main') || document.querySelector('.stock-sidebar-layout') || document.body;
            const targetAnchor = mainEl.querySelector('header') || mainEl.querySelector('h1') || mainEl.firstChild;
            if (targetAnchor && targetAnchor.parentNode) {
                targetAnchor.parentNode.insertBefore(toolbar, targetAnchor);
            } else {
                mainEl.prepend(toolbar);
            }
        }

        const stateKey = `${route.ticker}|${route.tab}|${route.period}|${isEnabled}`;
        if (toolbar.getAttribute('data-hify-state') === stateKey && document.body.contains(toolbar)) {
            return;
        }
        toolbar.setAttribute('data-hify-state', stateKey);

        const exchange = resolveExchange(route.ticker);
        const tvUrl = `https://www.tradingview.com/chart/?symbol=${exchange}:${route.ticker}`;

        const isOverview = route.tab === 'overview';
        const isFinAnn = route.tab === 'financials' && route.period !== 'quarterly';
        const isFinQtr = route.tab === 'financials' && route.period === 'quarterly';
        const isBsAnn = route.tab === 'balance-sheet' && route.period !== 'quarterly';
        const isBsQtr = route.tab === 'balance-sheet' && route.period === 'quarterly';

        toolbar.innerHTML = `
            <a href="https://www.happy-investing.in" target="_blank" rel="noopener noreferrer" class="hify-vcp-brand" title="HIFY Nexus Pro for Equities">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                <span>HIFY PRO</span>
            </a>

            <div class="hify-vcp-ticker-badge" title="Primary Exchange: ${exchange}">
                ${exchange}:${route.ticker}
            </div>

            <a href="${tvUrl}" target="_blank" rel="noopener noreferrer" class="hify-vcp-btn hify-vcp-btn-tv" title="Open ${route.ticker} chart in TradingView">
                <svg width="15" height="11" viewBox="0 0 36 26" fill="currentColor">
                    <path d="M0 12a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V12zm13-9a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3V3zm13 9a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3V12z"/>
                </svg>
                <span>TradingView</span>
            </a>

            <button type="button" id="hify-vcp-toggle-btn" class="hify-vcp-btn hify-vcp-btn-toggle ${isEnabled ? 'hify-active' : ''}" title="Toggle HIFY Highlighting ON/OFF">
                <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:${isEnabled ? '#22c55e' : '#94a3b8'};"></span>
                <span>Highlight: ${isEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <div class="hify-vcp-sync-badge" id="hify-vcp-sync-indicator" style="display:none;" title="Fundamental indicators cached for HIFY filter">
                ⚡ Synced to HIFY
            </div>

            <div class="hify-vcp-nav-group">
                <a href="/stock/${route.ticker.toLowerCase()}" class="hify-vcp-nav-pill ${isOverview ? 'hify-nav-active' : ''}">Overview</a>
                <a href="/stock/${route.ticker.toLowerCase()}/financials" class="hify-vcp-nav-pill ${isFinAnn ? 'hify-nav-active' : ''}">P&L (Ann)</a>
                <a href="/stock/${route.ticker.toLowerCase()}/financials/quarterly" class="hify-vcp-nav-pill ${isFinQtr ? 'hify-nav-active' : ''}">P&L (Qtr)</a>
                <a href="/stock/${route.ticker.toLowerCase()}/balance-sheet" class="hify-vcp-nav-pill ${isBsAnn ? 'hify-nav-active' : ''}">B/S (Ann)</a>
                <a href="/stock/${route.ticker.toLowerCase()}/balance-sheet/quarterly" class="hify-vcp-nav-pill ${isBsQtr ? 'hify-nav-active' : ''}">B/S (Qtr)</a>
            </div>
        `;

        // Bind Toggle Button
        const toggleBtn = document.getElementById('hify-vcp-toggle-btn');
        if (toggleBtn) {
            toggleBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                isEnabled = !isEnabled;
                try {
                    localStorage.setItem('hify_vcp_highlighter_enabled', isEnabled ? 'true' : 'false');
                    if (isContextAlive()) {
                        chrome.storage.local.set({ hify_vcp_highlighter_enabled: isEnabled });
                    }
                } catch (err) {}

                toggleBtn.classList.toggle('hify-active', isEnabled);
                const dot = toggleBtn.querySelector('span:first-child');
                const lbl = toggleBtn.querySelector('span:last-child');
                if (dot) dot.style.backgroundColor = isEnabled ? '#22c55e' : '#94a3b8';
                if (lbl) lbl.textContent = `Highlight: ${isEnabled ? 'ON' : 'OFF'}`;

                // Update toolbar stateKey so subsequent scans preserve state
                toolbar.setAttribute('data-hify-state', `${route.ticker}|${route.tab}|${route.period}|${isEnabled}`);

                if (isEnabled) {
                    processFinancialTable();
                    processOverviewPage();
                    extractFundamentalData(route.ticker);
                } else {
                    clearAllHighlights();
                }
            };
        }

        // Bind Nav Pills with guaranteed client navigation
        toolbar.querySelectorAll('.hify-vcp-nav-pill').forEach(pill => {
            pill.onclick = (e) => {
                const targetUrl = pill.getAttribute('href');
                if (targetUrl) {
                    e.preventDefault();
                    e.stopPropagation();
                    const currentClean = window.location.pathname.replace(/\/$/, '');
                    const targetClean = targetUrl.replace(/\/$/, '');
                    if (currentClean !== targetClean) {
                        window.location.href = targetUrl;
                    }
                }
            };
        });

        // Bind TradingView 1-Click Launch button
        const tvBtn = toolbar.querySelector('.hify-vcp-btn-tv');
        if (tvBtn) {
            tvBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open(tvUrl, '_blank', 'noopener,noreferrer');
            };
        }

        // Bind HIFY PRO Brand Link
        const brandLink = toolbar.querySelector('.hify-vcp-brand');
        if (brandLink) {
            brandLink.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open('https://www.happy-investing.in', '_blank', 'noopener,noreferrer');
            };
        }
    }

    /**
     * Clears all applied highlights cleanly without disrupting native layout
     */
    function clearAllHighlights() {
        const highlighted = document.querySelectorAll('[data-hify-vcp-hl="true"]');
        highlighted.forEach(el => {
            el.removeAttribute('data-hify-vcp-hl');
            el.style.removeProperty('background-color');
            el.style.removeProperty('color');
            el.style.removeProperty('font-weight');
            if (el.hasAttribute('data-hify-orig-title')) {
                el.title = el.getAttribute('data-hify-orig-title') || '';
                el.removeAttribute('data-hify-orig-title');
            }
        });

        const badges = document.querySelectorAll('.hify-vcp-injected-badge');
        badges.forEach(b => b.remove());
    }

    /**
     * Applies styling to a table cell
     */
    function applyCellStyle(cell, bg, text, tooltip) {
        if (!cell) return;
        cell.setAttribute('data-hify-vcp-hl', 'true');
        cell.style.setProperty('background-color', bg, 'important');
        cell.style.setProperty('color', text, 'important');
        if (text === COLORS.textWhite) {
            cell.style.setProperty('font-weight', '700', 'important');
        }
        if (tooltip) {
            if (!cell.hasAttribute('data-hify-orig-title')) {
                cell.setAttribute('data-hify-orig-title', cell.title || '');
            }
            cell.title = tooltip;
        }
    }

    /**
     * Processes and highlights the Financial Statements tables (Income Statement & Balance Sheet)
     * Features full Screener.in parity:
     * - Positive growth val > pVal is marked in Light Green (#d1ffd1)
     * - Contractions on standard metrics remain BLANK
     * - Peak positive value is marked in Dark Green (#28a745)
     * - Reverse items (Debt, Interest) mark reductions in green and spikes in red
     * - Predecessor lookup dynamically adapts to Double Arrow Reverse Order button
     */
    function processFinancialTable() {
        if (!isEnabled) return;

        // 1. Locate header table and parse column headers
        const headerTable = document.querySelector('table.fin-header-table, table.fin-table thead, thead');
        const headerCells = headerTable ? Array.from(headerTable.querySelectorAll('th, td')) : [];
        const headers = headerCells.map(c => c.textContent.trim());

        // 2. Locate body table containing data rows
        const tables = Array.from(document.querySelectorAll('table.fin-body-table, table.fin-table, table'));
        const bodyTable = tables.find(t => t !== headerTable && (t.querySelector('td.fin-lbl-cell') || t.querySelector('td.fin-val-cell')));
        if (!bodyTable) return;

        const rows = Array.from(bodyTable.querySelectorAll('tr'));
        if (!rows.length) return;

        const isQuarterly = window.location.pathname.includes('/quarterly');

        // 3. Build dynamic predecessor map using headers
        const priorColMap = headers.length > 1 ? buildPredecessorMap(headers, isQuarterly) : [];

        // 4. Iterate and evaluate every row
        rows.forEach(row => {
            const lblCell = row.querySelector('td.fin-lbl-cell') || row.querySelector('td:first-child');
            if (!lblCell) return;

            const rowName = lblCell.textContent.trim();
            const category = categorizeRow(rowName);

            const valCells = Array.from(row.querySelectorAll('td.fin-val-cell')).length
                ? Array.from(row.querySelectorAll('td.fin-val-cell'))
                : Array.from(row.querySelectorAll('td')).slice(1);

            if (!valCells.length) return;

            // Parse numbers for each cell
            const parsedValues = valCells.map(c => parseNum(c.textContent));

            // Peak (max) and trough (min)
            const validPositives = parsedValues.filter(v => v !== null && v > 0);
            const peakVal = validPositives.length ? Math.max(...validPositives) : null;
            const validAll = parsedValues.filter(v => v !== null);
            const minVal = validAll.length ? Math.min(...validAll) : null;
            const maxAll = validAll.length ? Math.max(...validAll) : null;

            for (let i = 0; i < valCells.length; i++) {
                const cell = valCells[i];
                const cur = parsedValues[i];

                if (cur === null) continue;

                // Resolve predecessor value using dynamic header mapping
                const priorIdx = (i < priorColMap.length) ? priorColMap[i] : null;
                const prior = (priorIdx !== null && priorIdx >= 0 && priorIdx < parsedValues.length)
                    ? parsedValues[priorIdx]
                    : null;

                const priorHdrName = (priorIdx !== null && priorIdx + 1 < headers.length)
                    ? headers[priorIdx + 1]
                    : (isQuarterly ? 'prior year same Q' : 'prior period');

                // --- 1. PRE-COMPUTED GROWTH % ROWS ---
                if (category === 'GROWTH_PCT') {
                    if (cur >= 20.0) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `High Growth: ${cur.toFixed(2)}% | HIFY Pro`);
                    } else if (cur > 0.0) {
                        applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Positive Growth: +${cur.toFixed(2)}% | HIFY Pro`);
                    } else if (cur <= -15.0) {
                        applyCellStyle(cell, COLORS.darkRed, COLORS.textWhite, `Severe Contraction: ${cur.toFixed(2)}% | HIFY Pro`);
                    } else if (cur < 0.0) {
                        applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Contraction: ${cur.toFixed(2)}% | HIFY Pro`);
                    }
                    continue;
                }

                // --- 2. PRE-COMPUTED MARGINS % ---
                if (category === 'MARGIN') {
                    const isPeak = (peakVal !== null && cur === peakVal && validPositives.length > 2);
                    if (isPeak) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Peak Margin: ${cur.toFixed(2)}% | HIFY Pro`);
                    } else if (prior !== null) {
                        const delta = cur - prior;
                        if (delta >= 0.05) {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Margin Expansion: +${delta.toFixed(2)} pts (vs ${priorHdrName}) | HIFY Pro`);
                        } else if (delta <= -0.05) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Margin Compression: ${delta.toFixed(2)} pts (vs ${priorHdrName}) | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 3. EXPENSE % OF REVENUE (Reverse logic: lower is better) ---
                if (category === 'EXPENSE_RATIO') {
                    const isBestEfficiency = (minVal !== null && cur === minVal && validAll.length > 2);
                    const isWorstDrag = (maxAll !== null && cur === maxAll && validAll.length > 2);

                    if (isBestEfficiency) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Best Operating Efficiency: ${cur.toFixed(2)}% of Revenue | HIFY Pro`);
                    } else if (isWorstDrag) {
                        applyCellStyle(cell, COLORS.darkRed, COLORS.textWhite, `Worst Drag: ${cur.toFixed(2)}% of Revenue | HIFY Pro`);
                    } else if (prior !== null) {
                        const delta = cur - prior;
                        if (delta <= -0.1) {
                            applyCellStyle(cell, COLORS.lightYellow, COLORS.textDark, `Cost Efficiency Gain: ${delta.toFixed(2)} pts of revenue (vs ${priorHdrName}) | HIFY Pro`);
                        } else if (delta >= 0.1) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Expense % Increase: +${delta.toFixed(2)} pts of revenue (vs ${priorHdrName}) | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 4. REVERSE EXPENSE ROWS (Interest Expense, Other Operating Costs) ---
                if (category === 'REVERSE_EXPENSE') {
                    const isMinCost = (minVal !== null && cur === minVal && validAll.length > 2 && cur >= 0);
                    const isMaxCost = (maxAll !== null && cur === maxAll && validAll.length > 2);

                    if (isMinCost) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Lowest Cost Period | HIFY Pro`);
                    } else if (isMaxCost && cur > 0) {
                        applyCellStyle(cell, COLORS.darkRed, COLORS.textWhite, `Peak Cost Period | HIFY Pro`);
                    } else if (prior !== null) {
                        if (cur < prior) {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Cost Reduced vs ${priorHdrName} | HIFY Pro`);
                        } else if (cur > prior) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Cost Increased vs ${priorHdrName} | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 5. NET DEBT (Negative = Net Cash!) ---
                if (category === 'NET_DEBT') {
                    if (cur < 0) {
                        // Net cash positive!
                        if (cur === minVal && validAll.length > 2) {
                            applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Peak Net Cash Reserves | HIFY Pro`);
                        } else {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Net Cash Surplus | HIFY Pro`);
                        }
                    } else if (cur > 0) {
                        if (cur === maxAll && validAll.length > 2) {
                            applyCellStyle(cell, COLORS.darkRed, COLORS.textWhite, `Peak Net Debt Period | HIFY Pro`);
                        } else if (prior !== null && cur > prior) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Net Debt Expanding vs ${priorHdrName} | HIFY Pro`);
                        } else if (prior !== null && cur < prior) {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Net Debt Deleveraged vs ${priorHdrName} | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 6. DEBT NOMINAL (Total Debt, Short/Long Debt, Leases) ---
                if (category === 'DEBT_NOMINAL') {
                    if (cur === 0) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Zero Debt (Clean Balance Sheet) | HIFY Pro`);
                    } else if (minVal !== null && cur === minVal && validPositives.length > 2) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Cleanest Balance Sheet (Lowest Debt) | HIFY Pro`);
                    } else if (maxAll !== null && cur === maxAll && validAll.length > 2) {
                        applyCellStyle(cell, COLORS.darkRed, COLORS.textWhite, `Peak Debt Leverage | HIFY Pro`);
                    } else if (prior !== null) {
                        if (cur < prior) {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Deleveraging: Debt reduced vs ${priorHdrName} | HIFY Pro`);
                        } else if (cur > prior) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Debt Expansion vs ${priorHdrName} | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 7. LIQUIDITY & COVERAGE RATIOS ---
                if (category === 'CURRENT_RATIO') {
                    if (cur >= 2.5) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `High Liquidity: ${cur.toFixed(2)}x | HIFY Pro`);
                    } else if (cur >= 1.5) {
                        applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Healthy Liquidity: ${cur.toFixed(2)}x | HIFY Pro`);
                    } else if (cur < 1.0) {
                        applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Liquidity Warning: Below 1.0x (${cur.toFixed(2)}x) | HIFY Pro`);
                    }
                    continue;
                }

                if (category === 'QUICK_RATIO') {
                    if (cur >= 1.2) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Strong Quick Ratio: ${cur.toFixed(2)}x | HIFY Pro`);
                    } else if (cur >= 1.0) {
                        applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Healthy Quick Ratio: ${cur.toFixed(2)}x | HIFY Pro`);
                    } else if (cur < 0.8) {
                        applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Quick Ratio Warning: Below 0.8x | HIFY Pro`);
                    }
                    continue;
                }

                if (category === 'INTEREST_COVERAGE') {
                    if (cur >= 10.0) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `Robust Coverage: ${cur.toFixed(1)}x | HIFY Pro`);
                    } else if (cur >= 4.0) {
                        applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Safe Coverage: ${cur.toFixed(1)}x | HIFY Pro`);
                    } else if (cur < 2.0) {
                        applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Coverage Warning: Below 2.0x | HIFY Pro`);
                    }
                    continue;
                }

                if (category === 'CASH_CONVERSION_CYCLE') {
                    if (prior !== null) {
                        if (cur < prior) {
                            applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Faster Cash Velocity (Improved by ${(prior - cur).toFixed(1)} days vs ${priorHdrName}) | HIFY Pro`);
                        } else if (cur > prior) {
                            applyCellStyle(cell, COLORS.lightRed, COLORS.textDark, `Working Capital Drag (+${(cur - prior).toFixed(1)} days vs ${priorHdrName}) | HIFY Pro`);
                        }
                    }
                    continue;
                }

                // --- 8. CORE GROWTH METRICS (SCREENER PARITY) ---
                // Revenue, Net Income, Gross Profit, FCF, Operating Income, Assets, Cash, Equity, Book Value
                if (category === 'GROWTH_METRIC') {
                    const isPeak = (peakVal !== null && cur === peakVal && validPositives.length > 2);
                    if (isPeak) {
                        applyCellStyle(cell, COLORS.darkGreen, COLORS.textWhite, `All-Time Peak | HIFY Pro`);
                    } else if (prior !== null && cur > prior) {
                        // SCREENER PARITY: strictly marks positive YoY growth in Light Green without arbitrary percentage gates
                        const delta = prior !== 0 ? ((cur - prior) / Math.abs(prior)) * 100 : 0;
                        applyCellStyle(cell, COLORS.lightGreen, COLORS.textDark, `Growth: +${delta.toFixed(1)}% vs ${priorHdrName} | HIFY Pro`);
                    }
                    // Note: If cur <= prior, Screener intentionally leaves cell BLANK to emphasize genuine growth periods
                    continue;
                }
            }
        });
    }

    /**
     * Highlights and enhances the Ticker Overview page (/stock/:ticker)
     */
    function processOverviewPage() {
        if (!isEnabled) return;

        // 1. Piotroski Score Badge
        const allSpans = Array.from(document.querySelectorAll('span, div'));
        const piotroskiLabel = allSpans.find(el => (el.textContent || '').trim().startsWith('Piotroski Score'));
        if (piotroskiLabel && piotroskiLabel.parentElement) {
            const valContainer = piotroskiLabel.parentElement.querySelector('span.text-\\[15px\\], span:last-child');
            if (valContainer && !valContainer.hasAttribute('data-hify-vcp-hl')) {
                const text = valContainer.textContent || '';
                const match = text.match(/(\d+)\s*\/\s*9/);
                if (match) {
                    const score = parseInt(match[1], 10);
                    valContainer.setAttribute('data-hify-vcp-hl', 'true');
                    valContainer.style.padding = '2px 8px';
                    valContainer.style.borderRadius = '5px';
                    valContainer.style.fontWeight = '700';

                    if (score >= 8) {
                        valContainer.style.backgroundColor = COLORS.darkGreen;
                        valContainer.style.color = COLORS.textWhite;
                        valContainer.title = `Piotroski ${score}/9: Exceptional Financial Strength | HIFY Pro`;
                    } else if (score >= 7) {
                        valContainer.style.backgroundColor = COLORS.lightGreen;
                        valContainer.style.color = COLORS.textDark;
                        valContainer.title = `Piotroski ${score}/9: Strong Fundamentals | HIFY Pro`;
                    } else if (score <= 4) {
                        valContainer.style.backgroundColor = COLORS.darkRed;
                        valContainer.style.color = COLORS.textWhite;
                        valContainer.title = `Piotroski ${score}/9: Weak Balance Sheet Warning | HIFY Pro`;
                    } else {
                        valContainer.style.backgroundColor = '#f1f5f9';
                        valContainer.style.color = COLORS.textDark;
                    }
                }
            }
        }

        // 2. ROIC & Avg ROIC 5Y Badges
        const roicLabels = allSpans.filter(el => {
            const txt = (el.textContent || '').trim();
            return txt.includes('ROIC') || txt.includes('ROE');
        });

        roicLabels.forEach(lbl => {
            if (!lbl.parentElement) return;
            const valContainer = lbl.parentElement.querySelector('span.text-\\[15px\\], span:last-child');
            if (valContainer && !valContainer.hasAttribute('data-hify-vcp-hl')) {
                const num = parseNum(valContainer.textContent);
                if (num !== null) {
                    valContainer.setAttribute('data-hify-vcp-hl', 'true');
                    valContainer.style.padding = '2px 6px';
                    valContainer.style.borderRadius = '4px';

                    if (num >= 25.0) {
                        valContainer.style.backgroundColor = COLORS.darkGreen;
                        valContainer.style.color = COLORS.textWhite;
                        valContainer.style.fontWeight = '700';
                    } else if (num >= 15.0) {
                        valContainer.style.backgroundColor = COLORS.lightGreen;
                        valContainer.style.color = COLORS.textDark;
                        valContainer.style.fontWeight = '600';
                    } else if (num < 8.0) {
                        valContainer.style.backgroundColor = '#fee2e2';
                        valContainer.style.color = '#b91c1c';
                    }
                }
            }
        });

        // 3. Beat Rates (EPS & Revenue Beat Rate)
        const beatContainers = Array.from(document.querySelectorAll('div.rounded-xl')).filter(d => {
            const t = d.textContent || '';
            return t.includes('Beat Rate');
        });

        beatContainers.forEach(box => {
            if (box.hasAttribute('data-hify-vcp-hl')) return;
            const txt = box.textContent || '';
            const pctMatch = txt.match(/(\d+)\s*%/);
            if (pctMatch) {
                const pct = parseInt(pctMatch[1], 10);
                if (pct >= 90) {
                    box.setAttribute('data-hify-vcp-hl', 'true');
                    box.style.borderColor = 'rgba(34, 197, 94, 0.4)';
                    box.style.boxShadow = '0 1px 4px rgba(34, 197, 94, 0.1)';
                }
            }
        });

        // 4. Annual Revenue & Trend Cards (+ YoY green, - YoY red)
        const trendCards = Array.from(document.querySelectorAll('div.grid-cols-2 div')).filter(d => {
            const t = d.textContent || '';
            return t.includes('YoY') && (t.includes('Revenue') || t.includes('Net income') || t.includes('Free cash flow') || t.includes('Operating margin'));
        });

        trendCards.forEach(card => {
            if (card.hasAttribute('data-hify-vcp-hl')) return;
            const txt = card.textContent || '';
            if (txt.includes('+') && txt.includes('%')) {
                card.setAttribute('data-hify-vcp-hl', 'true');
                card.style.background = 'rgba(34, 197, 94, 0.05)';
                card.style.borderRadius = '8px';
                card.style.padding = '4px 6px';
            } else if (txt.includes('-') && txt.includes('%')) {
                card.setAttribute('data-hify-vcp-hl', 'true');
                card.style.background = 'rgba(239, 68, 68, 0.05)';
                card.style.borderRadius = '8px';
                card.style.padding = '4px 6px';
            }
        });
    }

    /**
     * Extracts fundamental metrics into HIFY bridge/filter cache (strictly excludes P/E)
     */
    function extractFundamentalData(ticker) {
        if (!ticker) return;

        const data = {
            ticker: ticker.toUpperCase(),
            source: 'vcpscanner',
            extractedAt: Date.now()
        };

        try {
            const allSpans = Array.from(document.querySelectorAll('span, div'));

            // Piotroski
            const piotroskiLabel = allSpans.find(el => (el.textContent || '').trim().startsWith('Piotroski Score'));
            if (piotroskiLabel && piotroskiLabel.parentElement) {
                const m = piotroskiLabel.parentElement.textContent.match(/(\d+)\s*\/\s*9/);
                if (m) data.piotroski = parseInt(m[1], 10);
            }

            // ROIC (FYxx) & Avg ROIC 5Y & ROE
            allSpans.forEach(el => {
                const t = (el.textContent || '').trim();
                if (t.startsWith('ROIC') && el.parentElement) {
                    const num = parseNum(el.parentElement.textContent);
                    if (num !== null) data.roic = num;
                } else if (t.startsWith('Avg ROIC 5Y') && el.parentElement) {
                    const num = parseNum(el.parentElement.textContent);
                    if (num !== null) data.roic5y = num;
                } else if (t.startsWith('ROE') && el.parentElement) {
                    const num = parseNum(el.parentElement.textContent);
                    if (num !== null) data.roe = num;
                }
            });

            // Beat Rates
            const epsBeat = allSpans.find(el => (el.textContent || '').trim() === 'EPS Beat Rate');
            if (epsBeat && epsBeat.parentElement) {
                const m = epsBeat.parentElement.textContent.match(/(\d+)\s*%/);
                if (m) data.epsBeatRate = parseInt(m[1], 10);
            }
            const revBeat = allSpans.find(el => (el.textContent || '').trim() === 'Revenue Beat Rate');
            if (revBeat && revBeat.parentElement) {
                const m = revBeat.parentElement.textContent.match(/(\d+)\s*%/);
                if (m) data.revBeatRate = parseInt(m[1], 10);
            }

            // Save into chrome.storage.local & dispatch background message
            if (isContextAlive()) {
                chrome.runtime.sendMessage({
                    action: 'VCP_DATA_EXTRACTED',
                    data: data
                }).catch(() => {});

                chrome.storage.local.set({
                    [`hify_vcp_data_${ticker.toUpperCase()}`]: data
                });
            }

            const syncBadge = document.getElementById('hify-vcp-sync-indicator');
            if (syncBadge) {
                syncBadge.style.display = 'inline-flex';
            }
        } catch (e) {
            console.warn('[HIFY VCP Scanner] Metric extraction note:', e);
        }
    }

    /**
     * Master view dispatcher: coordinates toolbar, table, and overview processing
     */
    function processAllViews() {
        const route = parseRoute();
        if (!route) return;

        currentTicker = route.ticker;
        injectToolbar(route);

        if (isEnabled) {
            processFinancialTable();
            processOverviewPage();
            extractFundamentalData(route.ticker);
        }
    }

    /**
     * Debounced scanner
     */
    function triggerScan() {
        if (scanTimeout) clearTimeout(scanTimeout);
        scanTimeout = setTimeout(() => {
            processAllViews();
        }, 150);
    }

    // Set up MutationObserver to re-apply highlighting on dynamic DOM updates
    function initObserver() {
        if (observer) observer.disconnect();
        observer = new MutationObserver((mutations) => {
            let shouldScan = false;
            for (const m of mutations) {
                // Ignore mutations caused by toolbar container to prevent thrashing
                if (m.target) {
                    if (m.target.id === 'hify-vcp-toolbar-container') continue;
                    if (m.target.closest && m.target.closest('#hify-vcp-toolbar-container')) continue;
                }
                if (m.addedNodes.length > 0 || m.type === 'childList') {
                    shouldScan = true;
                    break;
                }
            }
            if (shouldScan) triggerScan();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * Handles the Double Arrow Reverse Order button (<button data-order-toggle="profit-loss">)
     * and Next.js client-side SPA navigation
     */
    function setupInteractionsAndSpa() {
        // Intercept clicks on the reverse order double arrow button
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-order-toggle], button[title*="Reverse"], button[aria-label*="Reverse"]');
            const svgPath = e.target.closest('svg path[d*="m16 3 4 4-4 4"]');
            if (btn || svgPath) {
                console.log('[HIFY VCP Scanner] Column order reversal detected. Re-evaluating highlighting...');
                setTimeout(() => {
                    clearAllHighlights();
                    processFinancialTable();
                }, 80);
                setTimeout(() => {
                    processFinancialTable();
                }, 250);
            }
        }, true);

        // Client-side router interception in Next.js
        const handleUrlChange = () => {
            setTimeout(() => {
                triggerScan();
            }, 50);
        };

        window.addEventListener('popstate', handleUrlChange);

        const origPushState = history.pushState;
        history.pushState = function () {
            origPushState.apply(this, arguments);
            handleUrlChange();
        };

        const origReplaceState = history.replaceState;
        history.replaceState = function () {
            origReplaceState.apply(this, arguments);
            handleUrlChange();
        };

        // Continuous lightweight poll for client-side SPA route transitions across isolated world boundary
        let lastKnownPath = window.location.pathname;
        setInterval(() => {
            if (window.location.pathname !== lastKnownPath) {
                lastKnownPath = window.location.pathname;
                triggerScan();
            }
        }, 300);
    }

    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            processAllViews();
            initObserver();
            setupInteractionsAndSpa();
        });
    } else {
        processAllViews();
        initObserver();
        setupInteractionsAndSpa();
    }

    // Secondary scans to ensure late-rendering client hydration has completed
    setTimeout(processAllViews, 600);
    setTimeout(processAllViews, 1500);

})();
