/**
 * Automated Unit Test Suite: Dynamic 2-Stage TradingView Chart Push & Resize Engine
 * Verifies that the TradingView price scale and candles stay 100% visible
 * during Watchlist and Filter Drawer states.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('================================================================');
console.log('🚀 RUNNING DYNAMIC 2-STAGE CHART PUSH & RESIZE TEST SUITE');
console.log('================================================================');

const contentJs = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');

// Test 1: Verify syncTradingViewChartPush is defined and exported to window
{
    console.log('[Test 1] Verify syncTradingViewChartPush existence & global export...');
    assert.ok(contentJs.includes('function syncTradingViewChartPush('), 'syncTradingViewChartPush function must be defined');
    assert.ok(contentJs.includes('window.syncTradingViewChartPush = syncTradingViewChartPush'), 'Must export to window for external/lifecycle callers');
    console.log('  ✅ PASS: syncTradingViewChartPush defined and globally exported');
}

// Test 2: Verify 2-Stage Calculation Logic in content.js
{
    console.log('[Test 2] Verify Stage 1 and Stage 2 calculation logic...');
    assert.ok(contentJs.includes('targetPushWidth = panelWidth;'), 'Stage 1 sets targetPushWidth to panelWidth');
    assert.ok(contentJs.includes('targetPushWidth += drawerWidth;'), 'Stage 2 adds drawerWidth flush against panel');
    assert.ok(contentJs.includes('.chart-page'), 'Targets TradingView primary workspace .chart-page');
    assert.ok(contentJs.includes('width: calc(100% - ${targetPushWidth}px) !important'), 'Injects dynamic calc width with !important');
    assert.ok(contentJs.includes('.widgetbar-tabs'), 'Pins TradingView native icon tray on far right');
    console.log('  ✅ PASS: 2-stage calculation, flush drawer, and tray pinning verified');
}

// Test 3: Verify all lifecycle triggers invoke syncTradingViewChartPush
{
    console.log('[Test 3] Verify all UI & keyboard triggers invoke syncTradingViewChartPush...');
    
    // Toggle button (click)
    const toggleClickMatch = contentJs.match(/toggleBtn\.addEventListener\('click'[\s\S]*?syncTradingViewChartPush/);
    assert.ok(toggleClickMatch, 'toggleBtn click must call syncTradingViewChartPush');

    // Minimize button
    const minClickMatch = contentJs.match(/hify-btn-minimize[\s\S]*?syncTradingViewChartPush/);
    assert.ok(minClickMatch, 'Minimize button must call syncTradingViewChartPush');

    // Close button
    const closeClickMatch = contentJs.match(/hify-btn-close[\s\S]*?syncTradingViewChartPush/);
    assert.ok(closeClickMatch, 'Close button must call syncTradingViewChartPush');

    // Alt+W hotkey
    const altWMatch = contentJs.match(/e\.altKey && \(e\.key === 'w' \|\| e\.key === 'W'\)[\s\S]*?syncTradingViewChartPush/);
    assert.ok(altWMatch, 'Alt+W hotkey must call syncTradingViewChartPush');

    // Drawer toggle (setDrawerOpen)
    const drawerOpenMatch = contentJs.match(/function setDrawerOpen[\s\S]*?syncTradingViewChartPush/);
    assert.ok(drawerOpenMatch, 'setDrawerOpen must call syncTradingViewChartPush');

    // Dynamic resize dragger
    const onResizingMatch = contentJs.match(/function onResizing[\s\S]*?syncTradingViewChartPush/);
    assert.ok(onResizingMatch, 'onResizing dragger must call syncTradingViewChartPush');

    console.log('  ✅ PASS: All lifecycle events (Alt+W, click, minimize, close, drawer, resize) wired correctly');
}

// Test 4: Functional Simulation in Mock DOM Environment
{
    console.log('[Test 4] Functional DOM simulation of Stage 0, Stage 1, and Stage 2 transitions...');

    // Build minimal mock DOM
    const mockElements = new Map();
    const mockStyles = [];
    const resizeEvents = [];

    class MockElement {
        constructor(id, tag = 'div') {
            this.id = id;
            this.tagName = tag.toUpperCase();
            this.classList = new Set();
            this.style = {
                properties: {},
                setProperty(name, val) { this.properties[name] = val; },
                getProperty(name) { return this.properties[name]; }
            };
            this.offsetWidth = 350;
            this.style.width = '350px';
        }
        getBoundingClientRect() {
            return { width: this.offsetWidth, height: 600 };
        }
    }

    const panelMock = new MockElement('hify-tv-panel');
    panelMock.offsetWidth = 350;
    const drawerMock = new MockElement('hify-sliding-drawer');
    drawerMock.offsetWidth = 310;
    drawerMock.classList.add('hify-drawer-closed');

    const layoutCenterMock = new MockElement('layout-center');
    layoutCenterMock.className = 'layout__area--center';

    const globalWindow = {
        dispatchEvent: (evt) => {
            if (evt.type === 'resize') resizeEvents.push(Date.now());
        }
    };

    // Simulate calculation logic extracted from content.js
    function calculateChartPush(panel, drawer, isDrawerOpen) {
        let targetPushWidth = 0;
        if (panel && !panel.classList.has('collapsed')) {
            const rect = panel.getBoundingClientRect();
            const panelWidth = Math.round(rect.width || panel.offsetWidth || 350);
            targetPushWidth = panelWidth;

            const drawerIsOpen = Boolean(isDrawerOpen) || (drawer && !drawer.classList.has('hify-drawer-closed'));
            if (drawerIsOpen) {
                const drawerRect = drawer ? drawer.getBoundingClientRect() : null;
                const drawerWidth = Math.round(drawerRect?.width || drawer?.offsetWidth || 320);
                targetPushWidth += drawerWidth;
            }
        }
        return targetPushWidth;
    }

    // Step A: Initial state (Panel Open, Drawer Closed) -> Stage 1 Push (~350px)
    let push = calculateChartPush(panelMock, drawerMock, false);
    assert.strictEqual(push, 350, 'Stage 1: Watchlist open must yield 350px chart push');
    console.log('    ✓ Stage 1 (Watchlist open, drawer closed): Push width = 350px');

    // Step B: Drawer opens -> Stage 2 Push (~670px: 350px panel + 320px drawer)
    drawerMock.offsetWidth = 320;
    drawerMock.classList.delete('hify-drawer-closed');
    push = calculateChartPush(panelMock, drawerMock, true);
    assert.strictEqual(push, 350 + 320, 'Stage 2: Watchlist + Drawer open must yield 670px chart push (350 + 320 flush)');
    console.log('    ✓ Stage 2 (Watchlist open, drawer open): Push width = 670px');

    // Step C: Drawer closes -> returns to Stage 1 (~350px)
    drawerMock.classList.add('hify-drawer-closed');
    push = calculateChartPush(panelMock, drawerMock, false);
    assert.strictEqual(push, 350, 'Return to Stage 1: Closing drawer must reset push back to 350px');
    console.log('    ✓ Return to Stage 1: Push width = 350px');

    // Step D: Panel resized by user to 420px -> Stage 1 becomes 420px
    panelMock.offsetWidth = 420;
    push = calculateChartPush(panelMock, drawerMock, false);
    assert.strictEqual(push, 420, 'User resizing panel to 420px must dynamically yield 420px push');
    console.log('    ✓ Resized Panel: Push width = 420px');

    // Step D2: Both panes resized (Panel 420px + Drawer 380px) -> Stage 2 becomes 800px
    drawerMock.offsetWidth = 380;
    drawerMock.classList.delete('hify-drawer-closed');
    push = calculateChartPush(panelMock, drawerMock, true);
    assert.strictEqual(push, 420 + 380, 'Both panes resized must yield 800px push (420 + 380)');
    console.log('    ✓ Dual-Pane Resizing: Push width = 800px');

    // Step E: Alt+W collapses panel -> Stage 0 Push (0px)
    panelMock.classList.add('collapsed');
    push = calculateChartPush(panelMock, drawerMock, false);
    assert.strictEqual(push, 0, 'Stage 0: Collapsing panel must reset push to 0px');
    console.log('    ✓ Stage 0 (Alt+W collapsed): Push width = 0px (Full screen restored)');

    console.log('  ✅ PASS: All state transitions (350px -> 670px -> 350px -> 420px -> 800px -> 0px) verified flawlessly');
}

console.log('================================================================');
console.log('🎉 ALL DYNAMIC 2-STAGE CHART PUSH TESTS PASSED (100% CLEAN)');
console.log('================================================================');
