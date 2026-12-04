# [TEST_05] Phase B (Reviewer Baseline): Reviewer Server Hydration (HTTP 200 Fixture)

## 1. Metadata
- **Step ID:** `TEST_05`
- **Phase:** Phase B (Reviewer Baseline)
- **Interface:** Network Tab / API
- **Target Account / State:** reviewer@happy-investing.in

## 2. Preconditions
- Reviewer logged in.

## 3. Step-by-Step Instructions
1. Open a new tab and go to `https://dev.happy-investing.in/nexus`.
2. Open DevTools Network tab and filter for `hydrate`.
3. Open TradingView `https://in.tradingview.com/chart/` in an adjacent tab.
4. Inspect the `POST /api/extension/hydrate` request initiated by the extension.
5. Check Response JSON.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - HTTP response status is 200 OK.
  - `success: true`, `status: 'active'`, `expires_at: '2030-12-31T23:59:59.000Z'`.
  - `watchlists` contains valid `F40`, `E40`, and `S200` symbol arrays.
- **STOP/FAIL:**
  - HTTP 401, 403, or 500 returned for reviewer account.
  - Watchlists missing or empty.
- **What Must NOT Happen:**
  - Reviewer account must NEVER receive 403 NEXUS_ACCESS_REQUIRED.

## 5. Evidence to Capture
- `Hydrate HTTP Status: `
- `Response status field: `
- `S200 array length: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

