# [TEST_24] Phase E (TradingView Operations): Active Symbol Auto-Detection

## 1. Metadata
- **Step ID:** `TEST_24`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open on `F40`.

## 3. Step-by-Step Instructions
1. Do NOT click inside the HIFY panel.
2. Use TradingView's native top-left symbol search button to manually search and load `NSE:RELIANCE`.
3. Once Reliance chart loads, look at the HIFY panel.
4. Check active stock highlight and Screener link ticker label.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - HIFY panel automatically detects Reliance.
  - `NSE:RELIANCE` receives the active highlight class (`active`).
  - Screener link updates to `(RELIANCE)`.
- **STOP/FAIL:**
  - Highlight remains stuck on previous stock.
  - Screener link label does not update.
- **What Must NOT Happen:**
  - No out-of-sync state between TradingView chart and HIFY panel.

## 5. Evidence to Capture
- `Active Symbol Highlighted: `
- `Screener Label Text: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

