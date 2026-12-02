/**
 * HIFY US Equities Financials Highlighter (StockAnalysis & roic.ai)
 * Implements US GAAP Income Statement & P&L Highlighting:
 * 1. Revenue & Gross Profit expansion
 * 2. Operating Expenses (COGS, SG&A, R&D) evaluated as % of Revenue
 * 3. Core Operating Profit, EBITDA, Operating Margin %
 * 4. Finance Costs & Depreciation (Reverse logic: lower is better)
 * 5. Outlier Fences on Non-Operating Shocks & Unusual Items
 * 6. Pretax, Income Tax & Bottom-Line Net Income (PAT)
 * 7. Diluted EPS & Free Cash Flow
 * 
 * Multi-Platform Architecture:
 * - Supports Unified HTML Tables (Column 0 = Metric, Column 1..N = Values)
 * - Supports Split Sticky Tables (Left Table = Metrics, Right Table = Values starting at Col 0)
 * - Supports ARIA & Div Grids ([role="table"], [role="grid"], [role="row"])
 * - In-Depth Transparency: Transparentizes child wrapper <div>/<span> backgrounds on roic.ai/StockAnalysis
 * - Chronology-Aware: Adapts to newest-first (StockAnalysis & roic.ai) or oldest-first layouts
 * - Multi-Currency: Handles $, €, £, ₹, commas, and B/M/K/T scale magnitudes
 */

(function () {
    'use strict';

    if (window.__HIFY_US_FINANCIALS_INJECTED__) return;
    window.__HIFY_US_FINANCIALS_INJECTED__ = true;

    console.log('[HIFY US Financials] Initializing P&L Highlighter on', window.location.hostname);

    const isStockAnalysis = window.location.hostname.includes('stockanalysis.com');
    let isFullWidth = true;
    try {
        const storedFw = localStorage.getItem('hify_sa_fullwidth');
        if (storedFw !== null) isFullWidth = storedFw === 'true';
    } catch (e) {}

    let isEnabled = true;
    try {
        const stored = localStorage.getItem('hify_us_highlighter_enabled');
        if (stored !== null) isEnabled = stored === 'true';
    } catch (e) {}

    // Color Palette matching HIFY Master Brand & Screener Pro
    const COLORS = {
        lightGreen: '#d1ffd1', // Growth / Margin expansion
        darkGreen: '#28a745',  // All-Time Peak / ATH / Lowest Expense %
        lightRed: '#ffcccc',   // Deterioration / Expense % increase
        darkRed: '#dc3545',    // Peak Drag / Worst Expense %
        lightYellow: '#fff9c4',// Expense % decrease (amber efficiency) / Elevated shock
        darkYellow: '#fdd835', // Extreme shock / Outlier fence
        textDark: '#18181b',
        textWhite: '#ffffff'
    };

    /**
     * Injects CSS to unlock full viewport width and enhance toolbar buttons on StockAnalysis.com
     */
    function ensureFullWidthStyles() {
        if (!isStockAnalysis) return;
        if (document.getElementById('hify-sa-fullwidth-styles')) return;

        const style = document.createElement('style');
        style.id = 'hify-sa-fullwidth-styles';
        style.textContent = `
            /* HIFY US Financials: Full Width Layout Unlocker for StockAnalysis */
            body.hify-sa-fullwidth-active #main.contain,
            body.hify-sa-fullwidth-active main#main,
            body.hify-sa-fullwidth-active main.contain,
            body.hify-sa-fullwidth-active .contain.full-width {
                max-width: 100% !important;
                width: 100% !important;
                padding-left: 20px !important;
                padding-right: 20px !important;
                box-sizing: border-box !important;
                transition: max-width 0.2s ease, width 0.2s ease !important;
            }

            body.hify-sa-fullwidth-active .sticky-column-table,
            body.hify-sa-fullwidth-active section[aria-label],
            body.hify-sa-fullwidth-active section.mb-8 {
                max-width: 100% !important;
                width: 100% !important;
            }

            /* Force StockAnalysis Full Width button to be visible and accessible on all screen resolutions */
            button.hify-unlocked-fw-btn {
                display: inline-flex !important;
                visibility: visible !important;
                opacity: 1 !important;
                align-items: center !important;
                cursor: pointer !important;
                gap: 5px !important;
                padding: 4px 10px !important;
                border-radius: 6px !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                transition: all 0.2s ease !important;
                user-select: none !important;
            }

            button.hify-unlocked-fw-btn.hify-fw-on {
                background-color: rgba(34, 197, 94, 0.12) !important;
                border: 1px solid #22c55e !important;
                color: #16a34a !important;
            }
            .dark button.hify-unlocked-fw-btn.hify-fw-on {
                color: #4ade80 !important;
                background-color: rgba(34, 197, 94, 0.2) !important;
            }

            button.hify-unlocked-fw-btn.hify-fw-off {
                border: 1px solid rgba(156, 163, 175, 0.4) !important;
                opacity: 0.8 !important;
            }
            button.hify-unlocked-fw-btn:hover {
                opacity: 1 !important;
                transform: translateY(-1px);
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Applies full-width or boxed layout to StockAnalysis main containers
     */
    function applyFullWidthLayout(state) {
        if (!isStockAnalysis) return;
        ensureFullWidthStyles();

        if (state) {
            document.body.classList.add('hify-sa-fullwidth-active');
            const main = document.querySelector('main#main, main.contain');
            if (main) {
                main.classList.add('full-width', 'force-full-width');
            }
            try {
                document.cookie = "fin_fw=1; path=/; max-age=31536000; SameSite=Lax";
            } catch (e) {}
        } else {
            document.body.classList.remove('hify-sa-fullwidth-active');
            const main = document.querySelector('main#main, main.contain');
            if (main) {
                main.classList.remove('full-width', 'force-full-width');
            }
            try {
                document.cookie = "fin_fw=; path=/; max-age=0; SameSite=Lax";
            } catch (e) {}
        }
    }

    /**
     * Updates visual state of an unlocked Full Width button
     */
    function updateFwButtonAppearance(btn) {
        if (!btn) return;
        if (isFullWidth) {
            btn.classList.add('hify-fw-on');
            btn.classList.remove('hify-fw-off');
            btn.title = 'Full Width: ON (Unlocked by HIFY Pro) — Click to restore normal width';
            btn.innerHTML = `
                <svg class="size-4 mr-1 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" style="width:14px;height:14px;display:inline-block;vertical-align:middle;">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
                <span>Full Width</span>
                <span style="font-size:10px; background:#22c55e; color:#ffffff; border-radius:4px; padding:1px 5px; margin-left:4px; font-weight:700; letter-spacing:0.5px;">ON</span>
            `;
        } else {
            btn.classList.add('hify-fw-off');
            btn.classList.remove('hify-fw-on');
            btn.title = 'Full Width: OFF — Click to unlock and expand table to full viewport width';
            btn.innerHTML = `
                <svg class="size-4 mr-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;display:inline-block;vertical-align:middle;">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
                <span>Full Width</span>
                <span style="font-size:10px; background:#71717a; color:#ffffff; border-radius:4px; padding:1px 5px; margin-left:4px; font-weight:700; letter-spacing:0.5px;">OFF</span>
            `;
        }
    }

    /**
     * Unlocks native StockAnalysis Full Width buttons: removes lock icon, unhides on all screens,
     * intercepts clicks to bypass the Pro paywall, and toggles full screen width smoothly.
     */
    function unlockStockAnalysisFullWidthButtons() {
        if (!isStockAnalysis) return;
        ensureFullWidthStyles();

        const candidates = Array.from(document.querySelectorAll('button')).filter(btn => {
            const text = (btn.innerText || btn.textContent || '').trim().toLowerCase();
            const title = (btn.getAttribute('title') || '').toLowerCase();
            return text.includes('full width') || title.includes('full width');
        });

        candidates.forEach(btn => {
            btn.classList.add('hify-unlocked-fw-btn');
            btn.classList.remove('hidden', 'xxxl:flex');

            // Remove native lock SVG icon
            const lockSvg = btn.querySelector('svg.override-icon, svg path[d*="M5 9V7a5"]');
            if (lockSvg) {
                const svgEl = lockSvg.closest('svg') || lockSvg;
                svgEl.remove();
            }

            if (!btn.dataset.hifyFwUnlocked) {
                btn.dataset.hifyFwUnlocked = 'true';

                // Intercept click at capture phase to completely bypass StockAnalysis's paywall redirect
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();

                    isFullWidth = !isFullWidth;
                    try {
                        localStorage.setItem('hify_sa_fullwidth', isFullWidth ? 'true' : 'false');
                    } catch (err) {}

                    applyFullWidthLayout(isFullWidth);
                    candidates.forEach(b => updateFwButtonAppearance(b));
                    updatePillUI();
                }, true);
            }

            updateFwButtonAppearance(btn);
        });
    }

    /**
     * Line Item Classification under US GAAP & Financial Platforms
     */
    function categorizeRowName(rawName) {
        if (!rawName) return { type: 'OTHER', isExpense: false, isReverse: false, isOutlier: false };
        const n = rawName.toLowerCase().replace(/[^a-z0-9&\s\/]/g, ' ').replace(/\s+/g, ' ').trim();

        // 1. Top-Line Revenue
        if (n.includes('revenue') || n.includes('sales') || n.includes('turnover')) {
            if (n.includes('growth') || n.includes('cagr') || n.includes('%') || n.includes('change')) {
                return { type: 'GROWTH_PCT', isExpense: false, isReverse: false, isOutlier: false };
            }
            if (n.includes('cost of') || n.includes('cogs')) {
                return { type: 'COGS', isExpense: true, isReverse: false, isOutlier: false };
            }
            return { type: 'REVENUE', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 2. Direct Cost of Goods / Production
        if (n.includes('cost of') || n.includes('cogs') || n.includes('cost of revenue') || n.includes('cost of goods')) {
            return { type: 'COGS', isExpense: true, isReverse: false, isOutlier: false };
        }

        // 3. Gross Profit & Margin
        if (n.includes('gross profit') || n.includes('gross income')) {
            if (n.includes('margin') || n.includes('%')) {
                return { type: 'MARGIN', isExpense: false, isReverse: false, isOutlier: false };
            }
            return { type: 'GROSS_PROFIT', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 4. Operating Expenses (SG&A, R&D, Total Opex)
        if (n.includes('selling') || n.includes('sg&a') || n.includes('sga') ||
            n.includes('research') || n.includes('r&d') || n.includes('operating expense') ||
            n.includes('general and admin') || n.includes('operating cost')) {
            return { type: 'OPEX', isExpense: true, isReverse: false, isOutlier: false };
        }

        // 5. Operating Profit / EBITDA / Operating Income
        if (n.includes('operating income') || n.includes('operating profit') || n.includes('ebit') || n.includes('ebitda')) {
            if (n.includes('margin') || n.includes('%')) {
                return { type: 'MARGIN', isExpense: false, isReverse: false, isOutlier: false };
            }
            return { type: 'OPERATING_PROFIT', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 6. Finance Costs / Interest (Reverse: lower is better)
        if (n.includes('interest expense') || n.includes('net interest') || n.includes('finance cost') || n.includes('borrowing cost')) {
            return { type: 'INTEREST', isExpense: false, isReverse: true, isOutlier: false };
        }

        // 7. Depreciation & Amortization (Reverse: lower is better)
        if (n.includes('depreciation') || n.includes('d&a')) {
            return { type: 'DEPRECIATION', isExpense: false, isReverse: true, isOutlier: false };
        }

        // 8. Non-Operating Shocks / Other Income / Unusual Items
        if (n.includes('unusual item') || n.includes('restructuring') || n.includes('impairment') ||
            n.includes('foreign exchange') || n.includes('non operating') || n.includes('other income')) {
            return { type: 'OTHER_SHOCK', isExpense: false, isReverse: false, isOutlier: true };
        }

        // 9. Pre-Tax Income
        if (n.includes('pretax') || n.includes('before tax') || n.includes('ebt')) {
            return { type: 'PRETAX', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 10. Taxes
        if (n.includes('tax expense') || n.includes('income tax') || n.includes('provision for tax')) {
            return { type: 'TAX', isExpense: false, isReverse: true, isOutlier: false };
        }

        // 11. Bottom-Line Net Income (PAT)
        if (n.includes('net income') || n.includes('net profit') || n.includes('net loss') ||
            n.includes('net earnings') || n.includes('continuing operation')) {
            if (n.includes('margin') || n.includes('%')) {
                return { type: 'MARGIN', isExpense: false, isReverse: false, isOutlier: false };
            }
            return { type: 'NET_INCOME', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 12. EPS & Shares
        if (n.includes('eps') || n.includes('per share')) {
            return { type: 'EPS', isExpense: false, isReverse: false, isOutlier: false };
        }

        // 13. Free Cash Flow
        if (n.includes('free cash flow') || n.includes('fcf')) {
            return { type: 'FCF', isExpense: false, isReverse: false, isOutlier: false };
        }

        return { type: 'OTHER', isExpense: false, isReverse: false, isOutlier: false };
    }

    /**
     * Parses numeric strings across all US platforms:
     * Handles: "$416.16B", "$27.0B", "$96,221", "($129M)", "-129", "17.26%", "416,161,000,000", "$383.29B\n+5.2%"
     */
    function parseNum(rawStr) {
        if (!rawStr) return null;
        // Take the primary first line if multi-line (e.g. "$383.29B\n+5.2%")
        const line = String(rawStr).trim().split(/[\n\r]+/)[0].trim();
        let s = line.replace(/[\$,₹,€,£\s%,]/g, '').trim();
        if (!s || s === '-' || s === '—' || s === '–' || s === 'N/A' || s === 'n/a' || s === 'None') return null;

        let isNegative = false;
        if (s.startsWith('(') && s.endsWith(')')) {
            isNegative = true;
            s = s.substring(1, s.length - 1).trim();
        } else if (s.startsWith('-')) {
            isNegative = true;
            s = s.substring(1).trim();
        }

        let multiplier = 1;
        if (/[tT]$/.test(s)) {
            multiplier = 1e12;
            s = s.slice(0, -1);
        } else if (/[bB]$/.test(s)) {
            multiplier = 1e9;
            s = s.slice(0, -1);
        } else if (/[mM]$/.test(s)) {
            multiplier = 1e6;
            s = s.slice(0, -1);
        } else if (/[kK]$/.test(s)) {
            multiplier = 1e3;
            s = s.slice(0, -1);
        }

        const val = parseFloat(s);
        if (isNaN(val)) return null;
        const finalVal = val * multiplier;
        return isNegative ? -Math.abs(finalVal) : finalVal;
    }

    /**
     * Parses period headers: e.g. "Q3 2026", "2025", "FY25", "Jan '25", "TTM", "LTM"
     */
    function parsePeriodScore(headerText) {
        if (!headerText) return null;
        const text = String(headerText).trim().split(/[\n\r]+/)[0].trim();
        if (/^(ttm|ltm)\b/i.test(text)) return 999999;

        // Quarter match: e.g. "Q3 2026", "3Q 2026", "2026 Q3"
        const qm = text.match(/Q([1-4])\s*['"]?(\d{2,4})/i) || text.match(/(\d{2,4})\s*Q([1-4])/i);
        if (qm) {
            let q = parseInt(qm[1] || qm[2], 10);
            let yr = parseInt(qm[2] || qm[1], 10);
            if (yr < 100) yr += 2000;
            return yr * 4 + q;
        }

        // ISO Date: e.g. "2025-01"
        const ymIso = text.match(/\b(20\d\d)-(0[1-9]|1[0-2])\b/);
        if (ymIso) {
            const yr = parseInt(ymIso[1], 10);
            const m = parseInt(ymIso[2], 10);
            return yr * 4 + Math.ceil(m / 3);
        }

        // Month Year: e.g. "Oct '25", "Jul 2025"
        const mym = text.match(/([A-Za-z]{3})[\s']+([2-9]\d)/i) || text.match(/([A-Za-z]{3})\s*(\d{4})/i);
        if (mym) {
            let yr = parseInt(mym[2], 10);
            if (yr < 100) yr += 2000;
            const m = mym[1].toLowerCase();
            const q = (m === 'jan' || m === 'feb' || m === 'mar') ? 1 :
                      (m === 'apr' || m === 'may' || m === 'jun') ? 2 :
                      (m === 'jul' || m === 'aug' || m === 'sep') ? 3 : 4;
            return yr * 4 + q;
        }

        // 4-digit Year: e.g. "2025", "FY2025", "2025Y"
        const y4 = text.match(/\b(19\d\d|20\d\d)\b/);
        if (y4) return parseInt(y4[1], 10) * 4;

        // 2-digit Fiscal Year: e.g. "FY25", "FY 25", "'25"
        const y2 = text.match(/FY\s*['"]?([0-3]\d)\b/i) || text.match(/'([0-3]\d)\b/);
        if (y2) return (2000 + parseInt(y2[1], 10)) * 4;

        return null;
    }

    /**
     * Applies styling to cell and transparentizes inner wrappers for full visibility
     */
    function applyHighlight(cell, bgColor, textColor, isBold, tooltip) {
        if (!cell) return;
        cell.style.setProperty('background-color', bgColor, 'important');
        if (textColor) cell.style.setProperty('color', textColor, 'important');
        if (isBold) cell.style.setProperty('font-weight', 'bold', 'important');
        if (tooltip) cell.title = tooltip;

        // Transparentize nested divs and spans to prevent frameworks from occluding color
        const inners = cell.querySelectorAll('div, span, p');
        inners.forEach(el => {
            el.style.setProperty('background-color', 'transparent', 'important');
            if (textColor) el.style.setProperty('color', textColor, 'important');
            if (isBold) el.style.setProperty('font-weight', 'bold', 'important');
        });
    }

    /**
     * Cleans text from row label cell (removes SVGs, carets, tooltips, buttons)
     */
    function getCleanRowLabel(cell) {
        if (!cell) return '';
        try {
            const clone = cell.cloneNode(true);
            clone.querySelectorAll('svg, button, [aria-hidden="true"], .tooltip, .hidden').forEach(el => el.remove());
            return (clone.innerText || clone.textContent || '').replace(/[\n\r\t]+/g, ' ').trim();
        } catch (e) {
            return (cell.innerText || '').replace(/[\n\r\t]+/g, ' ').trim();
        }
    }

    /**
     * Universal Table Processor: Handles both Unified Tables and Split Tables
     */
    function processFinancialTable(dataTable, labelTable = null) {
        if (!dataTable) return;

        // StockAnalysis Layout Unlocker: Ensure table container is full width and unlock toolbar buttons
        if (isStockAnalysis) {
            applyFullWidthLayout(isFullWidth);
            unlockStockAnalysisFullWidthButtons();
        }

        const isSplit = Boolean(labelTable);
        const isUnified = !isSplit;
        const dataColStart = isUnified ? 1 : 0;

        // 1. Locate Headers
        let headerRow = null;
        const thead = dataTable.querySelector('thead');
        if (thead) headerRow = thead.querySelector('tr');

        const allDataRows = Array.from(dataTable.querySelectorAll('tbody tr, tr, [role="row"]'));
        if (allDataRows.length === 0) return;

        // If no thead, check if first row is a header row (contains period scores or TH elements)
        if (!headerRow && allDataRows.length > 0) {
            const firstRowCells = Array.from(allDataRows[0].querySelectorAll('th, td, [role="cell"], [role="columnheader"]'));
            const hasHeaderScore = firstRowCells.some(c => parsePeriodScore(c.innerText) !== null);
            const hasHeaderTags = firstRowCells.some(c => c.tagName === 'TH' || c.getAttribute('role') === 'columnheader');
            if (hasHeaderScore || hasHeaderTags) {
                headerRow = allDataRows[0];
            }
        }

        // Locate Data Rows (preserve row 0 if it is a genuine data row like Revenue)
        const dataRows = headerRow ? allDataRows.filter(r => r !== headerRow) : allDataRows;
        if (dataRows.length === 0) return;

        // Extract Column Headers
        let headers = [];
        if (headerRow) {
            const headerCells = Array.from(headerRow.querySelectorAll('th, td, [role="columnheader"]'));
            headers = headerCells.map(c => (c.innerText || '').trim());
        }

        // Sibling Label Rows (for split sticky tables on roic.ai)
        let labelRows = [];
        if (labelTable) {
            let lHeaderRow = labelTable.querySelector('thead tr');
            const allLabelRows = Array.from(labelTable.querySelectorAll('tbody tr, tr, [role="row"]'));
            if (!lHeaderRow && allLabelRows.length > 0 && headerRow) {
                // If data table had an explicit header row, match label table's header row
                lHeaderRow = allLabelRows[0];
            }
            labelRows = lHeaderRow ? allLabelRows.filter(r => r !== lHeaderRow) : allLabelRows;
        }

        // Fallback column count if headers row was not embedded
        if (headers.length === 0 && dataRows.length > 0) {
            const firstCells = Array.from(dataRows[0].querySelectorAll('td, th, [role="cell"]'));
            for (let c = 0; c < firstCells.length; c++) {
                headers.push(`Col ${c}`);
            }
        }

        if (headers.length < dataColStart + 1) return;

        // 3. Build Col -> Predecessor Map (Chronology-Aware)
        const colPredecessorMap = {};
        const periodScores = headers.map(h => parsePeriodScore(h));

        // Determine chronological direction across columns
        const validScoreCols = [];
        for (let i = dataColStart; i < headers.length; i++) {
            if (periodScores[i] !== null && periodScores[i] < 999990) { // exclude TTM/LTM for trend check
                validScoreCols.push({ col: i, score: periodScores[i] });
            }
        }

        let isOldestToNewest = true; // Default for roic.ai and Screener (Left to Right = 2015 -> 2024)
        if (validScoreCols.length >= 2) {
            const first = validScoreCols[0].score;
            const last = validScoreCols[validScoreCols.length - 1].score;
            isOldestToNewest = last > first;
        }

        for (let i = dataColStart; i < headers.length; i++) {
            const curScore = periodScores[i];
            if (curScore !== null) {
                let bestIdx = -1;
                let bestDiff = Infinity;
                for (let j = dataColStart; j < headers.length; j++) {
                    if (i === j) continue;
                    const otherScore = periodScores[j];
                    if (otherScore !== null && otherScore < curScore) {
                        const diff = curScore - otherScore;
                        if (diff < bestDiff) {
                            bestDiff = diff;
                            bestIdx = j;
                        }
                    }
                }
                colPredecessorMap[i] = bestIdx;
            } else {
                // Directional Fallback:
                // Oldest-to-Newest (roic.ai / Screener): prior period is to the LEFT (i - 1)
                // Newest-to-Oldest (StockAnalysis): prior period is to the RIGHT (i + 1)
                if (isOldestToNewest) {
                    colPredecessorMap[i] = (i - 1 >= dataColStart) ? i - 1 : -1;
                } else {
                    colPredecessorMap[i] = (i + 1 < headers.length) ? i + 1 : -1;
                }
            }
        }

        // 4. Map Revenue Baseline across periods (for Expense % of Revenue ratio)
        const revenueMap = {};
        dataRows.forEach((row, rowIdx) => {
            const cells = Array.from(row.querySelectorAll('td, th, [role="cell"]'));
            if (cells.length < dataColStart + 1) return;

            let rowLabel = '';
            if (isUnified) {
                rowLabel = getCleanRowLabel(cells[0]);
            } else if (labelRows[rowIdx]) {
                const lCells = Array.from(labelRows[rowIdx].querySelectorAll('td, th, [role="cell"]'));
                if (lCells.length > 0) rowLabel = getCleanRowLabel(lCells[0]);
            }

            const cat = categorizeRowName(rowLabel);
            if (cat.type === 'REVENUE') {
                for (let col = dataColStart; col < cells.length; col++) {
                    const val = parseNum(cells[col].innerText);
                    if (val !== null && val > 0) {
                        if (!revenueMap[col] || rowLabel.toLowerCase().includes('total') || val > revenueMap[col]) {
                            revenueMap[col] = val;
                        }
                    }
                }
            }
        });

        // 5. Evaluate and Highlight each row
        dataRows.forEach((row, rowIdx) => {
            const cells = Array.from(row.querySelectorAll('td, th, [role="cell"]'));
            if (cells.length < dataColStart + 1) return;

            let rowLabel = '';
            if (isUnified) {
                rowLabel = getCleanRowLabel(cells[0]);
            } else if (labelRows[rowIdx]) {
                const lCells = Array.from(labelRows[rowIdx].querySelectorAll('td, th, [role="cell"]'));
                if (lCells.length > 0) rowLabel = getCleanRowLabel(lCells[0]);
            }

            if (!rowLabel && isUnified) return;
            const cat = categorizeRowName(rowLabel);

            const rowVals = [];
            for (let col = dataColStart; col < cells.length; col++) {
                const cell = cells[col];
                const rawVal = parseNum(cell.innerText);
                if (rawVal !== null) {
                    const rev = revenueMap[col];
                    const ratio = (cat.isExpense && rev && rev > 0) ? (Math.abs(rawVal) / rev) * 100 : rawVal;
                    rowVals.push({ cell, col, val: rawVal, ratio });
                }
            }

            if (rowVals.length === 0) return;

            // A. Non-Operating Outlier / Exceptional Shocks
            if (cat.isOutlier) {
                const vals = rowVals.map(r => Math.abs(r.val)).sort((a, b) => a - b);
                const n = vals.length;
                const med = vals[Math.floor(n * 0.5)];
                const q3 = vals[Math.floor(n * 0.75)];
                const shockThreshold = Math.max(med * 2.5, q3 * 1.5, 10);

                rowVals.forEach(({ cell, val }) => {
                    const absV = Math.abs(val);
                    if (absV >= shockThreshold && absV > 5) {
                        applyHighlight(cell, COLORS.darkYellow, COLORS.textDark, true, `HIFY Outlier Shock: ${val} (Non-Operating Distortion)`);
                    } else if (absV >= med * 1.5 && absV > 2) {
                        applyHighlight(cell, COLORS.lightYellow, COLORS.textDark, false, `HIFY Elevated Non-Operating Item: ${val}`);
                    }
                });
                return;
            }

            // B. Period-over-Period (QoQ / YoY) Comparison
            rowVals.forEach(({ cell, col, val, ratio }) => {
                const prevCol = colPredecessorMap[col];
                if (prevCol !== -1 && prevCol !== undefined && prevCol < cells.length) {
                    const prevCell = cells[prevCol];
                    const prevVal = parseNum(prevCell.innerText);
                    if (prevVal !== null) {
                        if (cat.isExpense) {
                            // User Rule for Expense (Matching Screener P&L):
                            // Calculate % of expense in revenue.
                            // When increasing -> mark red (#ffcccc)
                            // When decreasing -> mark yellow (#fff9c4)
                            const prevRev = revenueMap[prevCol];
                            const prevRatio = (prevRev && prevRev > 0) ? (Math.abs(prevVal) / prevRev) * 100 : prevVal;

                            if (ratio > prevRatio) {
                                applyHighlight(cell, COLORS.lightRed, COLORS.textDark, false, `Expense Increased: ${ratio.toFixed(1)}% of Revenue (Prior: ${prevRatio.toFixed(1)}%)`);
                            } else if (ratio < prevRatio) {
                                applyHighlight(cell, COLORS.lightYellow, COLORS.textDark, false, `Expense Decreased: ${ratio.toFixed(1)}% of Revenue (Prior: ${prevRatio.toFixed(1)}%)`);
                            }
                        } else if (cat.isReverse) {
                            // Reverse logic for Interest, Depreciation, Tax:
                            // If cost increases -> light red (#ffcccc)
                            // If cost decreases -> light green (#d1ffd1)
                            const absCur = Math.abs(val);
                            const absPrev = Math.abs(prevVal);
                            if (absCur < absPrev) {
                                applyHighlight(cell, COLORS.lightGreen, COLORS.textDark, false, `Cost Reduced: ${val} vs Prior ${prevVal}`);
                            } else if (absCur > absPrev) {
                                applyHighlight(cell, COLORS.lightRed, COLORS.textDark, false, `Cost Increased: ${val} vs Prior ${prevVal}`);
                            }
                        } else {
                            // Standard positive parameters (Revenue, Gross Profit, Operating Income, Net Income, EPS):
                            // If increases YoY -> light green (#d1ffd1)
                            if (val > prevVal) {
                                applyHighlight(cell, COLORS.lightGreen, COLORS.textDark, false, `YoY Growth: ${val} vs Prior ${prevVal}`);
                            }
                        }
                    }
                }
            });

            // C. All-Time Peak / Row Extremes (Historical ATH)
            if (cat.isExpense) {
                // Peak expense % is worst drag -> dark red (#dc3545, bold white text)
                const max = rowVals.reduce((p, c) => (p.ratio > c.ratio ? p : c));
                applyHighlight(max.cell, COLORS.darkRed, COLORS.textWhite, true, `Historical Peak Drag: ${max.ratio.toFixed(1)}% of Revenue`);

                // Lowest expense % is optimal efficiency -> dark green (#28a745, bold white text)
                const min = rowVals.reduce((p, c) => (p.ratio < c.ratio ? p : c));
                if (min !== max) {
                    applyHighlight(min.cell, COLORS.darkGreen, COLORS.textWhite, true, `Optimal Efficiency (Lowest Drag): ${min.ratio.toFixed(1)}% of Revenue`);
                }
            } else if (cat.isReverse) {
                // Lowest cost is best -> dark green (#28a745, bold white text)
                const min = rowVals.reduce((p, c) => (Math.abs(p.val) < Math.abs(c.val) ? p : c));
                applyHighlight(min.cell, COLORS.darkGreen, COLORS.textWhite, true, `Historical Lowest Cost: ${min.val}`);

                // Highest cost is worst drag -> dark red (#dc3545, bold white text)
                const max = rowVals.reduce((p, c) => (Math.abs(p.val) > Math.abs(c.val) ? p : c));
                if (max !== min) {
                    applyHighlight(max.cell, COLORS.darkRed, COLORS.textWhite, true, `Historical Highest Cost Drag: ${max.val}`);
                }
            } else {
                // Standard positive items: Absolute ATH peak -> Dark Green (#28a745, bold white text)
                const max = rowVals.reduce((p, c) => (p.val > c.val ? p : c));
                applyHighlight(max.cell, COLORS.darkGreen, COLORS.textWhite, true, `HIFY All-Time Peak (ATH): ${max.val}`);
            }
        });
    }

    /**
     * Debounced scan across all table selectors
     */
    let scanTimer = null;
    function triggerScan() {
        if (!isEnabled) return;
        if (scanTimer) clearTimeout(scanTimer);
        scanTimer = setTimeout(scanAndHighlightAll, 100);
    }

    function scanAndHighlightAll() {
        if (isStockAnalysis) {
            applyFullWidthLayout(isFullWidth);
            unlockStockAnalysisFullWidthButtons();
        }

        if (!isEnabled) return;

        // 1. StockAnalysis.com table selectors
        const saTables = document.querySelectorAll('table#main-table-main, table#main-table-additional-metrics, table.financials-table, table[data-test="financials-table"]');
        saTables.forEach(t => processFinancialTable(t));

        // 2. roic.ai split table pairs & unified tables
        const allTables = Array.from(document.querySelectorAll('table, [role="table"], [role="grid"]'));
        
        // Find if there is a split table layout (one table with 1 column, paired with table of >= 2 columns)
        for (let i = 0; i < allTables.length; i++) {
            const t = allTables[i];
            const rows = Array.from(t.querySelectorAll('tbody tr, tr, [role="row"]'));
            if (rows.length === 0) continue;

            const firstRowCells = Array.from(rows[0].querySelectorAll('th, td, [role="cell"], [role="columnheader"]'));
            if (firstRowCells.length === 1 && i + 1 < allTables.length) {
                const companion = allTables[i + 1];
                const cRows = Array.from(companion.querySelectorAll('tbody tr, tr, [role="row"]'));
                if (cRows.length > 0) {
                    const cFirstRowCells = Array.from(cRows[0].querySelectorAll('th, td, [role="cell"], [role="columnheader"]'));
                    if (cFirstRowCells.length >= 2) {
                        processFinancialTable(companion, t);
                        i++; // Skip companion since it has been processed
                        continue;
                    }
                }
            }

            // Normal or Unified Table
            if (firstRowCells.length >= 2) {
                processFinancialTable(t);
            }
        }
    }

    /**
     * Synchronizes Floating Status Badge / Toggle Pill UI elements
     */
    function updatePillUI() {
        const pill = document.getElementById('hify-us-pill');
        if (!pill) return;

        const pnlText = pill.querySelector('#hify-pnl-status-text');
        const pnlDot = pill.querySelector('#hify-pnl-status-dot');
        if (pnlText) pnlText.textContent = `US P&L Pro: ${isEnabled ? 'ON' : 'OFF'}`;
        if (pnlDot) {
            pnlDot.style.background = isEnabled ? '#22C55E' : '#71717A';
            pnlDot.style.boxShadow = isEnabled ? '0 0 6px #22C55E' : 'transparent';
        }

        const fwChip = pill.querySelector('#hify-toggle-fullwidth');
        if (fwChip) {
            fwChip.style.color = isFullWidth ? '#22C55E' : '#A1A1AA';
            const fwText = fwChip.querySelector('span');
            if (fwText) fwText.textContent = `Full Width: ${isFullWidth ? 'ON' : 'OFF'}`;
        }
    }

    /**
     * Injects Floating Status Badge / Toggle Pill
     */
    function injectToggleToolbar() {
        if (document.getElementById('hify-us-pill')) {
            updatePillUI();
            return;
        }

        const pill = document.createElement('div');
        pill.id = 'hify-us-pill';
        pill.innerHTML = `
            <div style="position: fixed; bottom: 18px; right: 18px; z-index: 999999; display: flex; align-items: center; gap: 8px; background: #18181B; color: #F4F4F5; border: 1px solid #3F3F46; padding: 6px 14px; border-radius: 9999px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; box-shadow: 0 4px 14px rgba(0,0,0,0.4); user-select: none;">
                <div id="hify-toggle-pnl" style="display: flex; align-items: center; gap: 6px; cursor: pointer;" title="Toggle P&L Highlighting ON/OFF">
                    <span id="hify-pnl-status-dot" style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${isEnabled ? '#22C55E' : '#71717A'}; box-shadow: 0 0 6px ${isEnabled ? '#22C55E' : 'transparent'};"></span>
                    <span style="font-weight: 700; color: #F59E0B; letter-spacing: 0.5px;">HIFY</span>
                    <span id="hify-pnl-status-text" style="font-weight: 600;">US P&L Pro: ${isEnabled ? 'ON' : 'OFF'}</span>
                </div>
                ${isStockAnalysis ? `
                <span style="color: #52525B; font-weight: 300;">|</span>
                <div id="hify-toggle-fullwidth" style="display: flex; align-items: center; gap: 5px; cursor: pointer; color: ${isFullWidth ? '#22C55E' : '#A1A1AA'}; font-weight: 600;" title="Toggle Full Width Mode (Unlocked by HIFY Pro)">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                    <span>Full Width: ${isFullWidth ? 'ON' : 'OFF'}</span>
                </div>
                ` : ''}
            </div>
        `;

        const pnlBtn = pill.querySelector('#hify-toggle-pnl');
        if (pnlBtn) {
            pnlBtn.addEventListener('click', () => {
                isEnabled = !isEnabled;
                try { localStorage.setItem('hify_us_highlighter_enabled', isEnabled ? 'true' : 'false'); } catch (e) {}
                updatePillUI();
                if (isEnabled) {
                    scanAndHighlightAll();
                } else {
                    location.reload();
                }
            });
        }

        if (isStockAnalysis) {
            const fwBtn = pill.querySelector('#hify-toggle-fullwidth');
            if (fwBtn) {
                fwBtn.addEventListener('click', () => {
                    isFullWidth = !isFullWidth;
                    try { localStorage.setItem('hify_sa_fullwidth', isFullWidth ? 'true' : 'false'); } catch (e) {}
                    applyFullWidthLayout(isFullWidth);
                    unlockStockAnalysisFullWidthButtons();
                    updatePillUI();
                });
            }
        }

        document.body.appendChild(pill);
    }

    // Attach listeners
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            if (isStockAnalysis) {
                applyFullWidthLayout(isFullWidth);
                unlockStockAnalysisFullWidthButtons();
            }
            triggerScan();
            injectToggleToolbar();
        });
    } else {
        if (isStockAnalysis) {
            applyFullWidthLayout(isFullWidth);
            unlockStockAnalysisFullWidthButtons();
        }
        triggerScan();
        injectToggleToolbar();
    }

    // Horizontal Scroll & Window Scroll Listeners (Highlights all 20+ years/quarters as user scrolls)
    window.addEventListener('scroll', triggerScan, { passive: true });
    document.addEventListener('scroll', triggerScan, { passive: true, capture: true });

    // Dynamic SPA & Tab Switching Observer
    const observer = new MutationObserver(() => {
        triggerScan();
    });
    observer.observe(document.body, { childList: true, subtree: true });

})();
