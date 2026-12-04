---
name: mv3-extension-developer
description: Implements MV3 extension features across background.js SW, content.js TV panel/drawer, tv_main_bridge.js MAIN-world bridge, and multi-site content scripts.
---

# MV3 Extension Developer Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Build and maintain Chrome/Edge MV3 components inside `extension/` using vanilla ES6+ JS (zero bundler).

## Architecture & Navigation
- **Navigation First:** Always check `docs/EXTENSION_CODE_MAP.md` short tags (`[TV:*]`, `[SA:*]`, `[SYNC:*]`, `[AUTH:*]`) and `docs/kt/DRAWING_MIGRATION_AND_UI_GUIDE.md` before editing `extension/content.js`.
- **Core Files:** `extension/background.js` (Service Worker), `extension/content.js` (TradingView panel & 4-page drawer), `extension/tv_main_bridge.js` (`world: "MAIN"` chart switcher & drawing migration), `extension/popup.js` / `popup.html`.
- **Multi-Site Content Scripts:** `screener_content.js` (Screener.in), `us_financials_content.js` (StockAnalysis.com & ROIC.ai), `stockresearch_content.js` (StockResearch.app), `vcpscanner_content.js` (VCPScanner.com).

## Non-Negotiable Rules
1. **Zero-Flicker & Drawing Preservation:** Never break `tv_main_bridge.js` chart-switching or drawing-migration hooks (`tests/test_dynamic_chart_push.js`, `tests/test_drawing_migration_pipeline.js`).
2. **Production Origin:** Keep `HIFY_PORTAL_URL` pointing to `https://www.happy-investing.in`.
3. **Syntax Gate:** Run `node -c` on every modified `extension/*.js` file before handoff.
