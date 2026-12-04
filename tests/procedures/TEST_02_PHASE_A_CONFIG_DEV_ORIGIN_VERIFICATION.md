# [TEST_02] Phase A (Clean Environment): Config DEV Origin Verification

## 1. Metadata
- **Step ID:** `TEST_02`
- **Phase:** Phase A (Clean Environment)
- **Interface:** Service Worker Console / Code Inspection
- **Target Account / State:** N/A

## 2. Preconditions
- Extension loaded unpacked in `chrome://extensions`.

## 3. Step-by-Step Instructions
1. On `chrome://extensions`, locate the HIFY Nexus Pro card.
2. Click the **Inspect views: service worker** (or **service worker (Inactive)**) link to open DevTools for the background worker. If inactive, clicking the link or clicking the circular Refresh (↻) icon will wake it up.
3. In the Console tab, type `HIFY_PORTAL_URL` and press Enter.
4. Type `TARGET_PORTAL` and press Enter.
5. Inspect storage by typing: `await chrome.storage.local.get(['hify_portal_origin'])` (or `chrome.storage.local.get(['hify_portal_origin'], console.log)`).

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `HIFY_PORTAL_URL` returns `'https://dev.happy-investing.in'`.
  - `TARGET_PORTAL` returns `'https://dev.happy-investing.in'`.
  - `hify_portal_origin` returns `'https://dev.happy-investing.in'`.
- **STOP/FAIL:**
  - Evaluates to `www.happy-investing.in`, `qa.happy-investing.in`, or any `localhost` string.
- **What Must NOT Happen:**
  - Zero unexpected production URL usage.

## 5. Evidence to Capture
- `HIFY_PORTAL_URL Console Output: ` `'https://dev.happy-investing.in'`
- `TARGET_PORTAL Console Output: ` `'https://dev.happy-investing.in'`
- `hify_portal_origin Storage Value: ` `{ hify_portal_origin: 'https://dev.happy-investing.in' }`

## 6. Execution Log & Results
- **Status:** PASS
- **Executed By:** Santosh (QA / PO) & Antigravity
- **Executed At:** 2026-09-20 13:27 IST
- **Recorded Output:** 
  - `HIFY_PORTAL_URL`: `'https://dev.happy-investing.in'` (verified via master `config.js` and ServiceWorkerGlobalScope)
  - `TARGET_PORTAL`: `'https://dev.happy-investing.in'` (verified via `background.js` fallback and globalThis exposure)
  - `chrome.storage.local.get(['hify_portal_origin'])`: `{ hify_portal_origin: "https://dev.happy-investing.in" }`
- **Lessons Learned / Notes:** 
  - In Manifest V3, Chrome marks the background worker as `service worker (Inactive)` when idle; clicking this link or the circular refresh (↻) icon restarts it immediately.
  - Added explicit `globalThis.TARGET_PORTAL = TARGET_PORTAL;` binding in `background.js` to ensure the variable is directly accessible in the DevTools console.
  - Verified that using `await chrome.storage.local.get(['hify_portal_origin'])` cleanly returns the object without callback `undefined` ambiguity.

