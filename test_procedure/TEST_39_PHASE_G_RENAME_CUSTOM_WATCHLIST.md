# [TEST_39] Phase G (Watchlists Regression): Rename Custom Watchlist

## 1. Metadata
- **Step ID:** `TEST_39`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open; select `S1`.

## 3. Step-by-Step Instructions
1. Click the pencil / edit icon next to watchlist dropdown.
2. Enter new name: `Blue Chips` and confirm.
3. Check dropdown and active watchlist label.
4. Refresh page (`F5`).

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Watchlist name updates to `Blue Chips` in dropdown.
  - Persists across page refresh.
  - Stocks inside list are preserved under the new name.
- **STOP/FAIL:**
  - Rename fails or reverts to `S1` on reload.
  - Stocks inside list are lost.
- **What Must NOT Happen:**
  - No data loss during rename.

## 5. Evidence to Capture
- `New Watchlist Name: `
- `Name after F5 reload: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

