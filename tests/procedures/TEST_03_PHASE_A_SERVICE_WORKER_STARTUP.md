# [TEST_03] Phase A (Clean Environment): Service Worker Clean Startup & Localhost Purge

## 1. Metadata
- **Step ID:** `TEST_03`
- **Phase:** Phase A (Clean Environment)
- **Interface:** Service Worker Console
- **Target Account / State:** N/A

## 2. Preconditions
- Extension service worker DevTools open.

## 3. Step-by-Step Instructions
1. Simulate stale storage by running in console: `chrome.storage.local.set({ hify_portal_origin: 'http://localhost:3000' })`.
2. Click the **Refresh (↻)** button on the extension card in `chrome://extensions`.
3. Re-open **Inspect views: service worker** console.
4. Verify console messages on startup/installed.
5. Check origin via: `chrome.storage.local.get(['hify_portal_origin'], console.log)`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Service worker registers cleanly with zero unhandled exceptions.
  - Stale `localhost` origin is automatically detected and overwritten with `'https://dev.happy-investing.in'`.
- **STOP/FAIL:**
  - Service worker crashes or logs uncaught promise rejection.
  - `localhost:3000` remains in storage.
- **What Must NOT Happen:**
  - Service worker must not throw on installation or script injection.

## 5. Evidence to Capture
- `Post-reload hify_portal_origin: ` `'https://dev.happy-investing.in'`
- `Service worker console error count: ` `0`

## 6. Execution Log & Results
- **Status:** PASS
- **Executed By:** Santosh (QA / PO) & Antigravity
- **Executed At:** 2026-09-20 13:29 IST
- **Recorded Output:** 
  - `Post-reload hify_portal_origin`: `'https://dev.happy-investing.in'` (verified stale `http://localhost:3000` was cleanly detected and overwritten)
  - `Service worker console error count`: `0` unhandled exceptions / 0 promise rejections
  - `Legacy watchlist purge`: Legacy watchlists (`Flagship 50`) automatically removed from storage
  - `Automated Invariant Suite`: 6/6 test cases passed via `test_phase_a_service_worker_startup.js`
- **Lessons Learned / Notes:** 
  - Clicking **Refresh (↻)** on `chrome://extensions` triggers `chrome.runtime.onInstalled` (`reason: 'update'`), running the storage purge and origin correction routine synchronously before tabs can interact with stale endpoints.

