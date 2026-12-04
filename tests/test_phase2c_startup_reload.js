/**
 * Automated Test Suite: Phase 2C Startup & Reload UX Invariants
 * Tests:
 *  - Test A: Startup with custom lists (immediate render before server request)
 *  - Test B: Startup with no custom lists (official lists render normally)
 *  - Test C: ↺ with custom lists (active custom list preserved)
 *  - Test D: ↺ with deleted custom list (not resurrected)
 *  - Test E: ↺ followed by 503 (last-known-good official + custom remain, no lock)
 *  - Test F: Live hydration after startup (official updates, custom lists preserved)
 *  - Test G: Malformed 200 (retains last-known-good, custom lists unchanged, no lock)
 *  - Test H: Account isolation (User A custom lists never bleed to User B)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('\n======================================================');
console.log('--- RUNNING TEST SUITE: PHASE 2C STARTUP & RELOAD ---');
console.log('======================================================\n');

const contentJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'content.js'), 'utf8');

// Helper to create a mock DOM environment
function createMockEnvironment(options = {}) {
    const storageStore = new Map(Object.entries(options.storage || {}));
    const localStorageStore = new Map(Object.entries(options.localStorage || {}));
    const storageListeners = [];
    const messageListeners = [];
    let serverFetchCount = 0;
    let serverFetchDeferred = null;

    const domNodes = new Map();

    function createMockElement(tag, id = '') {
        const el = {
            tagName: tag.toUpperCase(),
            id: id,
            className: '',
            classList: {
                _classes: new Set(),
                add(...cls) { cls.forEach(c => this._classes.add(c)); },
                remove(...cls) { cls.forEach(c => this._classes.delete(c)); },
                toggle(c) { if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c); },
                contains(c) { return this._classes.has(c); }
            },
            style: {
                setProperty(prop, val) { this[prop] = val; },
                removeProperty(prop) { delete this[prop]; }
            },
            children: [],
            childNodes: [],
            _innerHTML: '',
            _id: id,
            set id(newId) {
                if (this._id) domNodes.delete(this._id);
                this._id = newId;
                if (newId) domNodes.set(newId, this);
            },
            get id() { return this._id || ''; },
            set innerHTML(html) {
                this._innerHTML = html;
                this.children = [];
                this.childNodes = [];
                if (!html) return;
                const matches = html.matchAll(/<([a-z0-9-]+)[^>]*id=["']([^"']+)["'][^>]*>/gi);
                for (const m of matches) {
                    const tag = m[1];
                    const childId = m[2];
                    const child = createMockElement(tag, childId);
                    domNodes.set(childId, child);
                    this.appendChild(child);
                }
            },
            get innerHTML() { return this._innerHTML || ''; },
            textContent: '',
            value: '',
            disabled: false,
            selected: false,
            dataset: {},
            attributes: {},
            getAttribute(k) { return this.attributes[k] || null; },
            setAttribute(k, v) { this.attributes[k] = v; },
            removeAttribute(k) { delete this.attributes[k]; },
            appendChild(child) {
                this.children.push(child);
                this.childNodes.push(child);
                child.parentElement = this;
                return child;
            },
            removeChild(child) {
                const idx = this.children.indexOf(child);
                if (idx !== -1) this.children.splice(idx, 1);
                const nIdx = this.childNodes.indexOf(child);
                if (nIdx !== -1) this.childNodes.splice(nIdx, 1);
                return child;
            },
            querySelector(sel) {
                for (const c of this.children) {
                    if (sel.startsWith('#') && c.id === sel.slice(1)) return c;
                    if (sel.startsWith('.') && c.className.includes(sel.slice(1))) return c;
                    const found = c.querySelector?.(sel);
                    if (found) return found;
                }
                return null;
            },
            querySelectorAll(sel) {
                let res = [];
                for (const c of this.children) {
                    if (sel.startsWith('.') && c.className.includes(sel.slice(1))) res.push(c);
                    if (c.querySelectorAll) res = res.concat(c.querySelectorAll(sel));
                }
                return res;
            },
            addEventListener(event, fn) {
                this._handlers = this._handlers || {};
                this._handlers[event] = this._handlers[event] || [];
                this._handlers[event].push(fn);
            },
            click() {
                if (typeof this.onclick === 'function') {
                    this.onclick({ target: this, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
                }
                if (this._handlers?.['click']) {
                    this._handlers['click'].forEach(h => h({ target: this, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }));
                }
            }
        };
        if (id) domNodes.set(id, el);
        return el;
    }

    // Default container setup
    const documentBody = createMockElement('body');
    documentBody.classList = {
        add(c) {}, remove(c) {}, toggle(c) {}, contains(c) { return false; }
    };
    documentBody.getBoundingClientRect = () => ({ width: 300, height: 600 });

    const mockDocument = {
        body: documentBody,
        head: createMockElement('head'),
        title: 'NSE:TCS Chart',
        createElement(tag) { return createMockElement(tag); },
        getElementById(id) {
            return domNodes.get(id) || null;
        },
        querySelector(sel) {
            if (sel === 'title') return { textContent: 'NSE:TCS Chart' };
            if (sel.startsWith('#')) return this.getElementById(sel.slice(1));
            return null;
        },
        querySelectorAll(sel) { return []; },
        addEventListener(e, fn) {}
    };

    const mockLocalStorage = {
        getItem(k) { return localStorageStore.has(k) ? localStorageStore.get(k) : null; },
        setItem(k, v) { localStorageStore.set(k, String(v)); },
        removeItem(k) { localStorageStore.delete(k); },
        clear() { localStorageStore.clear(); }
    };

    const mockChrome = {
        runtime: {
            id: 'mock-ext-id',
            onMessage: {
                addListener(fn) { messageListeners.push(fn); }
            }
        },
        storage: {
            local: {
                get(keys, cb) {
                    process.nextTick(() => {
                        let res = {};
                        if (keys === null || keys === undefined) {
                            for (const [k, v] of storageStore.entries()) res[k] = v;
                        } else if (Array.isArray(keys)) {
                            for (const k of keys) {
                                if (storageStore.has(k)) res[k] = storageStore.get(k);
                            }
                        } else if (typeof keys === 'string') {
                            if (storageStore.has(keys)) res[keys] = storageStore.get(keys);
                        }
                        cb(res);
                    });
                },
                set(items, cb) {
                    process.nextTick(() => {
                        for (const [k, v] of Object.entries(items)) {
                            storageStore.set(k, v);
                        }
                        if (cb) cb();
                    });
                },
                remove(keys, cb) {
                    process.nextTick(() => {
                        const arr = Array.isArray(keys) ? keys : [keys];
                        for (const k of arr) storageStore.delete(k);
                        if (cb) cb();
                    });
                }
            },
            onChanged: {
                addListener(fn) { storageListeners.push(fn); }
            }
        }
    };

    const mockFetch = async (url, opts) => {
        if (url && url.includes('/api/extension/hydrate')) {
            serverFetchCount++;
        }
        if (options.serverHandler) {
            return options.serverHandler(url, opts, serverFetchCount);
        }
        return {
            status: 200,
            ok: true,
            json: async () => ({
                success: true,
                watchlists: {
                    F40: ['NSE:BAJAJ-AUTO', 'NSE:MARUTI'],
                    E40: ['NSE:EICHERMOT'],
                    S200: new Array(435).fill('NSE:TCS'),
                    OS200: new Array(9).fill('NSE:AYE')
                }
            })
        };
    };

    const windowObj = {
        HIFY_PORTAL_URL: 'https://www.happy-investing.in',
        document: mockDocument,
        localStorage: mockLocalStorage,
        chrome: mockChrome,
        fetch: mockFetch,
        setTimeout: (fn, ms) => setTimeout(fn, ms),
        clearTimeout: (id) => clearTimeout(id),
        setInterval: (fn, ms) => {
            const t = setInterval(fn, ms);
            if (t && t.unref) t.unref();
            return t;
        },
        clearInterval: (id) => clearInterval(id),
        addEventListener(e, fn) {},
        removeEventListener(e, fn) {},
        location: { search: '?symbol=NSE:TCS' },
        MutationObserver: class {
            constructor(cb) { this.cb = cb; }
            observe() {}
            disconnect() {}
        },
        Node: { ELEMENT_NODE: 1 },
        console: console
    };
    windowObj.window = windowObj;
    windowObj.global = windowObj;
    windowObj.globalThis = windowObj;

    return {
        window: windowObj,
        storageStore,
        localStorageStore,
        domNodes,
        getServerFetchCount: () => serverFetchCount,
        runScript() {
            const context = vm.createContext(windowObj);
            vm.runInContext(contentJsSource, context);
            return windowObj;
        }
    };
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper to inspect select options
function getRenderedOptions(selectEl) {
    const options = [];
    for (const group of selectEl.children) {
        if (group.tagName === 'OPTGROUP') {
            for (const opt of group.children) {
                options.push({
                    value: opt.value,
                    text: opt.textContent,
                    selected: Boolean(opt.selected),
                    group: group.label
                });
            }
        } else if (group.tagName === 'OPTION') {
            options.push({
                value: group.value,
                text: group.textContent,
                selected: Boolean(group.selected),
                group: null
            });
        }
    }
    return options;
}

// =========================================================================
// TEST A — Startup with custom lists
// =========================================================================
async function testA() {
    console.log('Test A: Startup with custom lists (immediate local render before server)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_a@happy-investing.in',
            hify_user_uid: 'uid_a',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS', 'NSE:INFY'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_a: {
                S1: [],
                S2: [],
                S3: [],
                S4: [],
                MyBreakouts: ['NSE:RELIANCE', 'NSE:TITAN']
            }
        },
        serverHandler: async () => {
            // Intentionally slow server response to prove local startup render is immediate
            await sleep(200);
            return {
                status: 200,
                ok: true,
                json: async () => ({
                    success: true,
                    watchlists: {
                        F40: ['NSE:TCS', 'NSE:INFY'],
                        E40: ['NSE:EICHERMOT'],
                        S200: new Array(435).fill('NSE:ABB'),
                        OS200: new Array(9).fill('NSE:AYE')
                    }
                })
            };
        }
    });

    env.runScript();

    // Give 1 tick for local storage callback
    await sleep(25);

    const selectEl = env.domNodes.get('hify-wl-select');
    assert(selectEl, 'Selector element should exist');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    // FIRST RENDERED SELECTOR CONTAINS ALL LISTS BEFORE SERVER RESPONDS
    assert(optValues.includes('F40'), 'F40 should be rendered');
    assert(optValues.includes('E40'), 'E40 should be rendered');
    assert(optValues.includes('S200'), 'S200 should be rendered');
    assert(optValues.includes('OS200'), 'OS200 should be rendered');
    assert(optValues.includes('S1'), 'S1 should be rendered');
    assert(optValues.includes('S2'), 'S2 should be rendered');
    assert(optValues.includes('S3'), 'S3 should be rendered');
    assert(optValues.includes('S4'), 'S4 should be rendered');
    assert(optValues.includes('MyBreakouts'), 'MyBreakouts should be rendered immediately');

    const myBreakoutsOpt = opts.find(o => o.value === 'MyBreakouts');
    assert.strictEqual(myBreakoutsOpt.text, 'MyBreakouts (2)', 'MyBreakouts should show count (2)');

    // Verify server has not even completed yet
    assert.strictEqual(env.getServerFetchCount(), 1, 'Server request started in background');

    // Wait for server hydration to complete
    await sleep(250);

    // After server hydration, MyBreakouts still exists and unchanged
    const optsAfter = getRenderedOptions(selectEl);
    assert(optsAfter.map(o => o.value).includes('MyBreakouts'), 'MyBreakouts preserved after server response');
    console.log('  ✔ Passed Test A');
}

// =========================================================================
// TEST B — Startup with no custom lists
// =========================================================================
async function testB() {
    console.log('Test B: Startup with no custom lists');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_b@happy-investing.in',
            hify_user_uid: 'uid_b',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            }
        }
    });

    env.runScript();
    await sleep(50);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(optValues.includes('F40'), 'F40 should be rendered');
    assert(optValues.includes('E40'), 'E40 should be rendered');
    assert(optValues.includes('S200'), 'S200 should be rendered');
    assert(optValues.includes('OS200'), 'OS200 should be rendered');
    assert(optValues.includes('S1'), 'Default S1 should be seeded');
    assert(!optValues.includes('MyBreakouts'), 'Non-existent custom list should not be present');
    console.log('  ✔ Passed Test B');
}

// =========================================================================
// TEST C — ↺ with custom lists
// =========================================================================
async function testC() {
    console.log('Test C: ↺ with custom lists (active selection preserved)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_c@happy-investing.in',
            hify_user_uid: 'uid_c',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_c: {
                S1: [],
                S2: [],
                S3: [],
                S4: [],
                MyBreakouts: ['NSE:INFY']
            }
        },
        localStorage: {
            hify_tv_active_watchlist_v1: 'MyBreakouts'
        }
    });

    env.runScript();
    await sleep(50);

    const selectEl = env.domNodes.get('hify-wl-select');
    let opts = getRenderedOptions(selectEl);
    let myBreakoutsOpt = opts.find(o => o.value === 'MyBreakouts');
    assert(myBreakoutsOpt.selected, 'MyBreakouts should initially be active');

    // Click ↺ reload button
    const resetBtn = env.domNodes.get('hify-btn-reset-wl');
    assert(resetBtn, 'Reset button should exist');
    resetBtn.click();

    // Confirm reload dialog
    const confirmBtn = env.domNodes.get('hify-dialog-action');
    assert(confirmBtn, 'Confirm button in dialog should exist');
    confirmBtn.click();

    await sleep(50);

    opts = getRenderedOptions(selectEl);
    myBreakoutsOpt = opts.find(o => o.value === 'MyBreakouts');
    assert(myBreakoutsOpt, 'MyBreakouts must still exist after ↺');
    assert(myBreakoutsOpt.selected, 'MyBreakouts must remain active after ↺');

    console.log('  ✔ Passed Test C');
}

// =========================================================================
// TEST D — ↺ with deleted custom list
// =========================================================================
async function testD() {
    console.log('Test D: ↺ with deleted custom list (not resurrected)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_d@happy-investing.in',
            hify_user_uid: 'uid_d',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_d: {
                S1: [],
                S2: [],
                S3: []
                // S4 and DeletedList were deleted by user
            },
            hify_custom_watchlists_uid_d_cleared: false
        }
    });

    env.runScript();
    await sleep(50);

    const resetBtn = env.domNodes.get('hify-btn-reset-wl');
    resetBtn.click();
    const confirmBtn = env.domNodes.get('hify-dialog-action');
    confirmBtn.click();

    await sleep(50);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(!optValues.includes('DeletedList'), 'Deleted list must not be resurrected');
    assert(!optValues.includes('S4'), 'Deleted S4 must not be resurrected');
    assert(optValues.includes('S1'), 'Remaining S1 should exist');
    console.log('  ✔ Passed Test D');
}

// =========================================================================
// TEST E — ↺ followed by 503
// =========================================================================
async function testE() {
    console.log('Test E: ↺ followed by 503 (no lock, custom & official lists retained)');
    let return503 = false;
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_e@happy-investing.in',
            hify_user_uid: 'uid_e',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_e: {
                S1: [],
                MyBreakouts: ['NSE:TITAN']
            }
        },
        localStorage: {
            hify_tv_active_watchlist_v1: 'MyBreakouts'
        },
        serverHandler: async () => {
            if (return503) {
                return {
                    status: 503,
                    ok: false,
                    json: async () => ({ error: 'SERVICE_UNAVAILABLE', message: 'Temporary outage' })
                };
            }
            return {
                status: 200,
                ok: true,
                json: async () => ({
                    success: true,
                    watchlists: {
                        F40: ['NSE:TCS'],
                        E40: ['NSE:EICHERMOT'],
                        S200: new Array(435).fill('NSE:ABB'),
                        OS200: new Array(9).fill('NSE:AYE')
                    }
                })
            };
        }
    });

    env.runScript();
    await sleep(50);

    // Now simulate 503 on next request
    return503 = true;

    // Trigger reload
    const resetBtn = env.domNodes.get('hify-btn-reset-wl');
    resetBtn.click();
    const confirmBtn = env.domNodes.get('hify-dialog-action');
    confirmBtn.click();

    await sleep(100);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(optValues.includes('MyBreakouts'), 'MyBreakouts must remain after 503');
    assert(optValues.includes('F40'), 'Official F40 must remain after 503');
    assert(optValues.includes('S200'), 'Official S200 must remain after 503');

    const overlay = env.domNodes.get('hify-lock-overlay');
    assert.strictEqual(overlay.style.display, 'none', 'Lock overlay must NOT be displayed on 503');

    const myBreakoutsOpt = opts.find(o => o.value === 'MyBreakouts');
    assert(myBreakoutsOpt.selected, 'MyBreakouts must remain active selection');
    console.log('  ✔ Passed Test E');
}

// =========================================================================
// TEST F — Live hydration after startup
// =========================================================================
async function testF() {
    console.log('Test F: Live hydration after startup (official updates, custom preserved)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_f@happy-investing.in',
            hify_user_uid: 'uid_f',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_f: {
                S1: ['NSE:INFY'],
                CustomAlpha: ['NSE:RELIANCE', 'NSE:HDFCBANK']
            }
        },
        serverHandler: async () => {
            return {
                status: 200,
                ok: true,
                json: async () => ({
                    success: true,
                    watchlists: {
                        F40: ['NSE:BAJAJ-AUTO', 'NSE:MARUTI'],
                        E40: ['NSE:ACC'],
                        S200: new Array(435).fill('NSE:SIEMENS'),
                        OS200: new Array(9).fill('NSE:MASFIN')
                    }
                })
            };
        }
    });

    env.runScript();
    await sleep(100);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(optValues.includes('CustomAlpha'), 'CustomAlpha preserved');
    assert(optValues.includes('S1'), 'S1 preserved');
    const customAlphaOpt = opts.find(o => o.value === 'CustomAlpha');
    assert.strictEqual(customAlphaOpt.text, 'CustomAlpha (2)', 'Custom list content intact');

    console.log('  ✔ Passed Test F');
}

// =========================================================================
// TEST G — Malformed 200 payload
// =========================================================================
async function testG() {
    console.log('Test G: Malformed 200 payload (retains last-known-good, custom lists unchanged, no lock)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_g@happy-investing.in',
            hify_user_uid: 'uid_g',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_uid_g: {
                S1: [],
                SpecialList: ['NSE:WIPRO']
            }
        },
        serverHandler: async () => {
            // Malformed response: missing S200 array
            return {
                status: 200,
                ok: true,
                json: async () => ({
                    success: true,
                    watchlists: {
                        corrupted: true
                    }
                })
            };
        }
    });

    env.runScript();
    await sleep(100);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(optValues.includes('SpecialList'), 'SpecialList must remain intact');
    assert(optValues.includes('S200'), 'Official S200 must remain last-known-good');
    const overlay = env.domNodes.get('hify-lock-overlay');
    assert.strictEqual(overlay.style.display, 'none', 'Lock overlay must NOT be displayed on malformed 200');

    console.log('  ✔ Passed Test G');
}

// =========================================================================
// TEST H — Account isolation
// =========================================================================
async function testH() {
    console.log('Test H: Account isolation (User A lists never appear for User B)');
    const env = createMockEnvironment({
        storage: {
            hify_user_email: 'user_b@happy-investing.in',
            hify_user_uid: 'user_b_uid',
            hify_auth_status: 'authorized',
            hify_cached_watchlists: {
                F40: ['NSE:TCS'],
                E40: ['NSE:EICHERMOT'],
                S200: new Array(435).fill('NSE:ABB'),
                OS200: new Array(9).fill('NSE:AYE')
            },
            hify_custom_watchlists_user_a_uid: {
                UserASecretList: ['NSE:TCS']
            },
            hify_custom_watchlists_user_b_uid: {
                UserBPersonalList: ['NSE:INFY']
            }
        }
    });

    env.runScript();
    await sleep(50);

    const selectEl = env.domNodes.get('hify-wl-select');
    const opts = getRenderedOptions(selectEl);
    const optValues = opts.map(o => o.value);

    assert(optValues.includes('UserBPersonalList'), 'User B list must be rendered');
    assert(!optValues.includes('UserASecretList'), 'User A list must NEVER appear for User B');

    console.log('  ✔ Passed Test H');
}

async function runAllTests() {
    try {
        await testA();
        await testB();
        await testC();
        await testD();
        await testE();
        await testF();
        await testG();
        await testH();

        console.log('\n======================================================');
        console.log('✔ ALL 8 AUTOMATED TESTS PASSED WITH 0 FAILURES!');
        console.log('======================================================\n');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ TEST SUITE FAILED:', err);
        process.exit(1);
    }
}

runAllTests();
