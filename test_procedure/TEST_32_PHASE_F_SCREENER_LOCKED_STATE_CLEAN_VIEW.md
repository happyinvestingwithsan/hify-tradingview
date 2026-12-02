# [TEST_32] Phase F (Screener Visualizer): Screener Locked State Clean View

## 1. Metadata
- **Step ID:** `TEST_32`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/TCS/)
- **Target Account / State:** sathyarmsh.sr@gmail.com (Locked)

## 2. Preconditions
- `sathyarmsh.sr@gmail.com` logged in (locked state).

## 3. Step-by-Step Instructions
1. Open `https://www.screener.in/company/TCS/`.
2. Inspect page for Action Toolbar, highlights, and activation banner.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `#hify-screener-toolbar` does NOT exist in DOM.
  - Financial ratios have ZERO custom color highlights.
  - Dark banner `#hify-screener-auth-banner` is present with 'Activate Pass ↗' button pointing to `https://dev.happy-investing.in/nexus`.
- **STOP/FAIL:**
  - Toolbar or highlights appear for locked user.
  - Banner is missing or has broken link.
- **What Must NOT Happen:**
  - No proprietary feature leakage.

## 5. Evidence to Capture
- `Toolbar Present (Yes/No): `
- `Highlights Present (Yes/No): `
- `Banner Present (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

