/**
 * Automated QA Test Suite: TradingView Drawing Capture, IndexedDB, Manage Layout Drawings & Clear TV
 * Tests tv_main_bridge.js and content.js drawing migration logic end-to-end in Node.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const bridgePath = path.join(__dirname, '../extension/tv_main_bridge.js');
const contentPath = path.join(__dirname, '../extension/content.js');

const bridgeSrc = fs.readFileSync(bridgePath, 'utf8');
const contentSrc = fs.readFileSync(contentPath, 'utf8');

console.log('================================================================');
console.log('🚀 RUNNING DRAWING MIGRATION & CLEAR PIPELINE QA SUITE');
console.log('================================================================');

let passed = 0;
let failed = 0;

function runTest(name, fn) {
    try {
        fn();
        console.log(`  ✅ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ❌ FAIL: ${name}`);
        console.error('    ', err.message);
        failed++;
    }
}

async function runAsyncTest(name, fn) {
    try {
        await fn();
        console.log(`  ✅ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ❌ FAIL: ${name}`);
        console.error('    ', err.message);
        failed++;
    }
}

// ============================================================================
// PART 1: MAIN-World Bridge (tv_main_bridge.js) Functional VM Tests
// ============================================================================
function createBridgeSandbox({ activeSymbol = 'NSE:BAJAJ_AUTO', dataSources = [], paneSources = [], shapes = [], useWidgetOnly = false } = {}) {
    let currentSym = activeSymbol;
    let modelSources = [...dataSources];
    let pSources = [...paneSources];
    let apiShapes = [...shapes];
    const removedEntityIds = [];
    let removeAllShapesCalls = 0;
    const createdShapes = [];
    const setSymbolCalls = [];
    const listeners = {};

    const mainSeries = {
        id: () => 'main_series_1',
        symbolInfo: () => ({ full_name: currentSym })
    };

    const chartModel = {
        mainSeries: () => mainSeries,
        dataSources: () => [mainSeries, ...modelSources],
        panes: () => [{ dataSources: () => pSources }],
        lightUpdate: () => {},
        undoModel: () => ({
            beginUndoMacro: () => {},
            endUndoMacro: () => {},
            removeSource: (src) => {
                modelSources = modelSources.filter(s => s !== src);
                pSources = pSources.filter(s => s !== src);
            }
        }),
        removeSource: (src) => {
            modelSources = modelSources.filter(s => s !== src);
            pSources = pSources.filter(s => s !== src);
        },
        setSymbol: (sym) => {
            setSymbolCalls.push({ via: 'chartModel', sym });
            currentSym = sym.toUpperCase();
        }
    };

    const chartApi = {
        symbol: () => currentSym,
        symbolExt: () => ({ full_name: currentSym }),
        setSymbol: (sym) => {
            setSymbolCalls.push({ via: 'chartApi', sym });
            currentSym = sym.toUpperCase();
        },
        removeEntity: (id) => {
            removedEntityIds.push(id);
            modelSources = modelSources.filter(s => (typeof s.id === 'function' ? s.id() : s.id) !== id);
            pSources = pSources.filter(s => (typeof s.id === 'function' ? s.id() : s.id) !== id);
            apiShapes = apiShapes.filter(s => s.id !== id);
        },
        getAllShapes: () => apiShapes.map(s => ({ id: s.id, name: s.name })),
        getShapeById: (id) => {
            const found = apiShapes.find(s => s.id === id);
            if (!found) return null;
            return {
                getPoints: () => found.points || [],
                getProperties: () => found.properties || {},
                setProperties: () => {}
            };
        },
        removeAllShapes: () => {
            removeAllShapesCalls++;
            apiShapes = [];
            modelSources = [];
            pSources = [];
        },
        createMultipointShape: (pts, opts) => {
            const id = `created_${createdShapes.length + 1}`;
            createdShapes.push({ id, pts, opts });
            return id;
        },
        createShape: (pt, opts) => {
            const id = `created_${createdShapes.length + 1}`;
            createdShapes.push({ id, pts: [pt], opts });
            return id;
        },
        getVisibleRange: () => ({ from: 1700000000, to: 1700100000 })
    };

    const chartWidget = {
        model: () => chartModel,
        activate: () => {},
        setSymbol: (sym) => {
            setSymbolCalls.push({ via: 'chartWidget', sym });
            currentSym = sym.toUpperCase();
        }
    };

    const postedMessages = [];
    const windowObj = {
        addEventListener: (ev, fn) => {
            listeners[ev] = listeners[ev] || [];
            listeners[ev].push(fn);
        },
        postMessage: (data) => {
            postedMessages.push(data);
        },
        localStorage: {
            _store: {},
            setItem(k, v) { this._store[k] = String(v); },
            getItem(k) { return this._store[k] || null; },
            removeItem(k) { delete this._store[k]; }
        }
    };

    if (useWidgetOnly) {
        windowObj.chartWidgetCollection = {
            activeChartWidget: { value: () => chartWidget }
        };
    } else {
        windowObj.TradingViewApi = {
            activeChart: () => chartApi,
            _activeChartWidgetWV: { value: () => chartWidget }
        };
    }

    const sandbox = {
        window: windowObj,
        document: { querySelector: () => null },
        Node: function Node() {},
        Window: function Window() {},
        Set,
        Map,
        WeakSet,
        Array,
        Object,
        String,
        Number,
        Boolean,
        Date,
        Math,
        JSON,
        console
    };
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(bridgeSrc, sandbox);

    return {
        window: windowObj,
        setCurrentSym: (s) => { currentSym = s; },
        getModelSources: () => modelSources,
        getPaneSources: () => pSources,
        getApiShapes: () => apiShapes,
        getRemovedEntityIds: () => removedEntityIds,
        getRemoveAllShapesCalls: () => removeAllShapesCalls,
        getCreatedShapes: () => createdShapes,
        getSetSymbolCalls: () => setSymbolCalls,
        dispatchMessage: (msg) => {
            (listeners.message || []).forEach(fn => fn({ source: windowObj, data: msg }));
        },
        postedMessages
    };
}

(async () => {
    // Test 1: Capture Layer A with canonical vs TV symbol (-/& vs _) and minified constructor
    runTest('tv_main_bridge: captures drawings when activeSymbol is NSE:BAJAJ_AUTO and source symbol is NSE:BAJAJ-AUTO or bare', () => {
        const sb = createBridgeSandbox({
            activeSymbol: 'NSE:BAJAJ_AUTO',
            dataSources: [
                {
                    id: () => 'lt1',
                    isLineTool: true,
                    constructor: { name: 'minified_x' },
                    state: () => ({ type: 'LineToolTrendLine', points: [{ time_t: 1700000100, price: 8500 }, { time_t: 1700000200, price: 8600 }], state: { symbol: 'NSE:BAJAJ-AUTO' } }),
                    points: () => [{ time_t: 1700000100, price: 8500 }, { time_t: 1700000200, price: 8600 }]
                },
                {
                    id: () => 'lt2',
                    isLineTool: true,
                    toolName: 'LineToolHorzLine',
                    state: () => ({ type: 'LineToolHorzLine', points: [{ time_t: 1700000100, price: 8400 }], state: { symbol: 'BAJAJ_AUTO' } }),
                    points: () => [{ time_t: 1700000100, price: 8400 }]
                }
            ]
        });
        const res = sb.window.__hifyCaptureActiveChartDrawings();
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.count, 2, `Expected 2 drawings, got ${res.count}`);
    });

    // Test 2: Capture Layer B fallback when chartModel.dataSources() has 0 LineTools but chartApi.getAllShapes() has shapes
    runTest('tv_main_bridge: falls back to chartApi.getAllShapes() when chartModel has 0 LineTools', () => {
        const sb = createBridgeSandbox({
            activeSymbol: 'NSE:RELIANCE',
            dataSources: [],
            shapes: [
                { id: 'shape_1', name: 'trend_line', points: [{ time: 1700000100, price: 2900 }, { time: 1700000200, price: 2950 }], properties: { linecolor: '#ff0000' } }
            ]
        });
        const res = sb.window.__hifyCaptureActiveChartDrawings();
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.count, 1, `Expected 1 shape from Layer B fallback, got ${res.count}`);
    });

    // Test 3: Clear falls back to removeAllShapes() when chartModel has 0 LineTools but getAllShapes() has shapes
    runTest('tv_main_bridge: clearActiveChartDrawings clears via removeAllShapes() when chartModel has 0 LineTools', () => {
        const sb = createBridgeSandbox({
            activeSymbol: 'NSE:RELIANCE',
            dataSources: [],
            shapes: [
                { id: 'shape_1', name: 'trend_line', points: [{ time: 1700000100, price: 2900 }] }
            ]
        });
        const clr = sb.window.__hifyClearActiveChartDrawings();
        assert.strictEqual(clr.ok, true);
        assert.strictEqual(clr.removedCount, 1, `Expected removedCount 1, got ${clr.removedCount}`);
        assert.strictEqual(sb.getRemoveAllShapesCalls(), 1);
        assert.strictEqual(sb.getApiShapes().length, 0);
    });

    // Test 4: Restore handles canonical NSE:M&M vs TV NSE:M_M
    await runAsyncTest('tv_main_bridge: restoreChartDrawings matches canonical NSE:M&M against active NSE:M_M', async () => {
        const sb = createBridgeSandbox({ activeSymbol: 'NSE:M_M' });
        const res = await sb.window.__hifyRestoreChartDrawings([
            {
                id: 'd1',
                type: 'LineToolTrendLine',
                symbol: 'NSE:M&M',
                state: {
                    type: 'LineToolTrendLine',
                    points: [{ time_t: 1700000100, price: 2500 }, { time_t: 1700000200, price: 2600 }],
                    state: {}
                }
            }
        ]);
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.restoredCount, 1, `Expected 1 restored drawing, got ${res.restoredCount}`);
    });

    // Test 5: HIFY_TV_SET_SYMBOL_REQ works via chartWidget when TradingViewApi is absent
    runTest('tv_main_bridge: HIFY_TV_SET_SYMBOL_REQ works via chartWidget when TradingViewApi is absent', () => {
        const sb = createBridgeSandbox({ activeSymbol: 'NSE:TCS', useWidgetOnly: true });
        sb.dispatchMessage({ type: 'HIFY_TV_SET_SYMBOL_REQ', requestId: 'req_1', symbol: 'NSE:INFY' });
        const msg = sb.postedMessages.find(m => m.type === 'HIFY_TV_SET_SYMBOL_RES' && m.requestId === 'req_1');
        assert.ok(msg && msg.ok, `Expected HIFY_TV_SET_SYMBOL_RES ok=true, got ${JSON.stringify(msg)}`);
        assert.strictEqual(sb.window.__hifyGetActiveChartSymbol(), 'NSE:INFY');
    });

    // Test 6: Capture handles WatchedValue symbol object, empty points() + normalizedPoints(), and Set dataSources
    runTest('tv_main_bridge: captures drawings when symbol is WatchedValue object and normalizedPoints is used', () => {
        const sb = createBridgeSandbox({
            activeSymbol: 'NASDAQ:BKNG',
            dataSources: [
                {
                    id: () => 'lt_wv_1',
                    isLineDataSource: () => true,
                    symbol: { value: () => 'NASDAQ:BKNG', subscribe: () => {} },
                    points: () => [],
                    normalizedPoints: () => [{ time_t: 1700000100, price: 3500 }, { time_t: 1700000200, price: 3600 }],
                    state: () => ({ type: 'LineToolTrendLine', state: {} })
                }
            ]
        });
        const res = sb.window.__hifyCaptureActiveChartDrawings();
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.count, 1, `Expected 1 captured drawing, got ${res.count}`);
        assert.strictEqual(res.drawings[0].symbol, 'NASDAQ:BKNG');
        assert.strictEqual(res.drawings[0].state.points.length, 2);
    });

    // Test 7: Restore does not coerce time_t: null to 0 when time is present, and falls back to createMultipointShape for 1-point tools
    await runAsyncTest('tv_main_bridge: restoreChartDrawings ignores null time_t and uses valid time', async () => {
        const sb = createBridgeSandbox({ activeSymbol: 'NASDAQ:BKNG' });
        const res = await sb.window.__hifyRestoreChartDrawings([
            {
                id: 'd_null_t',
                type: 'LineToolHorzLine',
                symbol: 'NASDAQ:BKNG',
                state: {
                    type: 'LineToolHorzLine',
                    points: [{ time_t: null, time: 1700000500, price: 3550 }],
                    state: {}
                }
            }
        ]);
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.restoredCount, 1);
        const created = sb.getCreatedShapes();
        assert.strictEqual(created.length, 1);
        assert.strictEqual(created[0].pts[0].time, 1700000500);
        assert.strictEqual(created[0].pts[0].price, 3550);
    });

    // Test 8: Capture enriches minified LineTool type via chartApi.getAllShapes(), and restore handles ms timestamps
    await runAsyncTest('tv_main_bridge: capture enriches minified tool type via getAllShapes and restore handles ms timestamps', async () => {
        const sb = createBridgeSandbox({
            activeSymbol: 'BSE:TCS',
            dataSources: [
                {
                    id: () => 'lt_min_1',
                    isLineTool: true,
                    constructor: { name: 'minified_cls' },
                    points: () => [{ time_t: 1700000100000, price: 3800 }, { time_t: 1700000200000, price: 3900 }],
                    state: () => ({ state: {} })
                }
            ],
            shapes: [
                { id: 'lt_min_1', name: 'trend_line', points: [], properties: {} }
            ]
        });
        const cap = sb.window.__hifyCaptureActiveChartDrawings();
        assert.strictEqual(cap.ok, true);
        assert.strictEqual(cap.count, 1);
        assert.strictEqual(cap.drawings[0].type, 'trend_line');

        const res = await sb.window.__hifyRestoreChartDrawings(cap.drawings);
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.restoredCount, 1);
        const created = sb.getCreatedShapes();
        assert.strictEqual(created[0].opts.shape, 'trend_line');
        assert.strictEqual(created[0].pts[0].time, 1700000100);
    });

    // ============================================================================
    // PART 2: Static & Behavioral Invariant Checks on content.js
    // ============================================================================
    runTest('content.js: normalizeDrawingSymbolKey normalizes - and & to _ or symbolsMatchForImport is used in refreshLayoutMigrationAudit', () => {
        // Check that refreshLayoutMigrationAudit does not rely solely on un-normalized exact dbMap.get(item.symbol)
        const auditBlock = contentSrc.match(/async function refreshLayoutMigrationAudit[\s\S]*?return layoutMigrationAudit;\s*\}/);
        assert.ok(auditBlock, 'refreshLayoutMigrationAudit must exist');
        assert.ok(
            auditBlock[0].includes('getDbCountForAuditSymbol') || auditBlock[0].includes('symbolsMatchForImport') || auditBlock[0].includes('replace(/[-&]/g'),
            'refreshLayoutMigrationAudit must normalize -/& vs _ when matching DB counts'
        );
    });

    runTest('content.js: runBatchImportFromManageDrawings skips already-matched tickers when limitVal > 0', () => {
        const importBlock = contentSrc.match(/async function runBatchImportFromManageDrawings[\s\S]*?setBatchImportButtonsDisabled\(false\);/);
        assert.ok(importBlock, 'runBatchImportFromManageDrawings must exist');
        assert.ok(
            importBlock[0].includes('unmatchedTickers') || importBlock[0].includes('isAlreadyMatched') || importBlock[0].includes('pendingTickers'),
            'When limitVal > 0, runBatchImportFromManageDrawings must pick pending/unmatched tickers instead of always re-running allTickers[0]'
        );
    });

    runTest('content.js: executeTradingViewSymbolSearchSwitch does not grab Manage layout drawings dialog as symbol search', () => {
        const searchBlock = contentSrc.match(/function executeTradingViewSymbolSearchSwitch[\s\S]*?return false;\s*\}/);
        assert.ok(searchBlock, 'executeTradingViewSymbolSearchSwitch must exist');
        assert.ok(
            searchBlock[0].includes('manage-drawings') || searchBlock[0].includes('Manage\\s+(layout\\s+)?drawings') || searchBlock[0].includes('findManageLayoutDrawingsDialog'),
            'executeTradingViewSymbolSearchSwitch must exclude Manage layout drawings dialog when locating symbol search dialog'
        );
    });

    runTest('content.js: runBatchClearAllTvDrawings guards against clearing when 0 drawings loaded', () => {
        const clearBlock = contentSrc.match(/async function runBatchClearAllTvDrawings[\s\S]*?setBatchImportButtonsDisabled\(false\);/);
        assert.ok(clearBlock, 'runBatchClearAllTvDrawings must exist');
        assert.ok(
            clearBlock[0].includes('clearedMap.clear()') && (clearBlock[0].includes('capAfterSwitch') || clearBlock[0].includes('waitForChartDrawingsToLoad')),
            'runBatchClearAllTvDrawings must reset clearedMap at start and verify drawings loaded before clearing'
        );
    });

    runTest('content.js: deleteSymbolDrawingsFromDb normalizes symbol key before store.delete', () => {
        const delBlock = contentSrc.match(/async function deleteSymbolDrawingsFromDb[\s\S]*?\}\s*\n/);
        assert.ok(delBlock, 'deleteSymbolDrawingsFromDb must exist');
        assert.ok(
            delBlock[0].includes('normalizeDrawingSymbolKey'),
            'deleteSymbolDrawingsFromDb must normalize symbol key before store.delete'
        );
    });

    runTest('content.js: syncActiveStockWithChart does not overwrite drawing status while isDrawingSyncBusy is true', () => {
        const syncBlock = contentSrc.match(/function syncActiveStockWithChart[\s\S]*?refreshDrawingSaveStatusForSymbol[^\n]*/);
        assert.ok(syncBlock, 'syncActiveStockWithChart must exist');
        assert.ok(
            syncBlock[0].includes('!isDrawingSyncBusy') || syncBlock[0].includes('if (isDrawingSyncBusy) return'),
            'syncActiveStockWithChart must guard refreshDrawingSaveStatusForSymbol with !isDrawingSyncBusy'
        );
    });

    console.log('\n================================================================');
    console.log(`DRAWING PIPELINE QA SUMMARY: ${passed} passed, ${failed} failed`);
    console.log('================================================================');
    if (failed > 0) process.exit(1);
})();
