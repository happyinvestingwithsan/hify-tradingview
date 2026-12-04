# [TEST_37] Phase G (Watchlists Regression): Same Stock Multi-List Coexistence

## 1. Metadata
- **Step ID:** `TEST_37`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- `S1` contains `NSE:ITC`.

## 3. Step-by-Step Instructions
1. Switch to custom list `S2` via dropdown.
2. Add `NSE:ITC` to `S2`.
3. Switch back to `S1`. Verify `NSE:ITC` is present.
4. Switch back to `S2`. Verify `NSE:ITC` is present.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `NSE:ITC` exists in both `S1` and `S2` without interference.
- **STOP/FAIL:**
  - Adding to `S2` removes it from `S1` or throws error.
- **What Must NOT Happen:**
  - No cross-list mutation collisions.

## 5. Evidence to Capture
- `Present in S1 (Yes/No): `
- `Present in S2 (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

