/**
 * Test Suite 1: Desk-Wipe Watchlist Jump Resilience & State Loading Latch
 * Hostile QA Simulation by Subagent Gamma
 */

const assert = require('assert');

// Mock localStorage environment
class MockLocalStorage {
    constructor() {
        this.store = {};
    }
    getItem(key) {
        return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : null;
    }
    setItem(key, value) {
        this.store[key] = String(value);
    }
    removeItem(key) {
        delete this.store[key];
    }
    clear() {
        this.store = {};
    }
}

// Harness simulating content.js dual-lane state machine
function createContentHarness() {
    const localStorage = new MockLocalStorage();
    const STORAGE_KEY = "hify_tv_watchlists_v1";
    const ACTIVE_KEY = "hify_tv_active_watchlist_v1";
    const REGION_KEY = "hify_tv_active_region_v1";

    const INDIA_SYSTEM_KEYS = ['F40', 'E40', 'S200', 'OS200'];
    const US_SYSTEM_KEYS = [
        'US - All Stocks (579)',
        'US - High Conviction Core (195)',
        'US - Mega Caps (57)'
    ];
    const SYSTEM_KEYS = new Set([...INDIA_SYSTEM_KEYS, ...US_SYSTEM_KEYS]);

    let customWatchlistLoadState = 'UNINITIALIZED'; // 'UNINITIALIZED' | 'LOADING' | 'READY'
    let watchlists = {};
    let officialWatchlists = {};
    let customWatchlists = {};
    let activeRegion = 'India';
    let activeName = "";
    let userLabels = [{ id: 'lbl_holding', name: 'Holding' }];

    function isValidWatchlistName(name) {
        if (!name || typeof name !== 'string') return false;
        if (name.startsWith('LABEL:')) {
            const id = name.slice(6);
            return userLabels.some(l => l.id === id);
        }
        if (SYSTEM_KEYS.has(name) || US_SYSTEM_KEYS.includes(name) || INDIA_SYSTEM_KEYS.includes(name)) return true;
        if (customWatchlists && Object.prototype.hasOwnProperty.call(customWatchlists, name)) {
            const rec = customWatchlists[name];
            if (rec && typeof rec === 'object' && rec.deleted_at) return false;
            return true;
        }
        if (watchlists && Object.prototype.hasOwnProperty.call(watchlists, name)) {
            return true;
        }
        return false;
    }

    function getActiveWatchlistName(lists) {
        // State Loading Latch: NEVER revert or wipe localStorage if custom watchlists are still loading
        if (customWatchlistLoadState !== 'READY' && activeName) {
            return activeName;
        }

        let active = localStorage.getItem(ACTIVE_KEY);
        if (active && active.startsWith('LABEL:')) {
            const lblId = active.slice(6);
            if (userLabels.some(l => l.id === lblId)) {
                return active;
            }
        }

        if (active && isValidWatchlistName(active)) {
            if (US_SYSTEM_KEYS.includes(active)) {
                activeRegion = 'US';
            } else if (INDIA_SYSTEM_KEYS.includes(active)) {
                activeRegion = 'India';
            }
            return active;
        }

        // Only fallback if custom watchlists have loaded from storage
        if (customWatchlistLoadState === 'READY') {
            const activeCustomKeys = Object.keys(customWatchlists).filter(
                k => !customWatchlists[k]?.deleted_at
            );
            active = activeRegion === 'US' ? 'US - All Stocks (579)' : 'F40';
            if (lists && lists[active]) {
                // Keep default
            } else if (activeCustomKeys.length > 0) {
                active = activeCustomKeys[0];
            } else if (lists) {
                active = Object.keys(lists)[0] || 'F40';
            }
        }

        if (US_SYSTEM_KEYS.includes(active)) {
            activeRegion = 'US';
        } else if (INDIA_SYSTEM_KEYS.includes(active)) {
            activeRegion = 'India';
        }
        return active || 'F40';
    }

    function setActiveWatchlistName(name) {
        activeName = name;
        localStorage.setItem(ACTIVE_KEY, name);
    }

    // Hydration cycle simulation (mimics content.js performServerHydration)
    function simulateHydrationCycle(serverData, isOffline = false) {
        if (!isOffline && serverData) {
            // LANE 1: Server Hydrated Proprietary Data updates memory arrays silently
            officialWatchlists = { ...serverData.watchlists };
            watchlists = { ...officialWatchlists, ...customWatchlists };

            // LANE 2: Workspace Selection Isolation - never jump if active list is valid
            if (!activeName || !isValidWatchlistName(activeName)) {
                activeName = getActiveWatchlistName(watchlists);
                setActiveWatchlistName(activeName);
            }
        } else if (isOffline) {
            // Offline path: retains last known good
            if (!activeName || !isValidWatchlistName(activeName)) {
                activeName = getActiveWatchlistName(watchlists);
                setActiveWatchlistName(activeName);
            }
        }
    }

    return {
        localStorage,
        setLoadState: (st) => { customWatchlistLoadState = st; },
        getLoadState: () => customWatchlistLoadState,
        setCustomWatchlists: (cw) => {
            customWatchlists = cw;
            watchlists = { ...officialWatchlists, ...customWatchlists };
        },
        getActiveWatchlistName,
        setActiveWatchlistName,
        getActiveName: () => activeName,
        simulateHydrationCycle,
        isValidWatchlistName
    };
}

console.log('================================================================');
console.log('TEST SUITE 1: DESK-WIPE WATCHLIST JUMP RESILIENCE');
console.log('================================================================');

// Test 1: State Loading Latch Test (UNINITIALIZED & LOADING states)
{
    const h = createContentHarness();
    h.setActiveWatchlistName('My High Alpha');
    assert.strictEqual(h.getActiveName(), 'My High Alpha');

    // Load state UNINITIALIZED
    h.setLoadState('UNINITIALIZED');
    let resolved = h.getActiveWatchlistName({});
    assert.strictEqual(resolved, 'My High Alpha', 'FAIL: Latch broken in UNINITIALIZED state');

    // Load state LOADING
    h.setLoadState('LOADING');
    resolved = h.getActiveWatchlistName({});
    assert.strictEqual(resolved, 'My High Alpha', 'FAIL: Latch broken in LOADING state');

    console.log('✓ PASS: State Loading Latch holds activeName in UNINITIALIZED & LOADING states.');
}

// Test 2: Rapid 10-Cycle Server Hydration Burst Test
{
    const h = createContentHarness();
    h.setCustomWatchlists({
        'Custom Tech Momentum': {
            id: 'wl_custom_tech',
            name: 'Custom Tech Momentum',
            created_at: Date.now(),
            items: { 'NSE:INFY': { symbol: 'NSE:INFY', added_at: Date.now() } }
        }
    });
    h.setLoadState('READY');
    h.setActiveWatchlistName('Custom Tech Momentum');

    assert.strictEqual(h.getActiveName(), 'Custom Tech Momentum');
    assert.strictEqual(h.localStorage.getItem('hify_tv_active_watchlist_v1'), 'Custom Tech Momentum');

    const serverResponses = [
        { watchlists: { F40: ['NSE:TCS'], S200: ['NSE:INFY'] } },
        { watchlists: { F40: ['NSE:RELIANCE'], S200: ['NSE:WIPRO'] } },
        { watchlists: { F40: ['NSE:HDFCBANK'], S200: ['NSE:ICICIBANK'] } },
        { watchlists: { F40: ['NSE:INFY'], S200: ['NSE:TCS'] } },
        { watchlists: { F40: ['NSE:MARUTI'], S200: ['NSE:BAJAJ-AUTO'] } },
        { watchlists: { F40: ['NSE:LT'], S200: ['NSE:AXISBANK'] } },
        { watchlists: { F40: ['NSE:TITAN'], S200: ['NSE:KOTAKBANK'] } },
        { watchlists: { F40: ['NSE:SBIN'], S200: ['NSE:HCLTECH'] } },
        { watchlists: { F40: ['NSE:ASIANPAINT'], S200: ['NSE:SUNPHARMA'] } },
        { watchlists: { F40: ['NSE:ITC'], S200: ['NSE:NESTLEIND'] } }
    ];

    // Fire 10 rapid hydration cycles
    for (let i = 0; i < 10; i++) {
        h.simulateHydrationCycle(serverResponses[i]);
        assert.strictEqual(h.getActiveName(), 'Custom Tech Momentum', 
            `FAIL: Desk-wipe on hydration cycle ${i + 1}! Overwritten with ${h.getActiveName()}`);
        assert.strictEqual(h.localStorage.getItem('hify_tv_active_watchlist_v1'), 'Custom Tech Momentum',
            `FAIL: LocalStorage overwritten on hydration cycle ${i + 1}!`);
    }

    console.log('✓ PASS: 10 rapid server hydration cycles completed with ZERO watchlist jumping or desk-wipe.');
}

// Test 3: Mixed Online/Offline Rapid Fluctuations
{
    const h = createContentHarness();
    h.setCustomWatchlists({
        'Swing Trades': {
            id: 'wl_swing',
            name: 'Swing Trades',
            items: { 'NSE:TCS': { symbol: 'NSE:TCS', added_at: 1000 } }
        }
    });
    h.setLoadState('READY');
    h.setActiveWatchlistName('Swing Trades');

    // Alternate between server hydration and offline network drops
    for (let i = 0; i < 10; i++) {
        const isOffline = (i % 2 === 1);
        if (isOffline) {
            h.simulateHydrationCycle(null, true);
        } else {
            h.simulateHydrationCycle({ watchlists: { F40: ['NSE:RELIANCE'], S200: ['NSE:INFY'] } }, false);
        }
        assert.strictEqual(h.getActiveName(), 'Swing Trades',
            `FAIL: Active name mutated during fluctuation cycle ${i + 1}!`);
    }
    console.log('✓ PASS: 10 alternating online/offline network fluctuations caused ZERO displacement.');
}

console.log('ALL DESK-WIPE RESILIENCE TESTS PASSED CLEANLY (100% GREEN)');
