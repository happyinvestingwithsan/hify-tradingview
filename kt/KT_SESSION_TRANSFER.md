# Knowledge Transfer (KT): TradingView Extension & US Fundamentals Engine

> **File Location:** `tools/tradingview/kt/KT_SESSION_TRANSFER.md`  
> **Worktree:** `D:\AI Projects\hify-nexus\dev1`  
> **Git Branch:** `dev1`  
> **Created:** 2026-10-30  
> **Purpose:** Seamless knowledge transfer between AI pair programming sessions to implement the TradingView Financials Fundamental Filter in the HIFY extension without re-explaining context.

---

## 1. Workspace Rules & Environment Scope

1. **Worktree Directory:** Work **exclusively** inside:  
   📂 `D:\AI Projects\hify-nexus\dev1`
2. **Strict Production Isolation:**  
   ⛔ **NEVER touch or modify** `D:\AI Projects\hify-tracker` (which is production `main` for hotfixes).
3. **Active Branch:** `dev1`.
4. **Extension Directory (Manifest V3):**  
   📂 `D:\AI Projects\hify-nexus\dev1\tools\tradingview\extension\`
5. **Pre-Flight Verification Script:**  
   `cmd.exe /c "D:\AI Projects\hify-nexus\dev1\tools\tradingview\verify_dev1_setup.bat"`

---

## 2. Recent Work Completed & Verified (v1.4.1)

### 2.1 US Equities Support in Watchlist (`ACN` Fix)
* **Problem Fixed:** Previously, typing any ticker without an exchange prefix defaulted unconditionally to `NSE:` (e.g., `ACN` became `NSE:ACN`), throwing an "Invalid symbol" error on TradingView because Accenture is on NYSE (`NYSE:ACN`).
* **Implementation:**
  1. [`config.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/config.js): Added `US_STOCKS_MAP` with 257+ top US equities & ETFs mapped to their primary exchanges (`ACN` ➔ `NYSE`, `AAPL` ➔ `NASDAQ`, `SPY` ➔ `AMEX`).
  2. [`content.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/content.js):
     - `toCanonicalSymbol()` & `toTradingViewSymbol()`: Checks `US_STOCKS_MAP` first; auto-heals any legacy `NSE:ACN` in storage to `NYSE:ACN`.
     - `resolveCanonicalSymbol()`: Dynamic fallback that queries TradingView's native symbol search API (`symbol-search.tradingview.com/symbol_search/v3/`) in real-time for any obscure or newly listed ticker.
     - `getTradingViewActiveSymbol()`: Prioritizes URL query parameters and active watchlist matching so `NYSE:ACN` stays highlighted when active.
     - `openScreenerForTicker()`: For US stocks, displays a toast and opens TradingView Financials Overview (`https://www.tradingview.com/symbols/NYSE-ACN/financials-overview/`), avoiding 404 errors on Screener.in.
     - `getStockCap()`: Maps US leaders to `Large` cap so the Large Cap slicer keeps them visible.
  3. [`background.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/background.js): Added exchange auto-healing to background storage migration.
  4. [`manifest.json`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/manifest.json): Bumped to `v1.4.1`.
* **Testing:** 16/16 unit test assertions passed. All JS files verified with 0 syntax errors (`node -c`).

---

## 3. The 579 US Stock Universe & Presets

* **Sources Analyzed & Merged:**
  1. `d:\AI Projects\priorities-of-my-life-mytrades\US Stocks_Vijaya.xlsx` (268 unique tickers across sectors)
  2. `d:\AI Projects\priorities-of-my-life-mytrades\US_200_Stock_Watchlist_3.xlsx` (506 curated stocks with Market Cap, Cap Tiers, and full Rationale)
* **Consolidated Master Universe:**
  - **Total Tickers:** **579 Stocks** ($66.90 Trillion Total Market Cap).
  - **High Conviction Core:** **195 Stocks** present in **both** files (e.g. `NVDA`, `AAPL`, `MSFT`, `GOOGL`, `AMZN`, `META`, `TSLA`, `LLY`, `JPM`, `V`, `MA`, `ACN`, `COST`, `UNH`, `CAT`).
  - **Mega Caps ($200B+):** **57 Stocks** ($46.3 Trillion).
* **Generated Deliverables:**
  - **Master Excel File:** [`d:\AI Projects\priorities-of-my-life-mytrades\US_Master_Stock_Universe.xlsx`](file:///d:/AI%20Projects/priorities-of-my-life-mytrades/US_Master_Stock_Universe.xlsx) *(copy also at [`tools/tradingview/US_Master_Stock_Universe.xlsx`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/US_Master_Stock_Universe.xlsx))*. Contains 15 sheets: `All 579 US Stocks`, `High Conviction Core (194)`, `Mega Caps ($200B+)`, `Sector Dashboard`, and 11 individual GICS sector sheets with TradingView and Finviz links.
  - **Watchlist JSON Presets:** [`tools/tradingview/watchlists/us_watchlists_presets.json`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/watchlists/us_watchlists_presets.json) with 9 categorized watchlists ready for injection.

---

## 4. Completed Mission (v1.5.0): TradingView Financials Fundamental Scanner & Multi-Condition Filter

### 4.1 Architecture & Implementation Summary
1. **TradingView Scanner Batch Engine & Anti-Flicker Fixes:**
   - In [`content.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/content.js) and [`background.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/background.js), implemented `executeScannerQuery(region, tickers, columns)` routed via the background service worker with `text/plain` direct fallback (bypassing browser CORS preflight restrictions and page CSP completely).
   - Fetches 20 financial & technical columns (`close`, `SMA200`, `price_52_week_high`, `price_earnings_ttm`, `price_earnings_growth_ttm`, `return_on_invested_capital_fq`, `return_on_equity_fq`, `operating_margin_ttm`, `net_margin_ttm`, `debt_to_equity_fq`, `free_cash_flow_ttm`, `net_income_ttm`, etc.).
   - In-memory cache `watchlistFinancialsCache` with 15-minute stale window.
   - **Anti-Flicker & Cache Integrity:** Symbols are stamped with `updatedAt = Date.now()`. Re-scan queries only symbols whose cache is older than 15 minutes (`now - cached.updatedAt > 15 * 60 * 1000`), permanently eliminating infinite re-scan loops and UI flickering.
   - **Placeholder Safety Gate:** `passesFundamentalFilters(sym)` keeps stocks visible if scan results are still in-flight (`!fin || fin.close === undefined || fin.close === null`), preventing watchlists from dropping to 0 stocks during scan.
2. **HIFY Golden Theme on Light Canvas (`#FAFAF8`):**
   - **Canvas Background:** Clean warm porcelain canvas `#FAFAF8` replacing old dark theme.
   - **Cards & Surfaces:** `#FFFFFF` cards with `#E4E4E7` borders and `#18181B` deep charcoal high-legibility text.
   - **Brand Gold Identity (`#C8A951`):** Floating trigger button, active slicer caps, active filter chips (`#FDF9EE` with `#C8A951` border and `#8E6C20` text), ⭐ All-Star master button (`#C8A951`), and primary CTAs.
   - **High-Contrast Semantic Financial Pills:** Green Quality/Value (`#047857` on emerald tint), Blue 200 DMA (`#1D4ED8` on blue tint), Amber Drawdown (`#B45309` on amber tint), Red Warning (`#DC2626` on red tint).
3. **Dynamic Watchlist Shrinking:**
   - Whenever any filter chip is toggled, `renderStockList()` re-filters the active universe and shrinks the displayed list instantly!
   - Surviving stock counter: `Showing X / Y stocks (Z filtered out)`.
   - Keyboard arrows (`ArrowDown`, `ArrowUp`, `Space`) traverse ONLY the surviving stocks!
   - Beautiful empty state when 0 stocks match: `"No stocks match active filters [Reset Filters]"`.
4. **Multi-Condition Filter Chips:**
   - **`< 200 DMA`**: `Close <= 200 DMA` (avoids buying extended tops).
   - **`Deep Dip`**: Drawdown from 52-week High (Mega: >= 15%, Large: >= 20%, Mid: >= 30%, Small: >= 40%).
   - **`Value P/E`**: US: `PE <= 35` or `PEG <= 1.5`; India: `PE <= 50`.
   - **`ROIC > 15%`**: `ROIC >= 15%` (or `ROE >= 15%` for banks).
   - **`Low Debt`**: Buyback-safe solvency logic (US: `D/E <= 1.0` OR `FCF > 0` OR `Net Income > 0`; India: `D/E <= 0.25`).
   - **`Strong PAT`**: Cap-wise Profit (US: Mega > $1B, Large > $500M, Mid > $100M; India: Large > ₹500Cr, Mid > ₹250Cr).
   - **`Margin > 15%`**: `OPM >= 15%` or `Net Margin >= 15%`.
   - **`⭐ All-Star`**: Master composite button turning on all core Must-Haves simultaneously.
5. **Sorting Controls:**
   - `Default Order`
   - `Lowest P/E (Value)`
   - `Highest ROIC (Quality)`
   - `Biggest Dip from High`
   - `Lowest vs 200 DMA`
   - `Market Cap (Highest)`
5. **Inline Metric Badges & Tooltips:**
   - Line 1: Stock symbol, Cap tag (`L`, `M`, `S`), and Actions (`🗑️`, `🔖`).
   - Line 2: Compact pills (`PE 20.9`, `ROIC 16.8%`, `Dip -24%`, `200D -9%`).
   - Rich hover tooltip with comprehensive fundamental breakdown.
6. **Pre-Loaded US Master Universes:**
   - Added `"US - Mega Caps (57)"` and `"US - High Conviction Core (195)"` directly into `MASTER_WATCHLISTS` and `SYSTEM_KEYS`.
   - Grouped into `── US Equities Universes ──` in the watchlist selector dropdown.

---

## 5. Verification & Testing Gate
* **Manifest Version:** Bumped to `v1.5.0` in [`manifest.json`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/extension/manifest.json).
* **Automated Unit Tests:** [`tools/tradingview/test_financial_filters_unit.js`](file:///D:/AI%20Projects/hify-nexus/dev1/tools/tradingview/test_financial_filters_unit.js) — **11/11 assertions passed (100%)**:
  - Live America & India scanner payload & response parsing.
  - McDonald's buyback solvency verification (negative equity + positive FCF passes low debt).
  - Colgate India (COLPAL) all 7 fundamental filters verification.
  - Distressed stock rejection.
  - All-Star master toggle.
  - Multi-attribute sorting accuracy.
* **Syntax Integrity:** All 6 JavaScript files verified with `node -c` (0 syntax errors).

---

## 6. HIFY Golden Theme on Light Canvas (UI System Standards)
* **Design System Reference:** Follows `docs/UI/HIFY_BRAND_BOOK_AGY_V1.md`, `docs/UI/HIFY_UI_MASTER_PORTABLE_V1.md`, and the `hify-ui` skill.
* **Palette Tokens:**
  - Canvas / Background: `#FAFAF8`
  - Cards / Surface: `#FFFFFF`
  - Subtle / Inputs: `#F4F4F6`
  - Primary Text: `#18181B` (Charcoal)
  - Secondary Text: `#71717A`
  - Hairline Border: `#E4E4E7`
  - Brand Gold: `#C8A951`
  - Gold Hover: `#B6933A`
  - Deep Gold: `#8E6C20`
  - Gold Accent Tint: `#FDF9EE`
* **Anti-Bleed Specificity:** All CSS rules scoped strictly under `#hify-tv-panel` and `#hify-tv-toggle-btn` with `!important` to completely prevent TradingView's native dark mode (`body.theme-dark button`, `body.theme-dark input`) from overriding light backgrounds.
* **Complete Blue / Black Elimination:**
  - `200 DMA` pill changed from electric blue (`#1D4ED8`) to Brand Gold tint `rgba(200, 169, 81, 0.15)` with `#8E6C20` text.
  - Screener.in TradingView launch button changed from `#2962ff` to `#C8A951` / `#8E6C20`.
  - Screener.in entitlement banner converted from pitch black `#09090b` to `#FFFFFF` light card with `#C8A951` CTA.
  - Extension `popup.html` & `popup.js` converted from black `#09090b` SSO button to `#C8A951` Brand Gold with `#18181B` text.

---

## 7. Cap Slicer & Regional Partitioning Resolution (v1.5.1)
* **Curated `STOCK_CAPS` As Primary Single Source of Truth:**
  - `getStockCap(sym)` now strictly prioritizes curated `STOCK_CAPS` for Indian stocks, preventing background dynamic scanning from misclassifying 39/40 F40 stocks as Large.
  - Accurately classifies:
    - **F40:** 22 Large, 14 Mid, 4 Small (Total 40)
    - **E40:** 12 Large, 14 Mid, 14 Small (Total 40)
    - **S200:** 57 Large, 88 Mid, 290 Small (Total 435)
  - Dynamic scanner fallback uses realistic SEBI thresholds for unmapped Indian stocks (Large >= ₹50,000 Cr, Mid >= ₹15,000 Cr, Small < ₹15,000 Cr).
* **Regional Toggle Control (`🇮🇳 India` vs `🇺🇸 US Equities`):**
  - Added top-level segmented toggle `#hify-region-toggle-row` directly below the panel header.
  - In `India` mode: displays Indian universes (`F40`, `E40`, `S200`, `OS200`, and Indian custom watchlists).
  - In `US Equities` mode: displays US universes (`US - Mega Caps (57)`, `US - High Conviction Core (195)`, and US custom watchlists).
  - Toggling regions auto-switches active universe and resets the cap slicer to `All`.
* **Dynamic Slicer Badges Counting:**
  - `updateSlicerBadges(filterQuery)` now dynamically computes surviving stock counts matching active fundamental filters (`passesFundamentalFilters`).
  - Selecting `< 200 DMA` on S200 immediately updates badges to: `All (291)`, `Large (39)`, `Mid (58)`, `Small (194)`.
* **Automated Unit Tests:** `node tools/tradingview/test_financial_filters_unit.js` — **14/14 assertions passed (100%)**.
* **Syntax Validation:** All 6 extension JS files pass `node -c` with 0 errors.
