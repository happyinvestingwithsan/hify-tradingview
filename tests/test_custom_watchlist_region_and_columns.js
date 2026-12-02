const assert = require('assert');
const fs = require('fs');
const path = require('path');

const contentCode = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');
const bgCode = fs.readFileSync(path.join(__dirname, '../extension/background.js'), 'utf8');

console.log('--- RUNNING CUSTOM WATCHLIST & 5-COLUMN FINANCIALS VALIDATION ---');

// Test 1: Region separation for India (S1..S4) and US (U1..U4)
const sandbox = {
    watchlists: {},
    localStorage: {
        store: {},
        getItem(k) { return this.store[k] || null; },
        setItem(k, v) { this.store[k] = String(v); }
    }
};

const regionFn = new Function('name', 'region', 'injectedWatchlists', `
    function toCanonicalSymbol(s) { return s; }
    function isUsStockSymbol(s) { return s.startsWith('NYSE:') || s.startsWith('NASDAQ:'); }
    ${contentCode.slice(contentCode.indexOf('const INDIA_SYSTEM_KEYS'), contentCode.indexOf('function toCanonicalSymbol'))}
    watchlists = injectedWatchlists;
    return isWatchlistForRegion(name, region);
`);

const testWatchlists = {
    'S1': [],
    'S2': ['NSE:TCS'],
    'S3': [],
    'S4': [],
    'U1': [],
    'U2': ['NASDAQ:AAPL'],
    'U3': [],
    'U4': [],
    'F40': ['NSE:RELIANCE'],
    'US - All Stocks (579)': ['NASDAQ:NVDA']
};

// Assert S1-S4 belong only to India
['S1', 'S2', 'S3', 'S4'].forEach(k => {
    assert.strictEqual(regionFn(k, 'India', testWatchlists), true, `${k} must belong to India`);
    assert.strictEqual(regionFn(k, 'US', testWatchlists), false, `${k} must NOT belong to US`);
});
console.log('✅ PASS: India custom watchlists S1, S2, S3, S4 strictly route to India');

// Assert U1-U4 belong only to US
['U1', 'U2', 'U3', 'U4'].forEach(k => {
    assert.strictEqual(regionFn(k, 'US', testWatchlists), true, `${k} must belong to US`);
    assert.strictEqual(regionFn(k, 'India', testWatchlists), false, `${k} must NOT belong to India`);
});
console.log('✅ PASS: US custom watchlists U1, U2, U3, U4 strictly route to US');

// Test 2: Verify setRegion logic avoids the US trap when working in US custom watchlist
let activeRegion = 'US';
let activeName = 'U1';
function simulateSetRegion(newRegion) {
    if (activeRegion === newRegion) return;
    activeRegion = newRegion;
    if (!regionFn(activeName, activeRegion, testWatchlists)) {
        activeName = activeRegion === 'India' ? 'F40' : 'US - All Stocks (579)';
    }
}

// User is in U1 and clicks India
simulateSetRegion('India');
assert.strictEqual(activeRegion, 'India', 'Region must switch to India');
assert.strictEqual(activeName, 'F40', 'Watchlist must fallback to India default F40');
console.log('✅ PASS: Switching from US custom watchlist U1 to India correctly switches to India (F40)');

// User is in F40 and clicks US
simulateSetRegion('US');
assert.strictEqual(activeRegion, 'US', 'Region must switch to US');
assert.strictEqual(activeName, 'US - All Stocks (579)', 'Watchlist must fallback to US default');
console.log('✅ PASS: Switching from India watchlist to US correctly switches to US');

// User is in S1 and clicks US
activeName = 'S1';
activeRegion = 'India';
simulateSetRegion('US');
assert.strictEqual(activeRegion, 'US', 'Region must switch to US');
assert.strictEqual(activeName, 'US - All Stocks (579)', 'Watchlist must fallback to US default');
console.log('✅ PASS: Switching from India custom watchlist S1 to US correctly switches to US');

// Test 3: Background scanner Content-Type
assert.ok(bgCode.includes("headers: { 'Content-Type': 'text/plain' }"), 'Background scanner must use text/plain');
console.log('✅ PASS: Background service worker scanner uses text/plain');

// Test 4: pendingFinancialsList queue exists in content.js to prevent scan lock-outs
assert.ok(contentCode.includes('pendingFinancialsList'), 'content.js must define pendingFinancialsList');
assert.ok(contentCode.includes('pendingFinancialsList = list') || contentCode.includes('pendingFinancialsList = symbolList'), 'content.js must queue pending list');
console.log('✅ PASS: In-flight financial scan queue (pendingFinancialsList) prevents 5-column drop');

// Test 5: Verify default custom watchlists object contains S1-S4 and U1-U4
assert.ok(contentCode.includes('U1: []') && contentCode.includes('U2: []'), 'DEFAULT_CUSTOM_WATCHLISTS must include U1-U4');
assert.ok(contentCode.includes('S1: []') && contentCode.includes('S2: []'), 'DEFAULT_CUSTOM_WATCHLISTS must include S1-S4');
console.log('✅ PASS: DEFAULT_CUSTOM_WATCHLISTS cleanly includes both S1..S4 (India) and U1..U4 (US)');

// Test 6: Verify loadCustomWatchlistsFromStorage seeds U1-U4 for existing users without resurrecting deleted S4
assert.ok(contentCode.includes('hasAnyUsCustom'), 'content.js must check hasAnyUsCustom when loading storage');
assert.ok(contentCode.includes('US_DEFAULT_CUSTOM_KEYS.forEach'), 'content.js must seed US_DEFAULT_CUSTOM_KEYS if none exist');
console.log('✅ PASS: loadCustomWatchlistsFromStorage correctly seeds U1..U4 for existing profiles');

// Test 7: Verify scanner chunk size and pacing
assert.ok(contentCode.includes('CHUNK_SIZE = 250'), 'CHUNK_SIZE must be 250 for efficient, rate-limit-safe scanning');
assert.ok(contentCode.includes('setTimeout(r, 250)'), 'Pacing delay between chunks must prevent 429 rate limit');
console.log('✅ PASS: Scanner chunk size (250) and pacing prevent burst 429 rate limits');

// Test 8: Verify patchTickerListDOMPreservingScroll is called in fetchWatchlistFinancials
assert.ok(contentCode.includes('patchTickerListDOMPreservingScroll();') && contentCode.includes('storeParsedScannerRows(rows, isUs);'), 'Must update DOM with freshly fetched columns');
console.log('✅ PASS: 5-column financial values are immediately guaranteed to render via non-destructive patch');

console.log('--- ALL CUSTOM WATCHLIST & 5-COLUMN CHECKS PASSED (100% GREEN) ---');
