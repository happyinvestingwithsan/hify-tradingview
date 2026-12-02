/**
 * Test Suite 3: Tombstone-Based Merging Engine & Immortal Item Deletion
 * Hostile QA Simulation by Subagent Gamma
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Load config.js directly to test actual production code
const configContent = fs.readFileSync(path.join(__dirname, '../extension/config.js'), 'utf8');

// Evaluate in sandbox
const sandbox = {};
const fn = new Function('window', 'globalThis', configContent);
fn(sandbox, sandbox);

const mergeWatchlistEnvelopes = sandbox.mergeWatchlistEnvelopes;
const getActiveTickersFromRecord = sandbox.getActiveTickersFromRecord;
const convertLegacyWatchlistsToRecords = sandbox.convertLegacyWatchlistsToRecords;

assert.ok(typeof mergeWatchlistEnvelopes === 'function', 'mergeWatchlistEnvelopes not loaded');
assert.ok(typeof getActiveTickersFromRecord === 'function', 'getActiveTickersFromRecord not loaded');
assert.ok(typeof convertLegacyWatchlistsToRecords === 'function', 'convertLegacyWatchlistsToRecords not loaded');

console.log('================================================================');
console.log('TEST SUITE 3: TOMBSTONE-BASED MERGING ENGINE & IMMORTAL ITEM DELETION');
console.log('================================================================');

// Test 1: Immortal Item Deletion (The Classic Zombie Item Bug)
{
    // Device A and Device B both had INFY added at t=1000
    // Device A deletes INFY at t=2000
    const deviceA_Env = {
        version: 2,
        device_id: 'device_A',
        last_modified: 2000,
        watchlists: {
            'Tech': {
                id: 'wl_tech',
                name: 'Tech',
                created_at: 1000,
                updated_at: 2000,
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000, removed_at: 2000 }, // Deleted on A
                    'NSE:TCS': { symbol: 'NSE:TCS', added_at: 1000 }                      // Still present
                }
            }
        }
    };

    // Device B has a stale copy where INFY was never removed
    const deviceB_Env = {
        version: 2,
        device_id: 'device_B',
        last_modified: 1500,
        watchlists: {
            'Tech': {
                id: 'wl_tech',
                name: 'Tech',
                created_at: 1000,
                updated_at: 1500,
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000 },
                    'NSE:TCS': { symbol: 'NSE:TCS', added_at: 1000 },
                    'NSE:WIPRO': { symbol: 'NSE:WIPRO', added_at: 1400 } // Added on B
                }
            }
        }
    };

    // Both directions must yield identical deterministic results
    const mergedAtoB = mergeWatchlistEnvelopes(deviceA_Env, deviceB_Env);
    const mergedBtoA = mergeWatchlistEnvelopes(deviceB_Env, deviceA_Env);

    const activeA = getActiveTickersFromRecord(mergedAtoB.watchlists['Tech']);
    const activeB = getActiveTickersFromRecord(mergedBtoA.watchlists['Tech']);

    assert.deepStrictEqual(activeA.sort(), ['NSE:TCS', 'NSE:WIPRO'].sort(),
        'FAIL: Zombie item resurrection! INFY resurrected after deletion on Device A');
    assert.deepStrictEqual(activeB.sort(), ['NSE:TCS', 'NSE:WIPRO'].sort(),
        'FAIL: Merging is not commutative! B->A gave different result from A->B');

    console.log('✓ PASS: Deleted item (NSE:INFY) stays permanently deleted without zombie resurrection.');
}

// Test 2: Item Re-Addition after Prior Deletion (Resurrection by Explicit User Action)
{
    // Device A deleted INFY at t=2000
    const deviceA_Env = {
        version: 2,
        device_id: 'device_A',
        last_modified: 2000,
        watchlists: {
            'Tech': {
                id: 'wl_tech',
                name: 'Tech',
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000, removed_at: 2000 }
                }
            }
        }
    };

    // User at t=3000 explicitly re-adds INFY on Device B
    const deviceB_Env = {
        version: 2,
        device_id: 'device_B',
        last_modified: 3000,
        watchlists: {
            'Tech': {
                id: 'wl_tech',
                name: 'Tech',
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 3000 } // Added after deletion timestamp
                }
            }
        }
    };

    const merged = mergeWatchlistEnvelopes(deviceA_Env, deviceB_Env);
    const active = getActiveTickersFromRecord(merged.watchlists['Tech']);

    assert.ok(active.includes('NSE:INFY'),
        'FAIL: Explicitly re-added item was mistakenly suppressed by stale tombstone!');
    console.log('✓ PASS: Explicitly re-added stock correctly overrides historical tombstone.');
}

// Test 3: Watchlist-Level Tombstoning (Watchlist Deletion Persistence)
{
    const deviceA_Env = {
        version: 2,
        device_id: 'device_A',
        last_modified: 5000,
        watchlists: {
            'Decommissioned Portfolio': {
                id: 'wl_old',
                name: 'Decommissioned Portfolio',
                created_at: 1000,
                updated_at: 5000,
                deleted_at: 5000, // Tombstoned
                items: {
                    'NSE:RELIANCE': { symbol: 'NSE:RELIANCE', added_at: 1000 }
                }
            }
        }
    };

    const deviceB_Env = {
        version: 2,
        device_id: 'device_B',
        last_modified: 2000,
        watchlists: {
            'Decommissioned Portfolio': {
                id: 'wl_old',
                name: 'Decommissioned Portfolio',
                created_at: 1000,
                updated_at: 2000,
                items: {
                    'NSE:RELIANCE': { symbol: 'NSE:RELIANCE', added_at: 1000 },
                    'NSE:HDFCBANK': { symbol: 'NSE:HDFCBANK', added_at: 1500 }
                }
            }
        }
    };

    const merged = mergeWatchlistEnvelopes(deviceA_Env, deviceB_Env);
    const record = merged.watchlists['Decommissioned Portfolio'];

    assert.ok(record.deleted_at === 5000, 'FAIL: Watchlist deletion tombstone lost in merge');
    const activeTickers = getActiveTickersFromRecord(record);
    assert.strictEqual(activeTickers.length, 0, 'FAIL: Deleted watchlist still yielded active tickers');

    console.log('✓ PASS: Watchlist deletion tombstone successfully propagated across devices.');
}

// Test 4: Watchlist Renaming Tombstone Collision
{
    // Device A renames "Alpha" to "Beta" at t=4000
    const deviceA_Env = {
        version: 2,
        device_id: 'device_A',
        last_modified: 4000,
        watchlists: {
            'Alpha': {
                id: 'wl_1',
                name: 'Alpha',
                deleted_at: 4000,
                updated_at: 4000,
                items: {}
            },
            'Beta': {
                id: 'wl_1',
                name: 'Beta',
                created_at: 1000,
                updated_at: 4000,
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000 }
                }
            }
        }
    };

    // Device B has old "Alpha"
    const deviceB_Env = {
        version: 2,
        device_id: 'device_B',
        last_modified: 2000,
        watchlists: {
            'Alpha': {
                id: 'wl_1',
                name: 'Alpha',
                created_at: 1000,
                updated_at: 2000,
                items: {
                    'NSE:INFY': { symbol: 'NSE:INFY', added_at: 1000 }
                }
            }
        }
    };

    const merged = mergeWatchlistEnvelopes(deviceA_Env, deviceB_Env);

    assert.ok(merged.watchlists['Alpha'].deleted_at === 4000, 'FAIL: Old watchlist name revived');
    assert.ok(merged.watchlists['Beta'], 'FAIL: New watchlist name missing');
    assert.deepStrictEqual(getActiveTickersFromRecord(merged.watchlists['Beta']), ['NSE:INFY']);
    assert.deepStrictEqual(getActiveTickersFromRecord(merged.watchlists['Alpha']), []);

    console.log('✓ PASS: Watchlist renaming tombstone retired old name and activated renamed list.');
}

// Test 5: Legacy Primitive Array Migration
{
    const legacy = {
        'S1': ['NSE:INFY', 'NSE:TCS'],
        'S2': ['NSE:RELIANCE']
    };

    const records = convertLegacyWatchlistsToRecords(legacy);
    assert.strictEqual(typeof records.S1, 'object');
    assert.strictEqual(records.S1.name, 'S1');
    assert.strictEqual(records.S1.items['NSE:INFY'].symbol, 'NSE:INFY');
    assert.deepStrictEqual(getActiveTickersFromRecord(records.S1), ['NSE:INFY', 'NSE:TCS']);
    assert.deepStrictEqual(getActiveTickersFromRecord(records.S2), ['NSE:RELIANCE']);

    console.log('✓ PASS: Legacy primitive watchlist arrays seamlessly migrated to structured records.');
}

console.log('ALL TOMBSTONE ENGINE TESTS PASSED CLEANLY (100% GREEN)');
