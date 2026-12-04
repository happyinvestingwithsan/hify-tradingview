# [TEST_41] Phase G (Watchlists Regression): Delete Custom Watchlist & Fallback

## 1. Metadata
- **Step ID:** `TEST_41`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- `Swing Targets` is active.

## 3. Step-by-Step Instructions
1. Click the delete (trash) icon next to `Swing Targets`.
2. Confirm deletion prompt.
3. Observe which watchlist becomes active.
4. Refresh page (`F5`).

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `Swing Targets` is removed from dropdown.
  - Active watchlist safely falls back to `F40`.
  - Deleted list does NOT resurrect on page reload.
- **STOP/FAIL:**
  - List remains or resurrects on refresh.
  - Active watchlist falls into undefined/broken state.
- **What Must NOT Happen:**
  - Never leave active watchlist undefined.

## 5. Evidence to Capture
- `Fallback Active Watchlist: `
- `Resurrected after F5 (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

