# [TEST_60] Phase L (Release Smoke): End-to-End Release Smoke Sequence

## 1. Metadata
- **Step ID:** `TEST_60`
- **Phase:** Phase L (Release Smoke)
- **Interface:** Full E2E Sequence across all domains
- **Target Account / State:** Reviewer ➔ Santech ➔ Sathyarmsh ➔ Reviewer

## 2. Preconditions
- Fresh browser session with v1.4.0 installed.

## 3. Step-by-Step Instructions
1. 1. Fresh browser: Login as `reviewer@happy-investing.in`.
2. 2. Verify TradingView loads watchlists, switches MARUTI.
3. 3. Verify Screener shows Action Toolbar and highlights.
4. 4. Logout of portal: Verify TV and Screener lock immediately.
5. 5. Login as `santech146@gmail.com`: Verify Trial Active behavior & custom list S1.
6. 6. Logout of portal.
7. 7. Login as `sathyarmsh.sr@gmail.com`: Verify Locked behavior & 0 stock leak.
8. 8. Switch tabs repeatedly: Verify 0 flickering.
9. 9. Logout of portal.
10. 10. Relogin as `reviewer@happy-investing.in`: Verify immediate return to Authorized state.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - All 10 steps execute with expected results.
  - Zero unhandled exceptions in browser DevTools console.
  - Zero requests to production domain (`www.happy-investing.in`).
  - Zero data loss of custom lists.
  - Double-lock security fully intact.
- **STOP/FAIL:**
  - Any step fails or produces unexpected behavior.
- **What Must NOT Happen:**
  - No release blockers encountered.

## 5. Evidence to Capture
- `Step 1-4 Result (Pass/Fail): `
- `Step 5-6 Result (Pass/Fail): `
- `Step 7-8 Result (Pass/Fail): `
- `Step 9-10 Result (Pass/Fail): `
- `Overall Release Smoke Status: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

