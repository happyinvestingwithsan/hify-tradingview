# [TEST_35] Phase G (Watchlists Regression): Add Stock to Custom List & Cap Badge Render

## 1. Metadata
- **Step ID:** `TEST_35`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open; select custom list `S1`.

## 3. Step-by-Step Instructions
1. Type `NSE:ITC` into '+ Add Symbol' input.
2. Press Enter or click Add.
3. Observe `S1` stock list.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `NSE:ITC` is added immediately to `S1`.
  - Count badge on `S1` updates to 1.
  - Stock renders with correct market cap tag (e.g. `LARGE`).
  - Clicking `NSE:ITC` switches chart to ITC.
- **STOP/FAIL:**
  - Stock fails to add.
  - Cap tag is missing or incorrect.
  - Requires page refresh to see item.
- **What Must NOT Happen:**
  - No delay or missing cap metadata.

## 5. Evidence to Capture
- `Added Symbol: `
- `Cap Tag Rendered: `
- `List Count: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

