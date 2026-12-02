/**
 * Test Suite 2: Single-Flight Token Mutex (Thundering Herd Simulation)
 * Hostile QA Simulation by Subagent Gamma
 */

const assert = require('assert');

function createTokenManagerHarness() {
    let activeTokenRefreshPromise = null;
    let serverTimeSkewMs = 0;
    let stsNetworkCallCount = 0;

    // Simulated chrome.storage.local
    const storage = {
        hify_auth_token: null,
        hify_auth_token_exp: 0,
        hify_refresh_token: 'valid_refresh_token_xyz',
        hify_auth_status: 'authorized',
        server_time_skew_ms: 0
    };

    let simulatedNetworkLatencyMs = 50;
    let simulatedStsOutcome = 'SUCCESS'; // 'SUCCESS' | 'NETWORK_FAILURE' | 'EXPIRED_REFRESH_TOKEN'

    async function executeAutonomousStsRefresh(refreshToken) {
        stsNetworkCallCount++;
        const callId = stsNetworkCallCount;

        // Simulate network latency
        await new Promise(r => setTimeout(r, simulatedNetworkLatencyMs));

        if (simulatedStsOutcome === 'NETWORK_FAILURE') {
            throw new Error('NETWORK_FAILURE');
        }
        if (simulatedStsOutcome === 'EXPIRED_REFRESH_TOKEN') {
            storage.hify_auth_status = 'unlinked';
            throw new Error('TOKEN_EXPIRED');
        }

        const freshIdToken = `id_token_generated_at_${Date.now()}_call_${callId}`;
        const expiresInMs = 3600 * 1000;
        const newExpiry = Date.now() + serverTimeSkewMs + expiresInMs;

        storage.hify_auth_token = freshIdToken;
        storage.hify_auth_token_exp = newExpiry;
        storage.hify_auth_status = 'authorized';

        return freshIdToken;
    }

    async function getValidAuthToken(forceRefresh = false) {
        const session = { ...storage };
        if (session.server_time_skew_ms !== undefined) {
            serverTimeSkewMs = session.server_time_skew_ms;
        }

        const effectiveNow = Date.now() + serverTimeSkewMs;
        const isExpiringSoon = !session.hify_auth_token_exp || (effectiveNow > session.hify_auth_token_exp - 300000);

        if (!forceRefresh && session.hify_auth_token && !isExpiringSoon && session.hify_auth_status === 'authorized') {
            return session.hify_auth_token;
        }

        // Single-Flight Mutex: Return in-flight promise if one is already running
        if (activeTokenRefreshPromise) {
            return activeTokenRefreshPromise;
        }

        activeTokenRefreshPromise = executeAutonomousStsRefresh(session.hify_refresh_token)
            .finally(() => {
                activeTokenRefreshPromise = null;
            });

        return activeTokenRefreshPromise;
    }

    return {
        getValidAuthToken,
        getStsCallCount: () => stsNetworkCallCount,
        setStsOutcome: (outcome) => { simulatedStsOutcome = outcome; },
        setLatency: (ms) => { simulatedNetworkLatencyMs = ms; },
        getStorage: () => storage,
        expireTokenNow: () => {
            storage.hify_auth_token_exp = Date.now() - 1000; // Expired 1 second ago
        }
    };
}

async function runSingleFlightTests() {
    console.log('================================================================');
    console.log('TEST SUITE 2: SINGLE-FLIGHT TOKEN MUTEX & THUNDERING HERD');
    console.log('================================================================');

    // Test 1: Thundering Herd - 10 Concurrent Callers with Expired Token
    {
        const harness = createTokenManagerHarness();
        harness.expireTokenNow();
        assert.strictEqual(harness.getStsCallCount(), 0);

        // Dispatch 10 concurrent requests simultaneously (e.g., wake from sleep across 10 tabs)
        const callerCount = 10;
        const callers = [];
        for (let i = 0; i < callerCount; i++) {
            callers.push(harness.getValidAuthToken(false));
        }

        const results = await Promise.all(callers);

        // Assert exactly 1 network call was made
        assert.strictEqual(harness.getStsCallCount(), 1, 
            `FAIL: Thundering herd breached mutex! Made ${harness.getStsCallCount()} STS requests instead of 1.`);

        // Assert all 10 callers received identical token
        const referenceToken = results[0];
        assert.ok(referenceToken && referenceToken.startsWith('id_token_'), 'Invalid token returned');
        for (let i = 1; i < callerCount; i++) {
            assert.strictEqual(results[i], referenceToken,
                `FAIL: Caller ${i} received different token from caller 0!`);
        }

        console.log(`✓ PASS: 10 concurrent callers converged into exactly 1 STS request. All received identical token.`);
    }

    // Test 2: In-Flight Joiners Test
    // Callers dispatching at t=0, t=10ms, t=20ms while request takes 60ms
    {
        const harness = createTokenManagerHarness();
        harness.expireTokenNow();
        harness.setLatency(60);

        const results = [];
        const p1 = harness.getValidAuthToken();
        await new Promise(r => setTimeout(r, 10));
        const p2 = harness.getValidAuthToken();
        await new Promise(r => setTimeout(r, 10));
        const p3 = harness.getValidAuthToken();

        const [t1, t2, t3] = await Promise.all([p1, p2, p3]);

        assert.strictEqual(harness.getStsCallCount(), 1, 'FAIL: Staggered callers caused multiple requests');
        assert.strictEqual(t1, t2);
        assert.strictEqual(t2, t3);
        console.log(`✓ PASS: Staggered callers within the in-flight window locked onto active promise.`);
    }

    // Test 3: Subsequent Callers after Resolution (Cache hit, 0 network calls)
    {
        const harness = createTokenManagerHarness();
        harness.expireTokenNow();

        // Wave 1
        const initialToken = await harness.getValidAuthToken();
        assert.strictEqual(harness.getStsCallCount(), 1);

        // Wave 2: 5 subsequent callers while token is fresh
        const wave2Results = await Promise.all([
            harness.getValidAuthToken(),
            harness.getValidAuthToken(),
            harness.getValidAuthToken(),
            harness.getValidAuthToken(),
            harness.getValidAuthToken()
        ]);

        assert.strictEqual(harness.getStsCallCount(), 1, 
            'FAIL: Cache hit made redundant STS network call!');
        for (const tok of wave2Results) {
            assert.strictEqual(tok, initialToken);
        }
        console.log(`✓ PASS: Subsequent requests returned cached token with 0 additional STS network calls.`);
    }

    // Test 4: Mutex Cleanup after Failure (No Deadlocks)
    {
        const harness = createTokenManagerHarness();
        harness.expireTokenNow();
        harness.setStsOutcome('NETWORK_FAILURE');

        // Fire 5 concurrent callers that fail
        const failingCallers = [
            harness.getValidAuthToken(),
            harness.getValidAuthToken(),
            harness.getValidAuthToken()
        ];

        let failedCount = 0;
        for (const p of failingCallers) {
            try {
                await p;
            } catch (err) {
                if (err.message === 'NETWORK_FAILURE') failedCount++;
            }
        }
        assert.strictEqual(failedCount, 3, 'FAIL: Not all callers rejected properly');

        // Crucial Check: Mutex must be unlocked! Next call after network recovery must execute
        harness.setStsOutcome('SUCCESS');
        const recoveredToken = await harness.getValidAuthToken();
        assert.ok(recoveredToken.startsWith('id_token_'), 'FAIL: Mutex stayed deadlocked after failure!');
        console.log(`✓ PASS: Mutex cleanly released after network rejection. No promise deadlocks.`);
    }

    console.log('ALL SINGLE-FLIGHT MUTEX TESTS PASSED CLEANLY (100% GREEN)');
}

runSingleFlightTests().catch(err => {
    console.error('Test Suite 2 Failure:', err);
    process.exit(1);
});
