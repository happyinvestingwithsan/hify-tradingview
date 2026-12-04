---
name: watchlist-data-pipeline
description: Manages data/ and scripts/organize_us_stocks.py, syncing US_STOCKS_MAP, MASTER_WATCHLISTS, and STOCK_CAPS in extension/config.js and content.js, validated by tests/test_financial_filters_unit.js.
---

# Watchlist Data Pipeline Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Maintain India/US stock universes, market-cap mappings, and fundamental presets between `data/`, `scripts/`, and `extension/`.

## Key Files
- **Data Inputs:** `data/master_watchlists_v1.3.json`, `data/US_Master_Stock_Universe.xlsx`, `data/us_stock_details_cache.json`, `data/watchlists/us_watchlists_presets.json`
- **Scripts:** `scripts/organize_us_stocks.py`, `scripts/update_us_drawdowns.py`, `scripts/generate_strategy_excel.py`
- **Extension Targets:** `US_STOCKS_MAP`, `MASTER_WATCHLISTS`, and `STOCK_CAPS` in `extension/config.js` / `extension/content.js`

## Non-Negotiable Rules
1. **Canonical Symbols:** Preserve canonical symbol handling (e.g., `M&M`, `M&MFIN`, `J&KBANK`, `BAJAJ-AUTO`, `NAM-INDIA`) and region isolation (`India` vs `US`).
2. **Read-Only Official Lists:** Official universes remain immutable to end-user watchlist edits.
3. **Validation Gate:** Run `node tests/test_financial_filters_unit.js` and `node -c` on modified `extension/*.js` after every universe sync.
