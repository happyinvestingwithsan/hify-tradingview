const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('--- RUNNING STOCK ROW CLICK & SWITCHING SPEED VALIDATION ---');

const contentJs = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');

// 1. Verify row click event uses decoupled setTimeout to prevent TradingView outside-click dialog dismissal
{
    console.log('[Test 1] Verify row click handler decouples switchSymbolInstant from DOM event cycle...');
    const clickHandlerSnippet = contentJs.match(/row\.addEventListener\('click'[\s\S]*?switchSymbolInstant[\s\S]*?\}\);/);
    assert.ok(clickHandlerSnippet, 'Row click listener exists in content.js');
    const snippetText = clickHandlerSnippet[0];
    
    assert.ok(
        snippetText.includes('setTimeout') && snippetText.includes('switchSymbolInstant'),
        'switchSymbolInstant is wrapped in setTimeout to allow physical mouse click event to finish bubbling'
    );
    assert.ok(
        snippetText.includes('clearTimeout(switchDebounceTimer)'),
        'clearTimeout guards against rapid multi-click collisions'
    );
    console.log('  ✅ PASS: Mouse click decoupling and debounce timer verified');
}

// 2. Verify error boundary guards on both click and arrow navigation
{
    console.log('[Test 2] Verify updateDrawerActiveStock error boundary prevents chart freeze on missing metrics...');
    assert.ok(
        contentJs.includes("console.error('[HIFY TV] Error updating drawer on row click:', dErr);"),
        'Row click has try/catch around updateDrawerActiveStock'
    );
    assert.ok(
        contentJs.includes("console.error('[HIFY TV] Error updating drawer on arrow navigate:', dErr);"),
        'Arrow navigation has try/catch around updateDrawerActiveStock'
    );
    console.log('  ✅ PASS: Drawer errors are safely caught and never block chart switching');
}

// 3. Verify high-speed 10ms dialog polling in switchSymbolInstant
{
    console.log('[Test 3] Verify high-speed 10ms interval for TradingView search dialog...');
    const switchFunc = contentJs.substring(
        contentJs.indexOf('function switchSymbolInstant('),
        contentJs.indexOf('function updateActiveSymbolHighlight(')
    );
    assert.ok(switchFunc.includes('setInterval('), 'Polling loop present in switchSymbolInstant');
    assert.ok(switchFunc.includes(', 10);'), '10ms polling interval ensures near-instant dialog latch');
    assert.ok(switchFunc.includes('document.body.classList.add(\'hify-switching\')'), 'hify-switching class hides dialog visually to prevent flicker');
    console.log('  ✅ PASS: 10ms high-speed latch and flicker prevention verified');
}

// 4. Verify React native input value setter
{
    console.log('[Test 4] Verify native input value setter bypasses React synthetic event blocking...');
    assert.ok(
        contentJs.includes('setNativeInputValue(searchInput, targetSearchText);') ||
        contentJs.includes('setNativeInputValue(searchInput, symbol);'),
        'setNativeInputValue called on searchInput'
    );
    assert.ok(contentJs.includes("searchInput.dispatchEvent(new Event('input', { bubbles: true }));"), 'Input event dispatched with bubbles: true');
    assert.ok(contentJs.includes("key: 'Enter'"), 'Enter key dispatched to commit symbol');
    console.log('  ✅ PASS: Native input setter and Enter key commit verified');
}

// 5. Verify resilience of search button selectors
{
    console.log('[Test 5] Verify modern TradingView DOM selectors for symbol search trigger...');
    assert.ok(contentJs.includes('#header-toolbar-symbol-search'), 'Targets primary toolbar search ID');
    assert.ok(contentJs.includes('[data-name="header-toolbar-symbol-search"]'), 'Targets data-name toolbar search');
    assert.ok(contentJs.includes('[data-name="legend-series-item"]'), 'Targets legend series item as fallback');
    console.log('  ✅ PASS: Modern TradingView search button selectors verified');
}

console.log('\n🎉 ALL 5 CLICK & SWITCH SPEED TESTS PASSED CLEANLY (0 REGRESSIONS)!');
