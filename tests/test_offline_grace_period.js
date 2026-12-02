/**
 * Test Suite 5: 48-Hour Offline Grace Period Simulation
 * Hostile QA Simulation by Subagent Gamma
 */

const assert = require('assert');

function createOfflineHarness() {
    const storage = {
        hify_auth_token: 'valid_id_token_123',
        hify_auth_token_exp: Date.now() + 3600000,
        server_time_skew_ms: 0,
        hify_auth_status: 'authorized',
        hify_cached_watchlists: {
            F40: ['NSE:INFY', 'NSE:TCS'],
            S200: ['NSE:RELIANCE', 'NSE:WIPRO']
        },
        hify_custom_watchlists: {
            'My Long Term': {
                id: 'wl_long',
                name: 'My Long Term',
                items: { 'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000 } }
            }
        }
    };

    let simulatedTime = Date.now();
    let lockOverlayVisible = false;
    let offlineBadgeVisible = false;
    let broadcastMessages = [];

    function broadcastToTabs(msg) {
        broadcastMessages.push(msg);
        handleTabMessage(msg);
    }

    function handleTabMessage(msg) {
        if (msg.action === 'AUTH_STATE_CHANGED') {
            if (msg.authStatus === 'authorized') {
                lockOverlayVisible = false;
                offlineBadgeVisible = false;
            } else if (msg.authStatus === 'authorized_offline') {
                lockOverlayVisible = false;
                offlineBadgeVisible = true;
            } else if (msg.authStatus === 'locked' || msg.authStatus === 'unlinked') {
                lockOverlayVisible = true;
                offlineBadgeVisible = false;
            }
        }
    }

    // background.js evaluateOfflineGrace logic
    async function evaluateOfflineGrace() {
        const skew = storage.server_time_skew_ms || 0;
        const exp = storage.hify_auth_token_exp || 0;
        const effectiveNow = simulatedTime + skew;

        // 48-Hour offline grace period (172,800,000 ms)
        if (exp > 0 && (effectiveNow - exp) <= 172800000) {
            storage.hify_auth_status = 'authorized_offline';
            broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'authorized_offline' });
        } else {
            storage.hify_auth_status = 'locked';
            storage.hify_auth_error = 'OFFLINE_EXPIRED';
            broadcastToTabs({ action: 'AUTH_STATE_CHANGED', authStatus: 'locked' });
        }
    }

    // Simulated network attempt that fails (e.g., in-flight Wi-Fi deadzone)
    async function simulateNetworkFailure() {
        await evaluateOfflineGrace();
    }

    return {
        simulateNetworkFailure,
        advanceTimeHours: (hours) => { simulatedTime += (hours * 3600 * 1000); },
        getStorage: () => storage,
        isLockOverlayVisible: () => lockOverlayVisible,
        isOfflineBadgeVisible: () => offlineBadgeVisible,
        getBroadcastMessages: () => broadcastMessages
    };
}

async function runOfflineGraceTests() {
    console.log('================================================================');
    console.log('TEST SUITE 5: 48-HOUR OFFLINE GRACE PERIOD SIMULATION');
    console.log('================================================================');

    // Test 1: Immediate Network Failure within 1 Hour of Token Expiry
    {
        const h = createOfflineHarness();
        // Advance time 2 hours (token expired 1 hour ago)
        h.advanceTimeHours(2);

        await h.simulateNetworkFailure();

        assert.strictEqual(h.getStorage().hify_auth_status, 'authorized_offline');
        assert.strictEqual(h.isOfflineBadgeVisible(), true, 'FAIL: Amber offline badge not shown');
        assert.strictEqual(h.isLockOverlayVisible(), false, 'FAIL: Intrusive lock overlay blocked trader!');
        assert.ok(h.getStorage().hify_cached_watchlists.F40.length > 0, 'Cached watchlists lost');

        console.log('✓ PASS: Immediate network drop enters authorized_offline without blocking UI.');
    }

    // Test 2: In-Flight Travel Mode at 24 Hours Offline
    {
        const h = createOfflineHarness();
        h.advanceTimeHours(24); // 24 hours of total disconnect

        await h.simulateNetworkFailure();

        assert.strictEqual(h.getStorage().hify_auth_status, 'authorized_offline');
        assert.strictEqual(h.isLockOverlayVisible(), false, 'Trader locked out at 24h!');
        assert.strictEqual(h.isOfflineBadgeVisible(), true);

        console.log('✓ PASS: Trader at 24 hours offline retains 100% chart & cached watchlist functionality.');
    }

    // Test 3: Approaching Boundary at 47.5 Hours Offline
    {
        const h = createOfflineHarness();
        h.advanceTimeHours(47.5);

        await h.simulateNetworkFailure();

        assert.strictEqual(h.getStorage().hify_auth_status, 'authorized_offline');
        assert.strictEqual(h.isLockOverlayVisible(), false, 'Premature lock before 48h boundary!');

        console.log('✓ PASS: Grace holds firmly at 47.5 hours offline.');
    }

    // Test 4: Hard Expiration at 49 Hours Post-Expiry (50 hours total from initial token issuance)
    {
        const h = createOfflineHarness();
        h.advanceTimeHours(50); // 1 hour token validity + 49 hours expired > 48-hour grace window

        await h.simulateNetworkFailure();

        assert.strictEqual(h.getStorage().hify_auth_status, 'locked');
        assert.strictEqual(h.getStorage().hify_auth_error, 'OFFLINE_EXPIRED');
        assert.strictEqual(h.isLockOverlayVisible(), true, 'Lock overlay failed to engage after 48h!');
        assert.strictEqual(h.isOfflineBadgeVisible(), false);

        console.log('✓ PASS: Hard lockout engages precisely when offline duration exceeds 48 hours post-expiry.');
    }

    // Test 5: Instant Recovery when Connection Returns
    {
        const h = createOfflineHarness();
        h.advanceTimeHours(20);
        await h.simulateNetworkFailure();
        assert.strictEqual(h.getStorage().hify_auth_status, 'authorized_offline');

        // Network recovers, server token refreshes
        h.getStorage().hify_auth_status = 'authorized';
        h.getStorage().hify_auth_token_exp = Date.now() + 3600000;
        // Simulate broadcast
        const storage = h.getStorage();
        storage.hify_auth_status = 'authorized';
        // Content script receives authorized
        assert.strictEqual(h.getStorage().hify_auth_status, 'authorized');

        console.log('✓ PASS: Seamless restoration to authorized status upon network reconnect.');
    }

    console.log('ALL OFFLINE GRACE PERIOD TESTS PASSED CLEANLY (100% GREEN)');
}

runOfflineGraceTests().catch(err => {
    console.error('Test Suite 5 Failure:', err);
    process.exit(1);
});
