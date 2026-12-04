# [TEST_28] Phase F (Screener Visualizer): Smart Auto-Consolidated Staleness Engine (COLPAL Test)

## 1. Metadata
- **Step ID:** `TEST_28`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/COLPAL/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Authorized session; user has not set explicit view preference for COLPAL.

## 3. Step-by-Step Instructions
1. Navigate directly to `https://www.screener.in/company/COLPAL/consolidated/`.
2. Observe URL and page redirection behavior.
3. Inspect console log for `[HIFY Screener]` messages.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Extension detects COLPAL consolidated financials ended >= 3 years ago (in 2010).
  - Automatically redirects/switches to `https://www.screener.in/company/COLPAL/` (Standalone).
  - Console logs: `Consolidated data for COLPAL is STALE... Auto-switching to Standalone`.
  - Does NOT enter an infinite redirect loop.
- **STOP/FAIL:**
  - Remains stuck on obsolete 2010 consolidated data.
  - Enters infinite reload/redirect loop.
- **What Must NOT Happen:**
  - Never trap the user in an infinite reload loop.

## 5. Evidence to Capture
- `Final URL: `
- `Console Staleness Log: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

