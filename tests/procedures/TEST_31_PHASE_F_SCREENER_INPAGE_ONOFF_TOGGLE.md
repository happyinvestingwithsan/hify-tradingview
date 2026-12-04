# [TEST_31] Phase F (Screener Visualizer): In-Page HIFY Pro ON/OFF Toggle

## 1. Metadata
- **Step ID:** `TEST_31`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/TCS/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Screener open with highlights active.

## 3. Step-by-Step Instructions
1. In HIFY Action Toolbar, click the **HIFY Pro ON/OFF** toggle button to turn it OFF.
2. Inspect financial ratio cells.
3. Click the toggle button again to turn it ON.
4. Inspect cells again.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Turning OFF immediately strips all custom color highlights and restored native view.
  - Turning ON immediately restores color highlights.
  - Neither action causes a page reload.
- **STOP/FAIL:**
  - Page reloads on toggle.
  - Highlights remain stuck when turned OFF.
- **What Must NOT Happen:**
  - No page flicker or reload.

## 5. Evidence to Capture
- `OFF Highlights Removed (Yes/No): `
- `ON Highlights Restored (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

