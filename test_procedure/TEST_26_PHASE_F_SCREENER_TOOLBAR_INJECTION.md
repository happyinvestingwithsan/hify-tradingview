# [TEST_26] Phase F (Screener Visualizer): Screener Action Toolbar Injection

## 1. Metadata
- **Step ID:** `TEST_26`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/TCS/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Authorized session active.

## 3. Step-by-Step Instructions
1. Navigate to `https://www.screener.in/company/TCS/`.
2. Locate the 'Export to Excel' button.
3. Inspect the element immediately preceding it.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `#hify-screener-toolbar` exists in DOM.
  - Contains: TradingView button (with TV SVG mark), HIFY Pro Toggle button, and Consolidated/Standalone switcher.
  - Matches native Screener layout without overlapping company title or metrics.
- **STOP/FAIL:**
  - Toolbar missing or injected at wrong location.
  - Overlaps other Screener buttons.
- **What Must NOT Happen:**
  - No layout distortion on Screener page.

## 5. Evidence to Capture
- `Toolbar ID Present: `
- `Toolbar Elements Count: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

