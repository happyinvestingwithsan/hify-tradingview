# [TEST_20] Phase E (TradingView Operations): Instant Symbol Switch (Zero Reload & Zero Flicker)

## 1. Metadata
- **Step ID:** `TEST_20`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open on F40 watchlist; current symbol is `NSE:BAJAJ-AUTO`.

## 3. Step-by-Step Instructions
1. Click `NSE:MARUTI` in the HIFY stock list.
2. Observe screen during transition.
3. Confirm active highlight moves to Maruti immediately.
4. Confirm TradingView chart updates to Maruti candles/data.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Chart switches to Maruti.
  - Browser page does NOT reload (no spinner in browser tab).
  - TradingView search dialog is masked by `hify-switching` (no white flash).
  - Search dialog is completely closed after switch.
- **STOP/FAIL:**
  - Page reloads completely.
  - Search modal remains stuck open on screen.
  - Chart fails to switch symbol.
- **What Must NOT Happen:**
  - No full page reload, no modal hanging.

## 5. Evidence to Capture
- `Switched Symbol: `
- `Page Reloaded (Yes/No): `
- `Modal Closed (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

