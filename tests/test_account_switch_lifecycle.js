/**
 * Automated Test Suite: Account-Switch Lifecycle & Stale Unlinked Invariants
 * 
 * Verifies:
 * TEST 1 — Fresh login (login B → token present → status verifying → hydrate → correct final state)
 * TEST 2 — Logout (logout → token absent → identity absent → status unlinked → extension locked)
 * TEST 3 — Same-account re-login (logout → login same account → new token → hydrate → correct entitlement)
 * TEST 4 — Account switch (Reviewer → logout → santech146 → new credentials → verifying → hydrate → santech146 entitlement)
 * TEST 5 — Reverse account switch (santech146 → logout → Reviewer → new credentials → verifying → hydrate → reviewer entitlement)
 * TEST 6 — No stale credential deletion (content.js never deletes newly stored Account B credentials due to stale unlinked)
 * TEST 7 — Active Nexus (Bearer = YES → hydrate = 200 → extension = unlocked)
 * TEST 8 — Member without Nexus (Bearer = YES → hydrate = 403 NEXUS_ACCESS_REQUIRED → extension = locked)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('\n========================================================================');
console.log('--- RUNNING ALL 8 LIFECYCLE & ENTITLEMENT TESTS ---');
console.log('========================================================================\n');

const configJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'config.js'), 'utf8');
const contentJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'content.js'), 'utf8');
const bridgeJsSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'hify_bridge.js'), 'utf8');

function createMockJwt(uid, email, expOffsetSec = 3600) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64').replace(/=/g, '');
    const payload = Buffer.from(JSON.stringify({
        sub: uid,
        email: email,
        exp: Math.floor(Date.now() / 1000) + expOffsetSec
    })).toString('base64').replace(/=/g, '');
    return `${header}.${payload}.mocksignature`;
}

function createHarness(options = {}) {
    const storageStore = new Map(Object.entries(options.storage || {}));
    const localStorageStore = new Map(Object.entries(options.localStorage || {}));
    const storageListeners = [];
    const runtimeMessageListeners = [];
    const windowMessageListeners = [];
    const authChangedListeners = [];
    const fetchCalls = [];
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
                return child;
            },
            querySelector(sel) {
                for (const c of this.children) {
                    if (sel.startsWith('#') && c.id === sel.slice(1)) return c;
                    const found = c.querySelector?.(sel);
                    if (found) return found;
                }
                return null;
            },
            querySelectorAll(sel) { return []; },
            addEventListener(event, fn) {},
            click() {}
        };
        if (id) domNodes.set(id, el);
        return el;
    }

    const documentBody = createMockElement('body');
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

    function notifyStorageListeners(changes) {
        for (const fn of storageListeners) {
            try { fn(changes, 'local'); } catch (e) { console.error('Storage listener err:', e); }
        }
    }

    const mockChrome = {
        runtime: {
            id: 'mock-ext-id',
            onMessage: {
                addListener(fn) { runtimeMessageListeners.push(fn); }
            },
            sendMessage(msg, cb) {
                process.nextTick(() => {
                    if (msg?.action === 'GET_VALID_TOKEN' || msg?.action === 'FORCE_TOKEN_REFRESH') {
                        if (cb) cb({ success: true, token: storageStore.get('hify_auth_token') });
                        return;
                    }
                    for (const fn of runtimeMessageListeners) {
                        try { fn(msg, {}, cb || (() => {})); } catch (e) {}
                    }
                });
            }
        },
        storage: {
            local: {
                get(keys, cb) {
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
                    if (cb) cb(res);
                },
                set(items, cb) {
                    const changes = {};
                    for (const [k, v] of Object.entries(items)) {
                        const oldVal = storageStore.get(k);
                        storageStore.set(k, v);
                        changes[k] = { oldValue: oldVal, newValue: v };
                    }
                    if (cb) cb();
                    notifyStorageListeners(changes);
                },
                remove(keys, cb) {
                    const arr = Array.isArray(keys) ? keys : [keys];
                    const changes = {};
                    for (const k of arr) {
                        const oldVal = storageStore.get(k);
                        storageStore.delete(k);
                        changes[k] = { oldValue: oldVal, newValue: undefined };
                    }
                    if (cb) cb();
                    notifyStorageListeners(changes);
                }
            },
            onChanged: {
                addListener(fn) { storageListeners.push(fn); }
            }
        }
    };

    const mockFetch = async (url, opts) => {
        fetchCalls.push({ url, opts });
        if (options.serverHandler) {
            return options.serverHandler(url, opts, fetchCalls.length);
        }
        return {
            status: 200,
            ok: true,
            json: async () => ({
                success: true,
                status: 'active',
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
        setTimeout: (fn, ms) => {
            const t = setTimeout(fn, ms);
            if (t && t.unref) t.unref();
            return t;
        },
        clearTimeout: (id) => clearTimeout(id),
        setInterval: (fn, ms) => {
            const timer = setInterval(fn, ms);
            if (timer && timer.unref) timer.unref();
            return timer;
        },
        clearInterval: (id) => clearInterval(id),
        addEventListener(event, fn) {
            if (event === 'message') windowMessageListeners.push(fn);
            if (event === 'hify_auth_changed') authChangedListeners.push(fn);
        },
        removeEventListener(e, fn) {},
        location: { origin: 'https://www.happy-investing.in', search: '?symbol=NSE:TCS' },
        MutationObserver: class {
            constructor(cb) { this.cb = cb; }
            observe() {}
            disconnect() {}
        },
        Node: { ELEMENT_NODE: 1 },
        console: console,
        URL: global.URL,
        atob: (s) => Buffer.from(s, 'base64').toString('binary')
    };
    windowObj.window = windowObj;
    windowObj.self = windowObj;
    windowObj.global = windowObj;

    const sandbox = vm.createContext(windowObj);
    vm.runInContext(configJsSource, sandbox);

    return {
        sandbox,
        windowObj,
        storageStore,
        localStorageStore,
        fetchCalls,
        domNodes,
        postTokenHandoff(payload) {
            const innerWin = vm.runInContext('window', sandbox);
            for (const fn of windowMessageListeners) {
                fn({
                    source: innerWin,
                    origin: 'https://www.happy-investing.in',
                    data: {
                        type: 'HIFY_AUTH_TOKEN_HANDOFF',
                        refreshToken: 'mock_refresh_token',
                        ...payload
                    }
                });
            }
        },
        fireLogout() {
            localStorageStore.set('hify_logged_out', 'true');
            localStorageStore.delete('hify_user_email');
            localStorageStore.delete('hify_user_uid');
            for (const fn of authChangedListeners) {
                fn({ detail: { action: 'logout' } });
            }
        }
    };
}

async function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runAll() {
    // -------------------------------------------------------------------------
    // TEST 1 — Fresh login
    // login B → token present → status verifying → hydrate → correct final state
    // -------------------------------------------------------------------------
    console.log('TEST 1 — Fresh login');
    {
        const tokenB = createMockJwt('uid_b', 'user_b@happy-investing.in');
        const h = createHarness({
            serverHandler: async (url, opts) => {
                const body = JSON.parse(opts.body);
                if (opts.headers?.Authorization) {
                    assert.strictEqual(body.email, 'user_b@happy-investing.in');
                    assert.strictEqual(opts.headers.Authorization, `Bearer ${tokenB}`);
                    return {
                        status: 200,
                        ok: true,
                        json: async () => ({
                            success: true,
                            status: 'active',
                            watchlists: {
                                F40: ['NSE:TCS'],
                                E40: ['NSE:INFY'],
                                S200: new Array(435).fill('NSE:TCS'),
                                OS200: ['NSE:AYE']
                            }
                        })
                    };
                }
                return {
                    status: 401,
                    ok: false,
                    json: async () => ({ success: false, error: 'AUTHENTICATION_REQUIRED' })
                };
            }
        });

        h.localStorageStore.set('hify_user_uid', 'uid_b');
        h.localStorageStore.set('hify_user_email', 'user_b@happy-investing.in');

        // Initialize bridge and content
        vm.runInContext(bridgeJsSource, h.sandbox);
        vm.runInContext(contentJsSource, h.sandbox);
        // Perform token handoff from portal
        h.postTokenHandoff({
            token: tokenB,
            email: 'user_b@happy-investing.in',
            uid: 'uid_b'
        });

        await sleep(50);

        assert.strictEqual(h.storageStore.get('hify_auth_token'), tokenB);
        assert.strictEqual(h.storageStore.get('hify_user_email'), 'user_b@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_user_uid'), 'uid_b');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'authorized');

        const overlay = h.domNodes.get('hify-lock-overlay');
        assert(overlay.style.display === 'none', 'Lock overlay should be hidden');
        console.log('  ✔ Passed TEST 1\n');
    }

    // -------------------------------------------------------------------------
    // TEST 2 — Logout
    // logout → token absent → identity absent → status unlinked → extension locked
    // -------------------------------------------------------------------------
    console.log('TEST 2 — Logout');
    {
        const tokenA = createMockJwt('uid_a', 'user_a@happy-investing.in');
        const h = createHarness({
            storage: {
                hify_auth_token: tokenA,
                hify_user_email: 'user_a@happy-investing.in',
                hify_user_uid: 'uid_a',
                hify_auth_status: 'authorized',
                hify_portal_origin: 'https://www.happy-investing.in'
            }
        });

        vm.runInContext(bridgeJsSource, h.sandbox);
        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        h.fireLogout();
        await sleep(50);

        assert.strictEqual(h.storageStore.get('hify_auth_token'), undefined, 'Token must be deleted');
        assert.strictEqual(h.storageStore.get('hify_user_email'), undefined, 'Email must be deleted');
        assert.strictEqual(h.storageStore.get('hify_user_uid'), undefined, 'UID must be deleted');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'unlinked', 'Status must be unlinked');

        const overlay = h.domNodes.get('hify-lock-overlay');
        assert(overlay.style.display !== 'none', 'Overlay must be shown on logout');
        const titleEl = h.domNodes.get('hify-lock-title');
        assert(titleEl && titleEl.textContent.includes('HIFY Account Required'), 'Must show Account Required message');
        console.log('  ✔ Passed TEST 2\n');
    }

    // -------------------------------------------------------------------------
    // TEST 3 — Same-account re-login
    // logout → login same account → new token → hydrate → correct entitlement
    // -------------------------------------------------------------------------
    console.log('TEST 3 — Same-account re-login');
    {
        let hydrateCalls = 0;
        const token1 = createMockJwt('uid_a', 'user_a@happy-investing.in', 100);
        const token2 = createMockJwt('uid_a', 'user_a@happy-investing.in', 3600);

        const h = createHarness({
            storage: {
                hify_auth_token: token1,
                hify_user_email: 'user_a@happy-investing.in',
                hify_user_uid: 'uid_a',
                hify_auth_status: 'authorized',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async (url, opts) => {
                hydrateCalls++;
                return {
                    status: 200,
                    ok: true,
                    json: async () => ({
                        success: true,
                        status: 'active',
                        watchlists: {
                            F40: ['NSE:TCS'],
                            E40: ['NSE:INFY'],
                            S200: new Array(435).fill('NSE:TCS'),
                            OS200: ['NSE:AYE']
                        }
                    })
                };
            }
        });

        vm.runInContext(bridgeJsSource, h.sandbox);
        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        // 1. Logout
        h.fireLogout();
        await sleep(50);
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'unlinked');

        // 2. Re-login same user with token2
        h.localStorageStore.delete('hify_logged_out');
        h.localStorageStore.set('hify_user_uid', 'uid_a');
        h.localStorageStore.set('hify_user_email', 'user_a@happy-investing.in');

        h.postTokenHandoff({
            token: token2,
            email: 'user_a@happy-investing.in',
            uid: 'uid_a'
        });

        await sleep(50);

        assert.strictEqual(h.storageStore.get('hify_auth_token'), token2);
        assert.strictEqual(h.storageStore.get('hify_user_email'), 'user_a@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'authorized');
        assert(hydrateCalls >= 1, 'Hydrate must have been called for re-login');
        console.log('  ✔ Passed TEST 3\n');
    }

    // -------------------------------------------------------------------------
    // TEST 4 — Account switch (Reviewer → logout → santech146)
    // -------------------------------------------------------------------------
    console.log('TEST 4 — Account switch: Reviewer → logout → santech146');
    {
        const reviewerToken = createMockJwt('reviewer_uid', 'reviewer@happy-investing.in');
        const santechToken = createMockJwt('santech_uid', 'santech146@happy-investing.in');
        let requestedAccount = null;

        const h = createHarness({
            storage: {
                hify_auth_token: reviewerToken,
                hify_user_email: 'reviewer@happy-investing.in',
                hify_user_uid: 'reviewer_uid',
                hify_auth_status: 'authorized',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async (url, opts) => {
                const body = JSON.parse(opts.body);
                requestedAccount = body.email;
                if (body.email === 'santech146@happy-investing.in') {
                    return {
                        status: 403,
                        ok: false,
                        json: async () => ({
                            success: false,
                            error: 'NEXUS_ACCESS_REQUIRED',
                            message: 'Nexus Pro subscription required.'
                        })
                    };
                }
                return {
                    status: 200,
                    ok: true,
                    json: async () => ({
                        success: true,
                        status: 'active',
                        watchlists: {
                            F40: ['NSE:TCS'],
                            E40: ['NSE:INFY'],
                            S200: new Array(435).fill('NSE:TCS'),
                            OS200: ['NSE:AYE']
                        }
                    })
                };
            }
        });

        vm.runInContext(bridgeJsSource, h.sandbox);
        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        // 1. Reviewer logout
        h.fireLogout();
        await sleep(50);
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'unlinked');

        // 2. santech146 login
        h.localStorageStore.delete('hify_logged_out');
        h.localStorageStore.set('hify_user_uid', 'santech_uid');
        h.localStorageStore.set('hify_user_email', 'santech146@happy-investing.in');

        h.postTokenHandoff({
            token: santechToken,
            email: 'santech146@happy-investing.in',
            uid: 'santech_uid'
        });

        await sleep(50);

        assert.strictEqual(requestedAccount, 'santech146@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_auth_token'), santechToken);
        assert.strictEqual(h.storageStore.get('hify_user_email'), 'santech146@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_user_uid'), 'santech_uid');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'locked');
        console.log('  ✔ Passed TEST 4\n');
    }

    // -------------------------------------------------------------------------
    // TEST 5 — Reverse account switch (santech146 → logout → Reviewer)
    // -------------------------------------------------------------------------
    console.log('TEST 5 — Reverse account switch: santech146 → logout → Reviewer');
    {
        const santechToken = createMockJwt('santech_uid', 'santech146@happy-investing.in');
        const reviewerToken = createMockJwt('reviewer_uid', 'reviewer@happy-investing.in');
        let requestedAccount = null;

        const h = createHarness({
            storage: {
                hify_auth_token: santechToken,
                hify_user_email: 'santech146@happy-investing.in',
                hify_user_uid: 'santech_uid',
                hify_auth_status: 'locked',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async (url, opts) => {
                const body = JSON.parse(opts.body);
                requestedAccount = body.email;
                if (body.email === 'reviewer@happy-investing.in') {
                    return {
                        status: 200,
                        ok: true,
                        json: async () => ({
                            success: true,
                            status: 'active',
                            watchlists: {
                                F40: ['NSE:TCS'],
                                E40: ['NSE:INFY'],
                                S200: new Array(435).fill('NSE:TCS'),
                                OS200: ['NSE:AYE']
                            }
                        })
                    };
                }
                return { status: 403, ok: false, json: async () => ({ success: false, error: 'LOCKED' }) };
            }
        });

        vm.runInContext(bridgeJsSource, h.sandbox);
        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        // 1. santech146 logout
        h.fireLogout();
        await sleep(50);
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'unlinked');

        // 2. Reviewer login
        h.localStorageStore.delete('hify_logged_out');
        h.localStorageStore.set('hify_user_uid', 'reviewer_uid');
        h.localStorageStore.set('hify_user_email', 'reviewer@happy-investing.in');

        h.postTokenHandoff({
            token: reviewerToken,
            email: 'reviewer@happy-investing.in',
            uid: 'reviewer_uid'
        });

        await sleep(50);

        assert.strictEqual(requestedAccount, 'reviewer@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_auth_token'), reviewerToken);
        assert.strictEqual(h.storageStore.get('hify_user_email'), 'reviewer@happy-investing.in');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'authorized');
        console.log('  ✔ Passed TEST 5\n');
    }

    // -------------------------------------------------------------------------
    // TEST 6 — No stale credential deletion
    // Verify content.js never deletes newly stored Account B credentials due to stale unlinked
    // -------------------------------------------------------------------------
    console.log('TEST 6 — No stale credential deletion');
    {
        const tokenB = createMockJwt('uid_b', 'user_b@happy-investing.in');
        let credentialsDeleted = false;

        const h = createHarness({
            // Storage has valid token/identity from Account B, but stale authStatus = 'unlinked'
            storage: {
                hify_auth_token: tokenB,
                hify_user_email: 'user_b@happy-investing.in',
                hify_user_uid: 'uid_b',
                hify_auth_status: 'unlinked',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async () => ({
                status: 200,
                ok: true,
                json: async () => ({
                    success: true,
                    status: 'active',
                    watchlists: {
                        F40: ['NSE:TCS'],
                        E40: ['NSE:INFY'],
                        S200: new Array(435).fill('NSE:TCS'),
                        OS200: ['NSE:AYE']
                    }
                })
            })
        });

        // Intercept remove calls
        const origRemove = h.windowObj.chrome.storage.local.remove;
        h.windowObj.chrome.storage.local.remove = (keys, cb) => {
            const arr = Array.isArray(keys) ? keys : [keys];
            if (arr.includes('hify_auth_token') || arr.includes('hify_user_email') || arr.includes('hify_user_uid')) {
                credentialsDeleted = true;
            }
            return origRemove(keys, cb);
        };

        // Run content script directly against this state
        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(150);

        assert.strictEqual(credentialsDeleted, false, 'content.js must NOT delete valid Account B credentials when stale unlinked is encountered!');
        assert.strictEqual(h.storageStore.get('hify_auth_token'), tokenB, 'Token must still be intact in storage');
        assert.strictEqual(h.storageStore.get('hify_user_email'), 'user_b@happy-investing.in', 'Email must still be intact in storage');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'authorized', 'Must evaluate to authorized');
        console.log('  ✔ Passed TEST 6\n');
    }

    // -------------------------------------------------------------------------
    // TEST 7 — Active Nexus (HTTP 200, Bearer = YES, unlocked)
    // -------------------------------------------------------------------------
    console.log('TEST 7 — Active Nexus (HTTP 200)');
    {
        const token = createMockJwt('active_uid', 'active@happy-investing.in');
        let bearerFound = false;

        const h = createHarness({
            storage: {
                hify_auth_token: token,
                hify_user_email: 'active@happy-investing.in',
                hify_user_uid: 'active_uid',
                hify_auth_status: 'verifying',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async (url, opts) => {
                if (opts.headers?.Authorization === `Bearer ${token}`) {
                    bearerFound = true;
                }
                return {
                    status: 200,
                    ok: true,
                    json: async () => ({
                        success: true,
                        status: 'active',
                        watchlists: {
                            F40: ['NSE:TCS'],
                            E40: ['NSE:INFY'],
                            S200: new Array(435).fill('NSE:TCS'),
                            OS200: ['NSE:AYE']
                        }
                    })
                };
            }
        });

        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        assert.strictEqual(bearerFound, true, 'Bearer token must be transmitted');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'authorized');
        const overlay = h.domNodes.get('hify-lock-overlay');
        assert(overlay.style.display === 'none', 'Overlay must be hidden');
        console.log('  ✔ Passed TEST 7\n');
    }

    // -------------------------------------------------------------------------
    // TEST 8 — Member without Nexus (HTTP 403 NEXUS_ACCESS_REQUIRED, Bearer = YES, locked)
    // -------------------------------------------------------------------------
    console.log('TEST 8 — Member without Nexus (HTTP 403)');
    {
        const token = createMockJwt('santech_uid', 'santech146@happy-investing.in');
        let bearerFound = false;

        const h = createHarness({
            storage: {
                hify_auth_token: token,
                hify_user_email: 'santech146@happy-investing.in',
                hify_user_uid: 'santech_uid',
                hify_auth_status: 'verifying',
                hify_portal_origin: 'https://www.happy-investing.in'
            },
            serverHandler: async (url, opts) => {
                if (opts.headers?.Authorization === `Bearer ${token}`) {
                    bearerFound = true;
                }
                return {
                    status: 403,
                    ok: false,
                    json: async () => ({
                        success: false,
                        error: 'NEXUS_ACCESS_REQUIRED',
                        message: 'TradingView watchlists sync is exclusive to HIFY Nexus Pro members.'
                    })
                };
            }
        });

        vm.runInContext(contentJsSource, h.sandbox);
        await sleep(50);

        assert.strictEqual(bearerFound, true, 'Bearer token must be transmitted');
        assert.strictEqual(h.storageStore.get('hify_auth_status'), 'locked');
        const overlay = h.domNodes.get('hify-lock-overlay');
        assert(overlay.style.display !== 'none', 'Overlay must be visible');
        const titleEl = h.domNodes.get('hify-lock-title');
        assert(titleEl && titleEl.textContent.includes('Nexus Pro Required'), 'Must show Nexus Pro Required');
        console.log('  ✔ Passed TEST 8\n');
    }

    console.log('========================================================================');
    console.log('✔ ALL 8 TESTS PASSED CONGRUENTLY WITH 0 REGRESSIONS');
    console.log('========================================================================\n');
    process.exit(0);
}

runAll().catch(err => {
    console.error('Test Suite Failed:', err);
    process.exit(1);
});
