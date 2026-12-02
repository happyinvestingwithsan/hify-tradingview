# [TEST_36] Phase G (Watchlists Regression): Idempotent Duplicate Bookmark Guard

## 1. Metadata
- **Step ID:** `TEST_36`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- `S1` already contains `NSE:ITC`.

## 3. Step-by-Step Instructions
1. In `S1`, type `NSE:ITC` into '+ Add Symbol' input again.
2. Press Enter.
3. Inspect stock list in `S1`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `S1` still contains exactly one instance of `NSE:ITC`.
  - Count badge remains 1.
  - No duplicate item is rendered in DOM or saved to storage.
- **STOP/FAIL:**
  - Duplicate `NSE:ITC` entry appears in list.
- **What Must NOT Happen:**
  - Never allow duplicate tickers in the same watchlist.

## 5. Evidence to Capture
- `Total items in S1: `
- `Duplicate prevented (Pass/Fail): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

