# [TEST_21] Phase E (TradingView Operations): Drawing, Indicator & Layout Preservation

## 1. Metadata
- **Step ID:** `TEST_21`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- TradingView open with HIFY panel.

## 3. Step-by-Step Instructions
1. Switch to `NSE:TCS` using HIFY panel.
2. Using TradingView's left toolbar, draw a **Trendline** and a **Horizontal Ray** on the TCS chart.
3. Add the **RSI** indicator to the chart.
4. In HIFY panel, click `NSE:INFY` to switch to Infosys.
5. Verify Infosys loads with RSI indicator present.
6. In HIFY panel, click back to `NSE:TCS`.
7. Inspect TCS chart.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - The Trendline and Horizontal Ray drawn on TCS are still present exactly as placed.
  - Indicators (RSI) are retained.
  - Chart layout, interval (e.g. Daily), and settings remain intact.
- **STOP/FAIL:**
  - Drawings are wiped or lost upon switching back.
  - Indicators disappear.
  - Chart layout resets to default.
- **What Must NOT Happen:**
  - Switching tickers via HIFY must never destroy user drawings or analysis.

## 5. Evidence to Capture
- `TCS Drawings Preserved (Yes/No): `
- `RSI Indicator Preserved (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

