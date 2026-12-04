# HIFY Nexus Pro — TradingView Drawing Migration, DB Sync & UI Guide

> **Location:** `tools/tradingview/extension/` (`tv_main_bridge.js`, `content.js`, `background.js`)  
> **Local Database:** Browser IndexedDB `hify_drawings_db` (object store: `symbol_drawings`, key: `symbol`)  
> **Automated QA Suite:** `node tools/tradingview/tests/test_drawing_migration_pipeline.js`

---

## 1. How Each Sequence Works (End-to-End)

### Sequence A: Single Active Chart (`Save to DB`, `Clear Chart`, `Restore from DB`, `Clear DB`)
1. **Content Script (`content.js`)** posts a `window.postMessage` request to **MAIN-world Bridge (`tv_main_bridge.js`)**.
2. **Capture (`HIFY_TV_CAPTURE_DRAWINGS_REQ` → `captureActiveChartDrawings`)**:
   - Locates TradingView's `chartApi`, `chartWidget`, and `chartModel` (via `window.TradingViewApi`, `window.chartWidgetCollection`, or React Fiber fallback).
   - **Layer A:** Reads `chartModel.dataSources()` and `chartModel.panes()` → filters real `LineTool` drawings via `isRealLineToolSource()` → serializes `state()`, `points()`, and `properties()` into plain JSON.
   - **Layer B (Fallback):** If Layer A finds 0 drawings, reads `chartApi.getAllShapes()` + `chartApi.getShapeById(id)`.
3. **Save to IndexedDB (`saveSymbolDrawingsToDb`)**:
   - Normalizes the symbol key (`normalizeDrawingSymbolKey`) and writes `{ symbol, drawings, count, updatedAt }` to `hify_drawings_db`.
4. **Clear Chart (`HIFY_TV_CLEAR_DRAWINGS_REQ` → `clearActiveChartDrawings`)**:
   - Removes each drawing via `chartApi.removeEntity(id)` (with `undoModel.removeSource` / `chartModel.removeSource` / `chartApi.removeAllShapes()` fallbacks) while preserving `MainSeries` and `Studies`.
5. **Restore from DB (`HIFY_TV_RESTORE_DRAWINGS_REQ` → `restoreChartDrawings`)**:
   - Reads saved drawings for the active symbol from `hify_drawings_db`, maps `LineTool*` class names to TradingView shape names (`LINE_TOOL_TO_SHAPE_NAME`), and calls `chartApi.createMultipointShape()` or `chartApi.createShape()` inside an undo macro.

---

### Sequence B: Automatic Sync on Watchlist Symbol Switch
1. User clicks a stock in the HIFY Watchlist (`switchSymbolInstant`).
2. **Pre-Switch (`HIFY_TV_PRE_SWITCH_REQ`)**: Atomically captures Stock A's drawings (if > 0), saves them to `hify_drawings_db` in the background, and clears them from TradingView.
3. TradingView switches to Stock B.
4. **Fast Path**: If Stock B has no saved drawings in `savedDrawingsCache`, restore is skipped completely.
5. **Restore Path**: If Stock B has saved drawings in `hify_drawings_db`, polls until Stock B is active and calls `restoreDrawingsForSymbolIfSaved()`.

---

### Sequence C: Batch Migration via "Manage Layout Drawings" (3-Stage Pipeline)
1. **Stage 1 — Scan (`refreshLayoutMigrationAudit`)**:
   - Reads visible + scrolled rows from TradingView's **Manage layout drawings** popup (`extractTickersFromManageDrawingsDialog`).
   - Reads current counts from IndexedDB (`readDirectSymbolCountsFromIndexedDb`).
   - Displays the 3-Stage Audit summary (`Stage 1 • TV`, `Stage 2 • HIFY DB`, `Stage 3 • Cleared`) and per-ticker table (`TV | DB | Clr | Status`).
2. **Stage 2 — Save to HIFY DB (`runBatchImportFromManageDrawings`)**:
   - Takes the selected limit (`1`, `2`, `3`, or `All` tickers), prioritizing **unmatched/pending** tickers first when a limit > 0 is chosen.
   - For each ticker:
     1. Calls `switchChartSymbolForImport(symbol, dialogEl)` (`setSymbol` bridge → row click inside Manage Layout Drawings → symbol search fallback).
     2. Polls `waitForChartDrawingsToLoad(symbol, expectedCount)` up to 5 seconds.
     3. Saves captured drawings to `hify_drawings_db`.
     4. If **Clear TV** checkbox is checked, clears that ticker's drawings from TradingView.
     5. Updates that row live in the audit table (`updateLayoutAuditRowLive`).
3. **Stage 3 — Clear All TV (`runBatchClearAllTvDrawings`)**:
   - Verifies **every** scanned ticker in Stage 1 matches Stage 2 in `hify_drawings_db` (`audit.allMatched === true`). Blocks if any ticker is missing or partial.
   - Prompts for confirmation (`window.confirm`).
   - Switches to each ticker, verifies drawings loaded (`count > 0`), and clears them from TradingView.

---

## 2. Why `1 ticker` / `3 tickers` Batch Testing & Restore Are Currently Failing

Before migrating 1,000+ drawings, incremental testing (`1 ticker`, `2 tickers`, `3 tickers`) must work reliably. Current blockers observed in live TradingView testing:

1. **Batch Capture Returning `0` (`empty: 1` despite `switchFail: 0`)**:
   - `switchChartSymbolForImport` reports `switchFail: 0` (the chart symbol changed), yet `captureActiveChartDrawings()` returns `count: 0` for `NASDAQ:BKNG` (which has 2 drawings in Manage Layout Drawings).
   - **Why this must be diagnosed in live DevTools:** We added `[M:<0|1> A:<0|1> ds:<count> sh:<count>]` to the error status so you can immediately see whether:
     - `M:0` (`chartModel` not found on `tradingview.com/chart/`),
     - `ds:0` (`chartModel.dataSources()` empty or not hydrated yet after symbol switch), or
     - `isRealLineToolSource()` is rejecting TradingView's production minified `LineTool` objects.
2. **Restore Failing (`Restore from DB`)**:
   - On live `tradingview.com/chart/`, `restoreChartDrawings()` depends on `chartApi.createMultipointShape` / `chartApi.createShape` and `LINE_TOOL_TO_SHAPE_NAME` shape names. If `chartApi` is null or TradingView's internal wrapper rejects `overrides` / `points` format (`time_t` vs `time`, bar `index`, or missing `chartApi`), restore fails or creates 0 shapes.
3. **Why `1 ticker` / `3 tickers` Testing Matters**:
   - Selecting `1 ticker` or `3 tickers` is the safety gate to verify **Scan → Save to HIFY DB → Restore from DB → Clear TV** on a few symbols before running `All tickers` on a large layout.
   - Note: If `Clear TV` is checked during a `1 ticker` test, TradingView may remove that cleared ticker row from the Manage Layout Drawings popup immediately, changing the Stage 1 list count on the next scan. **Test with `Clear TV` unchecked first** until `Save` and `Restore` are 100% verified.

---

## 3. User Guide: How to Use Both UIs

### A. TradingView "Manage Layout Drawings" Importer Bar (For Batch Migration)
1. Open TradingView's **Manage layout drawings** popup (from the left drawing toolbar / Object Tree menu).
2. The **HIFY DB Importer** bar appears automatically at the top of the popup:
   - **Dropdown (`1 ticker` / `2 tickers` / `3 tickers` / `All tickers`)**: Controls how many pending tickers **Save to HIFY DB** will process. Start with **`1 ticker`** for safe testing.
   - **`Clear TV` checkbox**: Leave **unchecked** while testing. When checked, clears each ticker from TradingView immediately after saving to DB.
   - **Scan**: Reads all tickers + drawing counts from the TradingView popup and compares them against HIFY's local IndexedDB.
   - **Save to HIFY DB**: Switches through the selected number of pending tickers, captures their drawings, and saves them to IndexedDB.
   - **Copy Excel**: Copies the audit table (`Ticker | TV_Drawings | HIFY_DB_Drawings | Cleared_Drawings | Status`) as tab-separated values for Excel/Sheets.
   - **Clear All TV** *(Red button)*: Only works when Stage 1 (TV) and Stage 2 (HIFY DB) are 100% matched. Asks confirmation, then clears all drawings from TradingView memory.

### B. HIFY Drawer → `⚙️ Filters` Tab DB UI (For Single Active Chart)
1. Open the HIFY Watchlist **Drawer** (`⚙️ Filters` tab). At the top (below the version card) is the **Chart Drawings** card:
   - **Save to DB**: Captures drawings currently visible on the active chart into IndexedDB.
   - **Clear Chart**: Removes all drawings from the active chart (leaves indicators/candles untouched).
   - **Restore from DB**: Restores saved drawings for the active ticker from IndexedDB onto the chart.
   - **Clear DB**: Deletes saved drawings for the active ticker from IndexedDB.
2. Below those 4 buttons is a compact mirror of the **Manage Layout Drawings** controls (`1/2/3/All tickers`, `Scan`, `Import Layout`, `Copy Excel`, `Clear All TV`, `Clear TV` checkbox) — both UIs stay synced.

---

## 4. Copy-Paste Prompt for a Fresh Chat

Use the prompt below in a **new chat** to debug and certify the live capture, `1/3/All` batch save, restore, and clear flows cleanly without context bloat:

```text
Read D:\AI Projects\hify-nexus\dev1\tools\tradingview\kt\DRAWING_MIGRATION_AND_UI_GUIDE.md first.

We need to fix and certify the TradingView drawing migration pipeline in:
- tools/tradingview/extension/tv_main_bridge.js
- tools/tradingview/extension/content.js

Current live symptoms on tradingview.com/chart/:
1. Batch "Save to HIFY DB" (even with "1 ticker" selected) shows `switchFail:0, empty:1` on tickers like NASDAQ:BKNG (which has 2 drawings in Manage layout drawings).
2. "Restore from DB" is failing on the active chart.
3. We need "1 ticker" and "3 tickers" batch test modes, "All tickers", "Restore from DB", and "Clear TV / Clear All TV" to all work reliably before migrating 1000s of drawings.

Here is the diagnostic tag / console error I see when clicking "Save to HIFY DB" and "Restore from DB":
[PASTE THE STATUS LINE e.g. [M:.. A:.. ds:.. sh:..] AND ANY F12 CONSOLE ERRORS HERE]

Tasks:
1. Diagnose why captureActiveChartDrawings returns 0 during batch import and why restoreChartDrawings fails on live tradingview.com/chart/.
2. Fix both in tv_main_bridge.js and content.js, keeping 1/2/3/All ticker incremental testing safe and working.
3. Update and run `node tools/tradingview/tests/run_all_qa_tests.js` and `node --check` on all edited files.
```
