/**
 * Automated Verification: TEST_03 Phase A - Service Worker Clean Startup & Localhost Purge
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('\n========================================================================');
console.log('--- RUNNING TEST: TEST_03 SERVICE WORKER STARTUP & LOCALHOST PURGE ---');
console.log('========================================================================\n');

const configJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'config.js'), 'utf8');
const backgroundJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'background.js'), 'utf8');

function runServiceWorkerTest({ initialStorage = {}, triggerEvent = 'onInstalled' } = {}) {
    const storageStore = new Map(Object.entries(initialStorage));
    const onInstalledListeners = [];
    const onStartupListeners = [];
    const errorLogs = [];
    const warnLogs = [];

    const mockChrome = {
        runtime: {
            onInstalled: {
                addListener: (fn) => onInstalledListeners.push(fn)
            },
            onStartup: {
                addListener: (fn) => onStartupListeners.push(fn)
            },
            onMessage: {
                addListener: () => {}
            }
        },
        storage: {
            local: {
                get: (keys, callback) => {
                    const result = {};
                    if (keys === null) {
                        for (const [k, v] of storageStore.entries()) {
                            result[k] = v;
                        }
                    } else if (Array.isArray(keys)) {
                        for (const k of keys) {
                            if (storageStore.has(k)) {
                                result[k] = storageStore.get(k);
                            }
                        }
                    } else if (typeof keys === 'string') {
                        if (storageStore.has(keys)) {
                            result[keys] = storageStore.get(keys);
                        }
                    }
                    if (typeof callback === 'function') callback(result);
                    return Promise.resolve(result);
                },
                set: (items, callback) => {
                    for (const [k, v] of Object.entries(items)) {
                        storageStore.set(k, v);
                    }
                    if (typeof callback === 'function') callback();
                    return Promise.resolve();
                },
                remove: (keys, callback) => {
                    const kList = Array.isArray(keys) ? keys : [keys];
                    for (const k of kList) {
                        storageStore.delete(k);
                    }
                    if (typeof callback === 'function') callback();
                    return Promise.resolve();
                }
            }
        },
        tabs: {
            query: async () => []
        },
        scripting: {
            executeScript: async () => {}
        }
    };

    const sandbox = {
        chrome: mockChrome,
        console: {
            log: () => {},
            warn: (...args) => warnLogs.push(args.join(' ')),
            error: (...args) => errorLogs.push(args.join(' '))
        },
        importScripts: (scriptName) => {
            if (scriptName === 'config.js') {
                vm.runInContext(configJsSource, context);
            }
        },
        setTimeout: setTimeout,
        clearTimeout: clearTimeout
    };
    sandbox.globalThis = sandbox;

    const context = vm.createContext(sandbox);

    // Run background.js
    vm.runInContext(backgroundJsSource, context);

    // Trigger onInstalled (which runs on extension reload / update)
    if (triggerEvent === 'onInstalled') {
        onInstalledListeners.forEach(listener => listener({ reason: 'update' }));
    } else if (triggerEvent === 'onStartup') {
        onStartupListeners.forEach(listener => listener());
    }

    return {
        storage: Object.fromEntries(storageStore.entries()),
        errorLogs,
        warnLogs,
        context
    };
}

// Test Case 1: Stale 'http://localhost:3000' origin purged and updated to prod origin
{
    console.log('[Test 1] Simulate stale storage with http://localhost:3000...');
    const res = runServiceWorkerTest({
        initialStorage: { hify_portal_origin: 'http://localhost:3000' }
    });
    assert.strictEqual(res.errorLogs.length, 0, 'Should have 0 errors');
    assert.strictEqual(res.storage.hify_portal_origin, 'https://www.happy-investing.in', 'Should overwrite localhost:3000 with PROD URL');
    console.log('  ✔ PASS: Localhost 3000 origin purged ➔ https://www.happy-investing.in');
}

// Test Case 2: Stale 'http://127.0.0.1:8000' origin purged
{
    console.log('[Test 2] Simulate stale storage with http://127.0.0.1:8000...');
    const res = runServiceWorkerTest({
        initialStorage: { hify_portal_origin: 'http://127.0.0.1:8000' }
    });
    assert.strictEqual(res.errorLogs.length, 0, 'Should have 0 errors');
    assert.strictEqual(res.storage.hify_portal_origin, 'https://www.happy-investing.in', 'Should overwrite 127.0.0.1 with PROD URL');
    console.log('  ✔ PASS: 127.0.0.1 origin purged ➔ https://www.happy-investing.in');
}

// Test Case 3: Empty storage initialized with PROD origin
{
    console.log('[Test 3] Empty initial storage (clean slate)...');
    const res = runServiceWorkerTest({
        initialStorage: {}
    });
    assert.strictEqual(res.errorLogs.length, 0, 'Should have 0 errors');
    assert.strictEqual(res.storage.hify_portal_origin, 'https://www.happy-investing.in', 'Empty origin should initialize to PROD URL');
    console.log('  ✔ PASS: Empty origin initialized ➔ https://www.happy-investing.in');
}

// Test Case 4: Stale dev origin purged and upgraded to prod
{
    console.log('[Test 4] Stale dev origin in storage purged to prod...');
    const res = runServiceWorkerTest({
        initialStorage: { hify_portal_origin: 'https://dev.happy-investing.in' }
    });
    assert.strictEqual(res.errorLogs.length, 0, 'Should have 0 errors');
    assert.strictEqual(res.storage.hify_portal_origin, 'https://www.happy-investing.in');
    console.log('  ✔ PASS: Stale dev origin purged ➔ https://www.happy-investing.in');
}

// Test Case 5: Legacy cached watchlists purged on install/reload
{
    console.log('[Test 5] Legacy cached watchlists containing "Flagship"...');
    const res = runServiceWorkerTest({
        initialStorage: {
            hify_cached_watchlists: { 'Flagship 50': ['TCS'] },
            hify_portal_origin: 'http://localhost:3000'
        }
    });
    assert.strictEqual(res.errorLogs.length, 0, 'Should have 0 errors');
    assert.strictEqual(res.storage.hify_cached_watchlists, undefined, 'Legacy watchlists should be purged');
    assert.strictEqual(res.storage.hify_portal_origin, 'https://www.happy-investing.in');
    console.log('  ✔ PASS: Legacy watchlists purged successfully.');
}

// Test Case 6: Global constants exposed on globalThis
{
    console.log('[Test 6] Verify HIFY_PORTAL_URL and TARGET_PORTAL exposed on globalThis...');
    const res = runServiceWorkerTest();
    assert.strictEqual(res.context.globalThis.HIFY_PORTAL_URL, 'https://www.happy-investing.in');
    assert.strictEqual(res.context.globalThis.TARGET_PORTAL, 'https://www.happy-investing.in');
    console.log('  ✔ PASS: Both globals match https://www.happy-investing.in on globalThis.');
}

console.log('\n========================================================================');
console.log('--- ALL TEST_03 INVARIANTS PASSED (0 ERRORS, 0 REJECTIONS) ---');
console.log('========================================================================\n');
