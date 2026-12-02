# [TEST_07] Phase B (Reviewer Baseline): Reviewer Screener Pro Toolbar & Highlights

## 1. Metadata
- **Step ID:** `TEST_07`
- **Phase:** Phase B (Reviewer Baseline)
- **Interface:** UI (screener.in/company/TCS/)
- **Target Account / State:** reviewer@happy-investing.in

## 2. Preconditions
- Reviewer logged in.

## 3. Step-by-Step Instructions
1. Navigate to `https://www.screener.in/company/TCS/`.
2. Locate the area next to the 'Export to Excel' button.
3. Verify HIFY Action Toolbar is present with: TradingView button, HIFY Pro ON/OFF toggle, and Consolidated/Standalone switch.
4. Scroll down to Key Ratios and Balance Sheet.
5. Inspect cells for P/E, ROCE, Debt to Equity.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Toolbar is present and aligned cleanly.
  - Ratio cells are color-highlighted according to thresholds (e.g. green ROCE).
  - No dark 'Activate Pass' lock banner is shown.
- **STOP/FAIL:**
  - Toolbar missing or dark lock banner displayed.
  - No financial color highlighting applied.
- **What Must NOT Happen:**
  - Lock banner must not appear for reviewer account.

## 5. Evidence to Capture
- `Toolbar Injected (Yes/No): `
- `P/E Highlight Color: `
- `ROCE Highlight Color: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

