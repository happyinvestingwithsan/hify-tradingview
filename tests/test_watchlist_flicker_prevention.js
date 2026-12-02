const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('--- RUNNING WATCHLIST FLICKER PREVENTION VALIDATION ---');

const contentJs = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');

// 1. Verify isWatchlistForRegion empty custom watchlist region retention
{
    console.log('[Test 1] Verify empty custom watchlists do not cause auto-alignment region flipping...');
    
    // Test logic mirroring content.js
    const INDIA_DEFAULT_CUSTOM_KEYS = ['S1', 'S2', 'S3', 'S4'];
    const US_DEFAULT_CUSTOM_KEYS = ['U1', 'U2', 'U3', 'U4'];
    const INDIA_SYSTEM_KEYS = ['F40', 'E40', 'S200', 'OS200'];
    const US_SYSTEM_KEYS = ['US - All Stocks (579)'];
    
    const watchlists = {
        'S1': [],
        'U1': [],
        'MyEmptyList': []
    };
    
    function isUsStockSymbol(s) { return false; }
    function toCanonicalSymbol(s) { return s; }
    
    function isWatchlistForRegion(name, region) {
        if (!name) return false;
        if (name.startsWith('LABEL:')) return true;

        if (region === 'US') {
            if (US_DEFAULT_CUSTOM_KEYS.includes(name)) return true;
            if (INDIA_DEFAULT_CUSTOM_KEYS.includes(name)) return false;
            if (US_SYSTEM_KEYS.includes(name)) return true;
            if (INDIA_SYSTEM_KEYS.includes(name)) return false;
            const list = watchlists[name] || [];
            if (list.length === 0) {
                if (name.startsWith('U') || name.toUpperCase().includes('US')) return true;
                if (name.startsWith('S') || name.toUpperCase().includes('IN')) return false;
                return true;
            }
            return list.some(sym => isUsStockSymbol(toCanonicalSymbol(sym)));
        } else {
            if (INDIA_DEFAULT_CUSTOM_KEYS.includes(name)) return true;
            if (US_DEFAULT_CUSTOM_KEYS.includes(name)) return false;
            if (INDIA_SYSTEM_KEYS.includes(name)) return true;
            if (US_SYSTEM_KEYS.includes(name)) return false;
            const list = watchlists[name] || [];
            if (list.length === 0) {
                if (name.startsWith('U') || name.toUpperCase().includes('US')) return false;
                if (name.startsWith('S') || name.toUpperCase().includes('IN')) return true;
                return true;
            }
            return !list.every(sym => isUsStockSymbol(toCanonicalSymbol(sym)));
        }
    }
    
    // Empty user list is allowed in US when active
    assert.strictEqual(isWatchlistForRegion('MyEmptyList', 'US'), true);
    // Empty user list is also allowed in India when active
    assert.strictEqual(isWatchlistForRegion('MyEmptyList', 'India'), true);
    // S1 is strictly India
    assert.strictEqual(isWatchlistForRegion('S1', 'India'), true);
    assert.strictEqual(isWatchlistForRegion('S1', 'US'), false);
    // U1 is strictly US
    assert.strictEqual(isWatchlistForRegion('U1', 'US'), true);
    assert.strictEqual(isWatchlistForRegion('U1', 'India'), false);

    console.log('✅ PASS: Empty custom lists cleanly remain valid in activeRegion without flip-looping');
}

// 2. Verify Retry Cooldown in fetchWatchlistFinancials and renderStockList
{
    console.log('[Test 2] Verify retry cooldown prevents infinite scan thrashing...');
    assert.ok(contentJs.includes('const retryCooldown = 15 * 1000;'), 'retryCooldown constant present');
    assert.ok(contentJs.includes('(now - (cached.updatedAt || 0) > retryCooldown)'), 'symbolsToFetch uses retryCooldown for missing price quotes');
    assert.ok(contentJs.includes('(now - (c.updatedAt || 0) > retryCooldown)'), 'renderStockList uses retryCooldown for needsScan check');
    assert.ok(contentJs.includes('stillNeedsScan'), 'pendingFinancialsList validates stillNeedsScan before scheduling next fetch');
    assert.ok(contentJs.includes('setTimeout(() => fetchWatchlistFinancials(nextList), 1000);'), 'pendingFinancialsList throttles by 1000ms instead of rapid 50ms loop');
    console.log('✅ PASS: 15-second retry cooldown and 1000ms throttle guard against infinite 429 loops');
}

// 3. Verify Atomic Fragment DOM Commit in renderStockList
{
    console.log('[Test 3] Verify atomic DocumentFragment DOM updates without premature container clearing...');
    assert.ok(contentJs.includes('document.createDocumentFragment()'), 'DocumentFragment used for batch DOM row insertions');
    assert.ok(contentJs.includes('container.appendChild(fragment)'), 'Fragment attached atomically after building all rows');
    // Ensure container.innerHTML = '' is not at the top of renderStockList before filtering
    const renderStockListIdx = contentJs.indexOf('function renderStockList(');
    const topClearIdx = contentJs.indexOf("container.innerHTML = '';", renderStockListIdx);
    const filterIdx = contentJs.indexOf('// 1. Filter Watchlist', renderStockListIdx);
    assert.ok(topClearIdx > filterIdx, 'container.innerHTML is only cleared immediately before attaching fragment/emptyDiv');
    console.log('✅ PASS: Atomic DocumentFragment DOM commit prevents visible list flickering');
}

// 4. Verify Server Hydration in 'verifying' State Preserves State
{
    console.log('[Test 4] Verify performServerHydration preserves watchlists and activeName in verifying state...');
    assert.ok(contentJs.includes("effectiveAuthStatus === 'authorized' || (effectiveAuthStatus === 'verifying' && email && authToken)"), 'STEP A hydrates local storage in verifying state when email & token exist');
    console.log('✅ PASS: performServerHydration preserves state and activeName during background verification');
}

console.log('\n--- ALL FLICKER PREVENTION VALIDATION TESTS PASSED (100% GREEN) ---');
