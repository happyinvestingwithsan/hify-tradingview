/**
 * HIFY Nexus Pro - StockResearch.app Valuation Enhancer
 * Dynamically computes and injects:
 * - 3-Year Median P/E
 * - 3-Year Low to High
 * - 10-Year Low to High
 * Directly into the primary valuation metric grid on https://*.stockresearch.app/stocks/*
 */

(function () {
    'use strict';

    if (window.__HIFY_STOCKRESEARCH_INJECTED__) return;
    window.__HIFY_STOCKRESEARCH_INJECTED__ = true;

    console.log('[HIFY StockResearch] Initializing Valuation Enhancer...');

    function calculateStats(html) {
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

            const getPeriodStats = (years) => {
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
                y3: getPeriodStats(3),
                y5: getPeriodStats(5),
                y10: getPeriodStats(10)
            };
        } catch (e) {
            console.warn('[HIFY StockResearch] Error parsing valuation series:', e);
            return null;
        }
    }

    function injectMetrics() {
        const path = window.location.pathname;
        if (!path.startsWith('/stocks/')) return;

        // Find primary valuation dl container
        const dls = Array.from(document.querySelectorAll('dl'));
        const targetDl = dls.find(dl => dl.textContent.includes('5-year median') || dl.textContent.includes('10-year median'));
        if (!targetDl) return;

        // Check if already injected
        if (targetDl.querySelector('[data-hify-sr-metric]')) return;

        const html = document.documentElement.innerHTML;
        const stats = calculateStats(html);
        if (!stats) return;

        console.log('[HIFY StockResearch] Valuation stats calculated:', stats);

        const badgeHtml = `<span style="display: inline-flex; align-items: center; font-size: 9px; font-weight: 700; color: #F59E0B; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 3px; padding: 0 4px; line-height: 14px; margin-left: 5px; vertical-align: middle;">HIFY</span>`;

        // Create metric tiles
        const tiles = [];

        if (stats.y3) {
            // 1. 3-Year Median
            const div3m = document.createElement('div');
            div3m.setAttribute('data-hify-sr-metric', '3y-median');
            div3m.innerHTML = `
                <dt class="text-muted-foreground flex items-center">
                    <span>3-year median</span>
                    ${badgeHtml}
                </dt>
                <dd class="mt-0.5 font-semibold tabular-nums text-foreground">${stats.y3.median.toFixed(1)}×</dd>
            `;
            tiles.push(div3m);

            // 2. 3-Year Low to High
            const div3r = document.createElement('div');
            div3r.setAttribute('data-hify-sr-metric', '3y-range');
            div3r.innerHTML = `
                <dt class="text-muted-foreground flex items-center">
                    <span>3-year low to high</span>
                    ${badgeHtml}
                </dt>
                <dd class="mt-0.5 font-semibold tabular-nums text-foreground">${stats.y3.low.toFixed(1)}× to ${stats.y3.high.toFixed(1)}×</dd>
            `;
            tiles.push(div3r);
        }

        if (stats.y10) {
            // 3. 10-Year Low to High
            const div10r = document.createElement('div');
            div10r.setAttribute('data-hify-sr-metric', '10y-range');
            div10r.innerHTML = `
                <dt class="text-muted-foreground flex items-center">
                    <span>10-year low to high</span>
                    ${badgeHtml}
                </dt>
                <dd class="mt-0.5 font-semibold tabular-nums text-foreground">${stats.y10.low.toFixed(1)}× to ${stats.y10.high.toFixed(1)}×</dd>
            `;
            tiles.push(div10r);
        }

        // Adjust grid layout classes if needed so items wrap cleanly
        targetDl.classList.remove('sm:grid-cols-4');
        targetDl.classList.add('sm:grid-cols-4', 'lg:grid-cols-7');

        // Append tiles
        tiles.forEach(tile => targetDl.appendChild(tile));
        console.log('[HIFY StockResearch] Successfully injected 3Y & 10Y metrics.');
    }

    // Floating HIFY Pro status pill
    function injectFloatingPill() {
        if (document.getElementById('hify-sr-pill')) return;

        const pill = document.createElement('div');
        pill.id = 'hify-sr-pill';
        pill.innerHTML = `
            <div style="position: fixed; bottom: 18px; right: 18px; z-index: 999999; display: flex; align-items: center; gap: 8px; background: #18181B; color: #F4F4F5; border: 1px solid #3F3F46; padding: 6px 14px; border-radius: 9999px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; box-shadow: 0 4px 14px rgba(0,0,0,0.4); user-select: none;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #22C55E; box-shadow: 0 0 6px #22C55E;"></span>
                <span style="font-weight: 700; color: #F59E0B; letter-spacing: 0.5px;">HIFY</span>
                <span style="font-weight: 600;">Valuation Pro: Active</span>
            </div>
        `;
        document.body.appendChild(pill);
    }

    // Run trigger
    function triggerScan() {
        injectMetrics();
        injectFloatingPill();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', triggerScan);
    } else {
        triggerScan();
    }

    // Observer for dynamic Next.js navigation & re-renders
    let lastUrl = window.location.href;
    const observer = new MutationObserver(() => {
        if (window.location.href !== lastUrl) {
            lastUrl = window.location.href;
            setTimeout(triggerScan, 300);
            setTimeout(triggerScan, 1000);
        } else {
            const dl = Array.from(document.querySelectorAll('dl')).find(d => d.textContent.includes('5-year median'));
            if (dl && !dl.querySelector('[data-hify-sr-metric]')) {
                injectMetrics();
            }
        }
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

})();
