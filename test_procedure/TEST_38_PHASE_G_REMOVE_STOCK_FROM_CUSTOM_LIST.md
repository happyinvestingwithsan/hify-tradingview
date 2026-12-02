# [TEST_38] Phase G (Watchlists Regression): Remove Stock from Custom List

## 1. Metadata
- **Step ID:** `TEST_38`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- `S1` and `S2` both contain `NSE:ITC`.

## 3. Step-by-Step Instructions
1. In `S1`, click the remove (`×`) icon on `NSE:ITC`.
2. Verify `NSE:ITC` disappears from `S1` and count updates to 0.
3. Switch to `S2`.
4. Inspect `S2`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `NSE:ITC` is removed from `S1`.
  - `NSE:ITC` remains intact in `S2`.
- **STOP/FAIL:**
  - Stock not removed or removed from both lists.
- **What Must NOT Happen:**
  - Deletion must be strictly scoped to current list.

## 5. Evidence to Capture
- `S1 Count after removal: `
- `S2 Still Contains ITC (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

