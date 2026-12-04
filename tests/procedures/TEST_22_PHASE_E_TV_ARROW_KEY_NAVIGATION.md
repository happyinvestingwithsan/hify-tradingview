# [TEST_22] Phase E (TradingView Operations): Arrow Key Navigation (Stocks & Lists)

## 1. Metadata
- **Step ID:** `TEST_22`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open; focus inside panel.

## 3. Step-by-Step Instructions
1. Click on any stock item in the list to focus.
2. Press `Down Arrow` 3 times.
3. Verify active highlight moves down one by one, and chart switches with 60ms debounce.
4. Press `Up Arrow` 2 times.
5. Press `Right Arrow` on keyboard.
6. Verify active watchlist advances to next list (e.g. F40 ➔ E40).
7. Press `Left Arrow` to return to previous list.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Up/Down arrow keys move active selection and scroll view into target.
  - Right/Left arrow keys cycle watchlists seamlessly.
  - No stutter or lag during rapid arrow key taps.
- **STOP/FAIL:**
  - Arrow keys fail to navigate stocks.
  - Chart freezes under rapid arrow key presses.
- **What Must NOT Happen:**
  - No input stutter or lockup.

## 5. Evidence to Capture
- `Down Arrow Result: `
- `Right Arrow Result: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

