# [TEST_29] Phase F (Screener Visualizer): User View Preference Persistence (Standalone vs Consolidated)

## 1. Metadata
- **Step ID:** `TEST_29`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/INFY/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- On `https://www.screener.in/company/INFY/`.

## 3. Step-by-Step Instructions
1. In HIFY Action Toolbar, manually click **Standalone**.
2. Check `localStorage.getItem('hify_view_pref_INFY')` in console.
3. Refresh page (`F5`).
4. Verify page stays on Standalone.
5. Manually click **Consolidated**. Refresh page. Verify page stays on Consolidated.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Clicking Standalone saves `'standalone'`.
  - Clicking Consolidated saves `'consolidated'`.
  - Refreshes honor explicit preference and do not revert.
- **STOP/FAIL:**
  - Preference is ignored or overwritten on reload.
- **What Must NOT Happen:**
  - Auto-consolidated logic must never override explicit user choice.

## 5. Evidence to Capture
- `hify_view_pref_INFY value: `
- `Post-reload URL: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

