/**
 * Test Suite 4: Server-Side Single-Seat Displacement & Anti-Thrashing Engine
 * Hostile QA Simulation by Subagent Gamma
 */

const assert = require('assert');

// Harness replicating the hydrate/heartbeat seat arbitration algorithm in route.ts
function createSeatManagerHarness() {
    let userRecord = {
        uid: 'user_test_123',
        email: 'trader@happy-investing.in',
        role: 'member',
        nexus_tool: {
            status: 'active',
            expires_at: '2028-12-31T23:59:59.000Z',
            active_devices: [],
            displacement_velocity_count: 0,
            last_displacement_time: null
        }
    };

    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    async function handleHydrateRequest({ deviceId, deviceName, claimSeat, timestamp = Date.now() }) {
        if (!deviceId || typeof deviceId !== 'string' || !deviceId.trim()) {
            return {
                status: 400,
                body: { error: 'DEVICE_ID_REQUIRED', message: 'Valid device ID is required.' }
            };
        }

        const nexusTool = userRecord.nexus_tool || {};
        const activeDevices = Array.isArray(nexusTool.active_devices) ? nexusTool.active_devices : [];
        const clientDeviceId = deviceId.trim();
        const now = timestamp;
        const nowIso = new Date(now).toISOString();

        // 1. Prune stale devices older than 7 days
        const prunedDevices = activeDevices.filter(d => {
            if (!d?.last_sync) return false;
            const ageDays = (now - new Date(d.last_sync).getTime()) / (1000 * 60 * 60 * 24);
            return ageDays <= 7;
        });

        const currentSeatHolder = prunedDevices[0] || null;
        const isClaimingSeat = Boolean(claimSeat);

        // 2. Anti-Thrashing Displacement Gate
        if (currentSeatHolder && currentSeatHolder.device_id !== clientDeviceId) {
            if (!isClaimingSeat) {
                // Calling device does NOT hold seat and did not claim -> Return HTTP 403
                return {
                    status: 403,
                    headers: { ...corsHeaders, 'Date': new Date(now).toUTCString() },
                    body: {
                        error: 'DEVICE_DISPLACED',
                        message: `Your session was displaced by "${currentSeatHolder.device_name || 'another device'}".`,
                        displaced_by: currentSeatHolder.device_name || 'Another Device',
                        displaced_at: currentSeatHolder.last_sync
                    }
                };
            }

            // Device is claiming seat -> Check velocity (> 4 in 10 mins)
            const displacementCount = (nexusTool.displacement_velocity_count || 0) + 1;
            const lastDisplacement = nexusTool.last_displacement_time ? new Date(nexusTool.last_displacement_time).getTime() : 0;

            if (displacementCount > 4 && (now - lastDisplacement) < 600000) {
                return {
                    status: 429,
                    headers: { ...corsHeaders, 'Date': new Date(now).toUTCString() },
                    body: {
                        error: 'DISPLACEMENT_RATE_LIMITED',
                        message: "Too many rapid device switches. Please wait 5 minutes before switching again."
                    }
                };
            }
        }

        // 3. Assign active seat
        const updatedSeat = [{
            device_id: clientDeviceId,
            device_name: deviceName || 'TradingView Browser',
            last_sync: nowIso
        }];

        userRecord.nexus_tool = {
            ...nexusTool,
            active_devices: updatedSeat,
            last_displacement_time: isClaimingSeat ? nowIso : (nexusTool.last_displacement_time || nowIso),
            displacement_velocity_count: isClaimingSeat ? ((nexusTool.displacement_velocity_count || 0) + 1) : 0
        };

        return {
            status: 200,
            headers: { ...corsHeaders, 'Date': new Date(now).toUTCString() },
            body: {
                success: true,
                status: 'active',
                active_seats: '1/1',
                watchlists: { F40: ['NSE:INFY'], S200: ['NSE:TCS'] }
            }
        };
    }

    return {
        handleHydrateRequest,
        getUserRecord: () => userRecord
    };
}

async function runSeatDisplacementTests() {
    console.log('================================================================');
    console.log('TEST SUITE 4: SERVER-SIDE SINGLE-SEAT DISPLACEMENT & RATE-LIMITING');
    console.log('================================================================');

    // Test 1: Device ID Validation
    {
        const h = createSeatManagerHarness();
        const res = await h.handleHydrateRequest({ deviceId: '' });
        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.error, 'DEVICE_ID_REQUIRED');
        console.log('✓ PASS: Request with empty deviceId rejected with HTTP 400.');
    }

    // Test 2: Device A claims seat, Device B requests without claim -> 403 DEVICE_DISPLACED
    {
        const h = createSeatManagerHarness();
        const t0 = Date.now();

        // Device A logs in and hydrates (claims initial seat)
        const resA = await h.handleHydrateRequest({
            deviceId: 'device_MacBook_Pro',
            deviceName: 'MacBook Pro M3',
            claimSeat: true,
            timestamp: t0
        });
        assert.strictEqual(resA.status, 200);
        assert.strictEqual(resA.body.active_seats, '1/1');

        // Device B (Windows Desktop) requests hydration WITHOUT claimSeat
        const resB = await h.handleHydrateRequest({
            deviceId: 'device_Windows_PC',
            deviceName: 'Windows Trading Rig',
            claimSeat: false,
            timestamp: t0 + 1000
        });

        assert.strictEqual(resB.status, 403, 'FAIL: Device B was not displaced!');
        assert.strictEqual(resB.body.error, 'DEVICE_DISPLACED');
        assert.strictEqual(resB.body.displaced_by, 'MacBook Pro M3');
        assert.ok(resB.headers['Date'], 'Authoritative HTTP Date header missing');

        console.log('✓ PASS: Device B received HTTP 403 DEVICE_DISPLACED identifying MacBook Pro M3.');
    }

    // Test 3: Device B explicitly claims seat -> Displaces Device A
    {
        const h = createSeatManagerHarness();
        const t0 = Date.now();

        // Device A starts with seat
        await h.handleHydrateRequest({
            deviceId: 'device_A',
            deviceName: 'Device Alpha',
            claimSeat: true,
            timestamp: t0
        });

        // Device B claims seat
        const resBClaim = await h.handleHydrateRequest({
            deviceId: 'device_B',
            deviceName: 'Device Bravo',
            claimSeat: true,
            timestamp: t0 + 5000
        });
        assert.strictEqual(resBClaim.status, 200, 'Device B failed to claim seat');

        // Now Device A polls or heartbeats -> Device A is displaced!
        const resAPoll = await h.handleHydrateRequest({
            deviceId: 'device_A',
            deviceName: 'Device Alpha',
            claimSeat: false,
            timestamp: t0 + 6000
        });
        assert.strictEqual(resAPoll.status, 403);
        assert.strictEqual(resAPoll.body.error, 'DEVICE_DISPLACED');
        assert.strictEqual(resAPoll.body.displaced_by, 'Device Bravo');

        console.log('✓ PASS: Device B claimed seat; Device A correctly rejected with HTTP 403 DEVICE_DISPLACED.');
    }

    // Test 4: Hostile Anti-Thrashing Ping-Pong Rate Limiting (> 4 switches in 10 mins returns HTTP 429)
    {
        const h = createSeatManagerHarness();
        const t0 = Date.now();

        // 1st switch (Device A claims)
        let res = await h.handleHydrateRequest({ deviceId: 'dev_A', deviceName: 'A', claimSeat: true, timestamp: t0 + 1000 });
        assert.strictEqual(res.status, 200);

        // 2nd switch (Device B claims)
        res = await h.handleHydrateRequest({ deviceId: 'dev_B', deviceName: 'B', claimSeat: true, timestamp: t0 + 2000 });
        assert.strictEqual(res.status, 200);

        // 3rd switch (Device A claims back)
        res = await h.handleHydrateRequest({ deviceId: 'dev_A', deviceName: 'A', claimSeat: true, timestamp: t0 + 3000 });
        assert.strictEqual(res.status, 200);

        // 4th switch (Device B claims back)
        res = await h.handleHydrateRequest({ deviceId: 'dev_B', deviceName: 'B', claimSeat: true, timestamp: t0 + 4000 });
        assert.strictEqual(res.status, 200);

        // 5th switch within 10 minutes -> MUST be rejected with HTTP 429 DISPLACEMENT_RATE_LIMITED!
        res = await h.handleHydrateRequest({ deviceId: 'dev_A', deviceName: 'A', claimSeat: true, timestamp: t0 + 5000 });
        assert.strictEqual(res.status, 429, 
            `FAIL: Thrashing allowed! Expected HTTP 429, got ${res.status}`);
        assert.strictEqual(res.body.error, 'DISPLACEMENT_RATE_LIMITED');

        console.log('✓ PASS: Anti-thrashing rate limiter engaged on 5th rapid switch within 10 mins (HTTP 429).');
    }

    // Test 5: 7-Day Stale Device Pruning
    {
        const h = createSeatManagerHarness();
        const eightDaysAgo = Date.now() - (8 * 24 * 60 * 60 * 1000);

        // Manually place stale device into record
        const record = h.getUserRecord();
        record.nexus_tool.active_devices = [{
            device_id: 'old_device_ghost',
            device_name: 'Stale Laptop',
            last_sync: new Date(eightDaysAgo).toISOString()
        }];

        // New device requests seat without claimSeat
        const resNew = await h.handleHydrateRequest({
            deviceId: 'new_device',
            deviceName: 'New Device',
            claimSeat: false,
            timestamp: Date.now()
        });

        // Stale device should have been pruned, so new device gets seat cleanly without 403
        assert.strictEqual(resNew.status, 200, 'FAIL: Stale 8-day device was not pruned!');
        assert.strictEqual(resNew.body.active_seats, '1/1');
        console.log('✓ PASS: Inactive device older than 7 days automatically pruned.');
    }

    console.log('ALL SEAT DISPLACEMENT & RATE-LIMITING TESTS PASSED CLEANLY (100% GREEN)');
}

runSeatDisplacementTests().catch(err => {
    console.error('Test Suite 4 Failure:', err);
    process.exit(1);
});
