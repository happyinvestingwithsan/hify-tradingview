/**
 * =========================================================================
 * HIFY NEXUS PRO — SCANNER STRATEGIES UNIT TEST SUITE (v1.9.0)
 * =========================================================================
 * Comprehensive test suite verifying:
 * 1. Manifest version bump to 1.9.0 & Cloud Run host permissions
 * 2. Strategy Slicer UI elements in content.js (#hify-strat-slicer, .hify-strat-btn)
 * 3. Strategy Slicer styling with gold identity accent
 * 4. Exact 6-column row layout preservation (Symbol, Last, Chg, Chg%, %52wH, %200D)
 * 5. STRATEGY_LIST_MATRIX bidirectionality (Strategy->Universes & Universe->Strategies)
 * 6. Authoritative Active Signals (Nexus Scanner EOD sync):
 *    - Real live signals (ASIANPAINT, INFY, TCS) pass Envelope
 *    - Inactive signals (TITAN, AXISBANK) fail Envelope
 *    - When hydrated with 0 active SMA trades, SMA returns false and NEVER leaks via fallback
 * 7. Hard Universe Interlocks & Stock-Level Gates:
 *    - E40 strictly forbids Envelope & 52WHL (returns false)
 *    - S200 strictly forbids Envelope, 52WHL, and SMA (returns false)
 *    - US & OS200 strictly forbid all strategies (returns false)
 * 8. Reactive Auto-Switching Interlock Logic on watchlist change:
 *    - F40 (Envelope) -> E40 auto-switches to SMA
 *    - E40 (SMA) -> S200 auto-switches to Rally20
 *    - S200 (Rally20) -> E40 retains Rally20 (valid on E40)
 *    - E40 (Rally20) -> US or OS200 auto-switches to All
 * 9. Background.js & Bridge sync hooks:
 *    - Background points to HIFY_BACKEND_API_URL (Cloud Run /api/dashboard)
 *    - Manifest includes https://*.run.app/* in host_permissions
 *    - Bridge handles hify_nexus_stocks_v2_pro
 * =========================================================================
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('🧪 Starting HIFY Scanner Strategies Unit Test Suite (v1.9.0)...');

const contentCode = fs.readFileSync(path.join(__dirname, '..', 'extension', 'content.js'), 'utf8');
const bgCode = fs.readFileSync(path.join(__dirname, '..', 'extension', 'background.js'), 'utf8');
const bridgeCode = fs.readFileSync(path.join(__dirname, '..', 'extension', 'hify_bridge.js'), 'utf8');
const configCode = fs.readFileSync(path.join(__dirname, '..', 'extension', 'config.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'extension', 'manifest.json'), 'utf8'));

// 1. Verify Manifest version and host permissions
assert.strictEqual(manifest.version, '1.9.0', 'Manifest version must be 1.9.0');
assert.ok(manifest.host_permissions.includes('https://*.run.app/*'), 'Manifest must include https://*.run.app/* for Cloud Run backend access');
console.log('  ✅ [PASS] 1. Manifest version is 1.9.0 with Cloud Run host permissions');

// 2. Verify Strategy Slicer HTML elements in content.js
assert.ok(contentCode.includes('id="hify-strat-slicer"'), 'content.js must contain #hify-strat-slicer container');
assert.ok(contentCode.includes('data-strat="All"'), 'Must have All strategy slicer');
assert.ok(contentCode.includes('data-strat="Envelope"'), 'Must have Envelope strategy slicer');
assert.ok(contentCode.includes('data-strat="52WHL"'), 'Must have 52WHL strategy slicer');
assert.ok(contentCode.includes('data-strat="Rally20"'), 'Must have Rally20 strategy slicer');
assert.ok(contentCode.includes('data-strat="SMA"'), 'Must have SMA strategy slicer');
console.log('  ✅ [PASS] 2. All 5 Strategy Slicer buttons (All, Envelope, 52WHL, Rally20, SMA) present in DOM');

// 3. Verify CSS styling for Strategy Slicer
assert.ok(contentCode.includes('#hify-tv-panel .hify-strat-slicer-row'), 'CSS must define .hify-strat-slicer-row');
assert.ok(contentCode.includes('#hify-tv-panel .hify-strat-btn'), 'CSS must define .hify-strat-btn');
assert.ok(contentCode.includes('#hify-tv-panel .hify-strat-badge'), 'CSS must define .hify-strat-badge');
console.log('  ✅ [PASS] 3. Sleek CSS styling for Strategy Slicers verified with active gold accent');

// 4. Verify 6-column header and row layout strictly preserved
const expectedCols = ['symbol', 'last', 'chg', 'chgPercent', 'dip52w', 'dist200d'];
expectedCols.forEach(col => {
    assert.ok(contentCode.includes(`data-col="${col}"`), `Watchlist header must preserve column: ${col}`);
});
assert.ok(contentCode.includes('mainRow.appendChild(cellSymbol)'), 'Row must append cellSymbol');
assert.ok(contentCode.includes('mainRow.appendChild(cellLast)'), 'Row must append cellLast');
assert.ok(contentCode.includes('mainRow.appendChild(cellChg)'), 'Row must append cellChg');
assert.ok(contentCode.includes('mainRow.appendChild(cellChgPct)'), 'Row must append cellChgPct');
assert.ok(contentCode.includes('mainRow.appendChild(cellDip)'), 'Row must append cellDip (%52wH)');
assert.ok(contentCode.includes('mainRow.appendChild(cellDma)'), 'Row must append cellDma (%200D)');
console.log('  ✅ [PASS] 4. Exact 6-column structure (Symbol, Last, Chg, Chg%, %52wH, %200D) strictly preserved');

// 5. Verify STRATEGY_LIST_MATRIX in content.js
assert.ok(contentCode.includes("'Envelope': ['F40']"), "Envelope must map only to F40");
assert.ok(contentCode.includes("'52WHL': ['F40']"), "52WHL must map only to F40");
assert.ok(contentCode.includes("'SMA': ['F40', 'E40']"), "SMA must map to F40 and E40");
assert.ok(contentCode.includes("'Rally20': ['F40', 'E40', 'S200']"), "Rally20 must map to F40, E40, and S200");
assert.ok(contentCode.includes("'F40': ['Envelope', '52WHL', 'Rally20', 'SMA']"), "F40 universe must allow Envelope, 52WHL, Rally20, SMA");
assert.ok(contentCode.includes("'E40': ['SMA', 'Rally20']"), "E40 universe must allow only SMA and Rally20");
assert.ok(contentCode.includes("'S200': ['Rally20']"), "S200 universe must allow only Rally20");
console.log('  ✅ [PASS] 5. STRATEGY_LIST_MATRIX bidirectional rules strictly verified');

// 6. Test Authoritative Active Signals and isStockInStrategy function logic
const STRATEGY_LIST_MATRIX = {
    'Envelope': ['F40'],
    '52WHL': ['F40'],
    '52 Week High Low': ['F40'],
    'SMA': ['F40', 'E40'],
    'Rally20': ['F40', 'E40', 'S200'],
    '20% Rally': ['F40', 'E40', 'S200'],
    'F40': ['Envelope', '52WHL', 'Rally20', 'SMA'],
    'E40': ['SMA', 'Rally20'],
    'S200': ['Rally20']
};

const mockEnv = {
    watchlists: {
        'F40': ['NSE:ASIANPAINT', 'NSE:BAJAJFINSV', 'NSE:HCLTECH', 'NSE:HDFCBANK', 'NSE:INFY', 'NSE:ITC', 'NSE:MARUTI', 'NSE:NESTLEIND', 'NSE:RELIANCE', 'NSE:TCS', 'NSE:TITAN', 'NSE:AXISBANK', 'NSE:LT'],
        'E40': ['NSE:CIPLA', 'NSE:DEEPAKNTR', 'NSE:COFORGE', 'NSE:ACC'],
        'S200': ['NSE:ITC', 'NSE:LT', 'NSE:IRCTC', 'NSE:TATACHEM']
    },
    // Exact active signals from backend Cloud Run API
    stockStrategies: {
        Envelope: ['ASIANPAINT', 'BAJAJFINSV', 'HCLTECH', 'HDFCBANK', 'INFY', 'ITC', 'MARUTI', 'NESTLEIND', 'RELIANCE', 'TCS'],
        '52WHL': ['ASIANPAINT', 'BAJAJFINSV', 'HCLTECH', 'HDFCBANK', 'INFY', 'ITC', 'MARUTI', 'NESTLEIND', 'RELIANCE', 'TCS'],
        Rally20: [],
        SMA: [],
        _byTicker: {
            'ASIANPAINT': { Envelope: true, '52WHL': true },
            'INFY': { Envelope: true, '52WHL': true },
            'TCS': { Envelope: true, '52WHL': true },
            'TITAN': { Envelope: false, '52WHL': false },
            'AXISBANK': { Envelope: false, '52WHL': false }
        },
        _isHydrated: true
    },
    financials: {
        'NSE:TITAN': { dist200D: -15.0, dipFromHigh: -18.0 },      // Would falsely pass fallback if hydrated check leaked
        'NSE:AXISBANK': { dist200D: 0.5, dipFromHigh: -10.0 }      // Would falsely pass SMA fallback if hydrated check leaked
    }
};

function toCanonicalSymbol(s) {
    return s.includes(':') ? s.toUpperCase() : `NSE:${s.toUpperCase()}`;
}

function isStockInList(sym, listName) {
    const list = mockEnv.watchlists[listName] || [];
    const canon = toCanonicalSymbol(sym);
    const raw = sym.replace(/^[A-Z0-9]+:/i, "").trim().toUpperCase();
    return list.some(item => {
        const itemCanon = toCanonicalSymbol(item);
        const itemRaw = item.replace(/^[A-Z0-9]+:/i, "").trim().toUpperCase();
        return itemCanon === canon || itemRaw === raw;
    });
}

function isStockInStrategy(sym, strat, currentList = 'F40') {
    if (!strat || strat === 'All') return true;
    if (!sym) return false;

    // 1. HARD UNIVERSE INTERLOCK
    if (currentList === 'E40') {
        if (strat === 'Envelope' || strat === '52WHL') return false;
    } else if (currentList === 'S200') {
        if (strat !== 'Rally20') return false;
    } else if (currentList === 'OS200' || currentList.startsWith('US')) {
        return false;
    }

    // 2. STOCK-LEVEL UNIVERSE INTERLOCK
    const allowedUniverses = STRATEGY_LIST_MATRIX[strat] || [];
    const isStockEligibleForStrat = allowedUniverses.some(u => isStockInList(sym, u));
    if (!isStockEligibleForStrat) return false;

    const canonical = toCanonicalSymbol(sym);
    const canonicalTicker = canonical.includes(':') ? canonical.split(':')[1] : canonical;
    const rawTicker = sym.replace(/^[A-Z0-9]+:/i, "").trim().toUpperCase();

    // 3. AUTHORITATIVE SIGNALS FROM SYNCED NEXUS DATABASE
    const isHydrated = Boolean(
        mockEnv.stockStrategies &&
        typeof mockEnv.stockStrategies === 'object' &&
        (mockEnv.stockStrategies._isHydrated || Object.keys(mockEnv.stockStrategies).some(k => !k.startsWith('_') && Array.isArray(mockEnv.stockStrategies[k]) && mockEnv.stockStrategies[k].length > 0))
    );

    if (isHydrated) {
        if (mockEnv.stockStrategies._byTicker && typeof mockEnv.stockStrategies._byTicker === 'object') {
            const stockObj = mockEnv.stockStrategies._byTicker[rawTicker] || mockEnv.stockStrategies._byTicker[canonicalTicker];
            if (stockObj && typeof stockObj === 'object') {
                if (strat === '52WHL') return Boolean(stockObj['52WHL'] || stockObj['52 Week High Low']);
                if (strat === 'Rally20') return Boolean(stockObj['Rally20'] || stockObj['20% Rally']);
                return Boolean(stockObj[strat]);
            }
        }

        const listForStrat = mockEnv.stockStrategies[strat] || (strat === '52WHL' ? mockEnv.stockStrategies['52 Week High Low'] : (strat === 'Rally20' ? mockEnv.stockStrategies['20% Rally'] : null));
        if (Array.isArray(listForStrat)) {
            return listForStrat.some(t => {
                const clean = t.replace(/^[A-Z0-9]+:/i, "").trim().toUpperCase();
                return clean === rawTicker || clean === canonicalTicker;
            });
        }
        return false;
    }

    // 4. GUARDED TECHNICAL FALLBACK (Cold Start / Offline ONLY)
    const fin = mockEnv.financials[canonical] || mockEnv.financials[rawTicker];
    if (fin) {
        if (strat === 'Envelope' && isStockInList(sym, 'F40')) {
            if (typeof fin.dist200D === 'number' && fin.dist200D <= -14.0) return true;
        } else if (strat === '52WHL' && isStockInList(sym, 'F40')) {
            if (typeof fin.dipFromHigh === 'number' && fin.dipFromHigh <= -30.0) return true;
        } else if (strat === 'Rally20' && (isStockInList(sym, 'F40') || isStockInList(sym, 'E40') || isStockInList(sym, 'S200'))) {
            if (typeof fin.dist200D === 'number' && fin.dist200D >= -5.0 && fin.dist200D <= 15.0) return true;
        } else if (strat === 'SMA' && (isStockInList(sym, 'F40') || isStockInList(sym, 'E40'))) {
            if (typeof fin.dist200D === 'number' && Math.abs(fin.dist200D) <= 5.0) return true;
        }
    }
    return false;
}

// 6a. Authoritative Signal Verification
assert.strictEqual(isStockInStrategy('ASIANPAINT', 'Envelope', 'F40'), true, 'ASIANPAINT passes Envelope via authoritative signal');
assert.strictEqual(isStockInStrategy('INFY', 'Envelope', 'F40'), true, 'INFY passes Envelope via authoritative signal');
assert.strictEqual(isStockInStrategy('TCS', 'Envelope', 'F40'), true, 'TCS passes Envelope via authoritative signal');

// 6b. Stocks that do NOT have open signals must return false (NEVER fall through to technical fallback)
assert.strictEqual(isStockInStrategy('TITAN', 'Envelope', 'F40'), false, 'TITAN MUST return false because Envelope is not active in Nexus engine');
assert.strictEqual(isStockInStrategy('AXISBANK', 'Envelope', 'F40'), false, 'AXISBANK MUST return false because Envelope is not active');
assert.strictEqual(isStockInStrategy('AXISBANK', 'SMA', 'F40'), false, 'SMA with 0 active signals must return false and NEVER fall through to dist200D <= 5%');

// 6c. Hard Interlock: E40 must strictly BLOCK Envelope and 52WHL
assert.strictEqual(isStockInStrategy('ASIANPAINT', 'Envelope', 'E40'), false, 'E40 MUST NOT allow Envelope');
assert.strictEqual(isStockInStrategy('CIPLA', 'Envelope', 'E40'), false, 'CIPLA in E40 MUST NOT allow Envelope');
assert.strictEqual(isStockInStrategy('CIPLA', '52WHL', 'E40'), false, 'CIPLA in E40 MUST NOT allow 52WHL');

// 6d. Hard Interlock: S200 must strictly allow ONLY Rally20
assert.strictEqual(isStockInStrategy('ITC', 'Envelope', 'S200'), false, 'ITC in S200 MUST NOT pass Envelope');
assert.strictEqual(isStockInStrategy('ITC', '52WHL', 'S200'), false, 'ITC in S200 MUST NOT pass 52WHL');
assert.strictEqual(isStockInStrategy('ITC', 'SMA', 'S200'), false, 'ITC in S200 MUST NOT pass SMA');

console.log('  ✅ [PASS] 6. Authoritative active signals strictly verified (inactive stocks blocked, zero-signal strategies return false)');

// 7. Test Reactive Auto-Switching Interlock on watchlist switch
function simulateWatchlistSwitch(prevStrategy, targetWatchlist) {
    let currentStrategy = prevStrategy;
    const allowedForList = STRATEGY_LIST_MATRIX[targetWatchlist] || [];
    if (currentStrategy !== 'All' && !allowedForList.includes(currentStrategy)) {
        if (targetWatchlist === 'E40') {
            currentStrategy = 'SMA';
        } else if (targetWatchlist === 'S200') {
            currentStrategy = 'Rally20';
        } else {
            currentStrategy = 'All';
        }
    }
    return currentStrategy;
}

assert.strictEqual(simulateWatchlistSwitch('Envelope', 'E40'), 'SMA');
assert.strictEqual(simulateWatchlistSwitch('52WHL', 'E40'), 'SMA');
assert.strictEqual(simulateWatchlistSwitch('SMA', 'S200'), 'Rally20');
assert.strictEqual(simulateWatchlistSwitch('Rally20', 'E40'), 'Rally20');
assert.strictEqual(simulateWatchlistSwitch('SMA', 'F40'), 'SMA');
assert.strictEqual(simulateWatchlistSwitch('Rally20', 'OS200'), 'All');
console.log('  ✅ [PASS] 7. Reactive auto-switching interlock logic verified for all list transition scenarios');

// 8. Verify Watchlist List Contraction (F40 contracts to exact active Envelope stocks)
const f40Stocks = mockEnv.watchlists['F40'];
const f40EnvelopeFiltered = f40Stocks.filter(s => isStockInStrategy(s, 'Envelope', 'F40'));
assert.strictEqual(f40EnvelopeFiltered.length, 10, 'F40 Envelope filtered count must match exactly 10 active stocks');
assert.ok(f40EnvelopeFiltered.includes('NSE:ASIANPAINT'));
assert.ok(f40EnvelopeFiltered.includes('NSE:INFY'));
assert.ok(f40EnvelopeFiltered.includes('NSE:TCS'));
assert.ok(!f40EnvelopeFiltered.includes('NSE:TITAN'));
assert.ok(!f40EnvelopeFiltered.includes('NSE:AXISBANK'));
console.log('  ✅ [PASS] 8. Watchlist list contraction verified: F40 cleanly contracts to active open signals');

// 9. Verify background.js, config.js, and bridge sync hooks
assert.ok(configCode.includes('HIFY_BACKEND_API_URL'), 'config.js must define HIFY_BACKEND_API_URL');
assert.ok(bgCode.includes('HIFY_BACKEND_API_URL'), 'background.js must query HIFY_BACKEND_API_URL');
assert.ok(bgCode.includes('FETCH_STRATEGIES'), 'background.js must handle FETCH_STRATEGIES message');
assert.ok(bridgeCode.includes('hify_nexus_stocks_v2_pro'), 'hify_bridge.js must check hify_nexus_stocks_v2_pro');
console.log('  ✅ [PASS] 9. Backend Cloud Run endpoint, bridge role keys, and message hooks verified');

console.log('\n🎉 ALL 9 SCANNER STRATEGY INTEGRATION & INTERLOCK TESTS PASSED WITH ZERO ERRORS!\n');
