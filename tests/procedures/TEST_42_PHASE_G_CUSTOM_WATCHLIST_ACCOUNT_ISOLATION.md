# [TEST_42] Phase G (Watchlists Regression): Custom Watchlist Account Isolation

## 1. Metadata
- **Step ID:** `TEST_42`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** TradingView + Multiple Accounts
- **Target Account / State:** Account A ➔ Account B ➔ Account A

## 2. Preconditions
- Account A (`santech146`) has custom list with `NSE:ZOMATO`.

## 3. Step-by-Step Instructions
1. Log out of Account A.
2. Log into Account B (`reviewer@happy-investing.in`).
3. Open TradingView with Account B.
4. Check custom lists. Verify `NSE:ZOMATO` is NOT visible.
5. Log out of Account B and log back into Account A.
6. Open TradingView with Account A.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Account B cannot see Account A's custom lists or bookmarks.
  - Account A's lists return completely intact when logging back into Account A.
- **STOP/FAIL:**
  - Account B sees Account A's stocks (cross-tenant leak).
  - Account A's lists were deleted during account switch.
- **What Must NOT Happen:**
  - Strict UID storage segregation (`hify_custom_watchlists_<uid>`).

## 5. Evidence to Capture
- `Account B Saw Stock (Yes/No): `
- `Account A Stock Restored (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

