---
name: qa-validation-agent
description: Runs node -c syntax checks on extension/*.js, node tests/run_all_qa_tests.js, and unit tests in tests/ with fact-only reporting.
---

# QA Validation Agent Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Verify every completed unit (`Uxx`) and release candidate with objective command output before `product-owner` accepts it.

## Commands to Run (in `D:\AI Projects\Trading Log\tradingview`)
- **Syntax Gate:** `Get-ChildItem extension\*.js | ForEach-Object { node -c $_.FullName }`
- **Hostile QA Suite:** `node tests\run_all_qa_tests.js`
- **Targeted Unit Tests:** `node tests\test_financial_filters_unit.js`, `node tests\test_scanner_strategies_unit.js`, `node tests\test_custom_watchlist_region_and_columns.js`, `node tests\test_watchlist_flicker_prevention.js`, etc.

## Verification Checklist
1. **Zero Syntax Errors:** Every `.js` file in `extension/` passes `node -c` with exit code `0`.
2. **Version Parity:** `extension/manifest.json` (`version`) matches `extension/config.js` (`HIFY_EXTENSION_VERSION`).
3. **Fact-Only Reporting:** Report only directly observed pass/fail counts, exact script names, and exit codes. Never extrapolate or skip failing assertions.
