# [TEST_06] Phase B (Reviewer Baseline): Reviewer TradingView Watchlist Panel

## 1. Metadata
- **Step ID:** `TEST_06`
- **Phase:** Phase B (Reviewer Baseline)
- **Interface:** UI (tradingview.com/chart)
- **Target Account / State:** reviewer@happy-investing.in

## 2. Preconditions
- Reviewer logged in; TV chart page loaded.

## 3. Step-by-Step Instructions
1. Observe TradingView chart page.
2. Verify HIFY floating panel is injected on the right edge (or press `Alt + W`).
3. Verify panel title shows 'HIFY NEXUS PRO'.
4. Click watchlist dropdown. Verify `F40`, `E40`, `S200`, `OS200` are listed.
5. Select `F40`. Verify stock list renders (e.g. `NSE:BAJAJ-AUTO`, `NSE:MARUTI`).
6. Click `NSE:MARUTI`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - HIFY panel renders without any lock overlay.
  - Official watchlists populate with full stock lists.
  - Clicking `NSE:MARUTI` instantly switches the TradingView chart to Maruti.
- **STOP/FAIL:**
  - Lock overlay 'Nexus Pro Required' appears.
  - Stock list is blank or spinner hangs.
  - TradingView throws error on switch.
- **What Must NOT Happen:**
  - No overlay flash, no empty stock list.

## 5. Evidence to Capture
- `Panel Visible (Yes/No): `
- `Active Watchlist: `
- `Switched Symbol: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

