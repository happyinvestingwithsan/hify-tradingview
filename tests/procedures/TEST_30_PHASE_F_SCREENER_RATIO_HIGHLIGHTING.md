# [TEST_30] Phase F (Screener Visualizer): Financial Ratio & YoY Growth Highlighting

## 1. Metadata
- **Step ID:** `TEST_30`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/TCS/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Authorized session active.

## 3. Step-by-Step Instructions
1. Open `https://www.screener.in/company/TCS/`.
2. Inspect top ratios table: Stock P/E, ROCE, Debt to equity, Pledged percentage.
3. Scroll to Profit & Loss table and Quarter results.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Stock P/E cell has color shading according to threshold (<= 70).
  - ROCE cell is highlighted green (>= 12%).
  - Debt to equity is highlighted green (<= 0.25).
  - YoY growth columns highlight positive green and negative red.
- **STOP/FAIL:**
  - No color highlights applied.
  - Numbers are obscured or layout broken.
- **What Must NOT Happen:**
  - Highlights must not obscure underlying financial text.

## 5. Evidence to Capture
- `ROCE Cell Background Style: `
- `Debt Cell Background Style: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

