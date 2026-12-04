# [TEST_44] Phase H (Symbol Canonicalization): Canonical Symbol: M&M

## 1. Metadata
- **Step ID:** `TEST_44`
- **Phase:** Phase H (Symbol Canonicalization)
- **Interface:** TradingView + Screener
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Authorized session.

## 3. Step-by-Step Instructions
1. In HIFY panel, switch to `E40` watchlist.
2. Click `NSE:M&M`.
3. Verify TradingView chart switches to Mahindra & Mahindra (`NSE:M_M`).
4. Click the Screener link `(M&M)` in the panel header.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView searches and displays `NSE:M_M`.
  - Screener link opens `https://www.screener.in/company/M&M/`.
  - Canonical representation in storage remains `NSE:M&M`.
- **STOP/FAIL:**
  - TradingView searches `NSE:M-M` or fails.
  - Screener opens 404 URL `company/M_M/`.
- **What Must NOT Happen:**
  - No underscore leakage to Screener URL.

## 5. Evidence to Capture
- `TV Searched Symbol: `
- `Screener Target URL: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

