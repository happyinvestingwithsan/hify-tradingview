# [TEST_34] Phase G (Watchlists Regression): Default Custom Lists Initialization (S1, S2, S3, S4)

## 1. Metadata
- **Step ID:** `TEST_34`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Open TradingView chart with authorized session.

## 3. Step-by-Step Instructions
1. Open watchlist dropdown in HIFY panel.
2. Inspect custom lists section below the separator.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Custom lists `S1`, `S2`, `S3`, `S4` appear in dropdown.
  - Selecting `S1` shows an empty list with '+ Add Symbol' input.
  - Stored under key `hify_custom_watchlists_<uid>`.
- **STOP/FAIL:**
  - S1-S4 do not appear.
  - System fails to initialize default custom watchlists.
- **What Must NOT Happen:**
  - No error or empty dropdown.

## 5. Evidence to Capture
- `Custom Lists in Dropdown: `
- `Storage Key: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

