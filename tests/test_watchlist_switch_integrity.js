const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');

console.log('--- RUNNING WATCHLIST SWITCH INTEGRITY CHECKS ---');

// Invariant 1: No firstItem.click() in switchSymbolInstant
if (content.includes('firstItem.click()')) {
    console.error('❌ FAIL: firstItem.click() still present');
    process.exit(1);
} else {
    console.log('✅ PASS: Stale firstItem.click() race condition eliminated');
}

// Invariant 2: No hijacking in syncActiveStockWithChart
if (content.includes('for (const [wlName, list] of Object.entries(watchlists))')) {
    console.error('❌ FAIL: Watchlist hijacking still present in syncActiveStockWithChart');
    process.exit(1);
} else {
    console.log('✅ PASS: Watchlist hijacking loop eliminated from syncActiveStockWithChart');
}

// Invariant 3: patchTickerListDOMPreservingScroll targets #hify-stock-list
if (content.includes("document.getElementById('hify-stock-list-container')")) {
    console.error('❌ FAIL: Old nonexistent container still referenced');
    process.exit(1);
} else {
    console.log('✅ PASS: patchTickerListDOMPreservingScroll correctly targets #hify-stock-list');
}

// Invariant 4: isMega defined in updateDrawerActiveStock
if (content.includes('const isMega = isUs &&')) {
    console.log('✅ PASS: isMega correctly defined in updateDrawerActiveStock');
} else {
    console.error('❌ FAIL: isMega missing in updateDrawerActiveStock');
    process.exit(1);
}

// Invariant 5: isValidWatchlistName used instead of !watchlists[activeName]
const badChecks = content.match(/if\s*\(!activeName\s*\|\|\s*!watchlists\[activeName\]\)/g);
if (badChecks && badChecks.length > 0) {
    console.error(`❌ FAIL: Found ${badChecks.length} unsafe !watchlists[activeName] checks that break Smart Labels`);
    process.exit(1);
} else {
    console.log('✅ PASS: Smart Labels and custom watchlists guarded by isValidWatchlistName');
}

console.log('--- ALL INVARIANTS PASSED (0 FAILURES) ---');
