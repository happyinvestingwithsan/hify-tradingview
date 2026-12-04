# [TEST_47] Phase H (Symbol Canonicalization): Canonical Symbol: BAJAJ-AUTO

## 1. Metadata
- **Step ID:** `TEST_47`
- **Phase:** Phase H (Symbol Canonicalization)
- **Interface:** TradingView + Screener
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Authorized session.

## 3. Step-by-Step Instructions
1. In `F40` watchlist, click `NSE:BAJAJ-AUTO`.
2. Observe TradingView chart and Screener link.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView chart switches to `NSE:BAJAJ_AUTO`.
  - Screener link opens `https://www.screener.in/company/BAJAJ-AUTO/`.
- **STOP/FAIL:**
  - Hyphen dropped or Screener opens `BAJAJ_AUTO` (404).
- **What Must NOT Happen:**
  - No hyphen-to-underscore bleeding on Screener.

## 5. Evidence to Capture
- `TV Symbol: `
- `Screener URL: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

