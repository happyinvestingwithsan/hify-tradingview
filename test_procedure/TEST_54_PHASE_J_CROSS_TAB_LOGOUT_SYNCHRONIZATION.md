# [TEST_54] Phase J (Multi-Tab Stress): Cross-Tab Logout Synchronization

## 1. Metadata
- **Step ID:** `TEST_54`
- **Phase:** Phase J (Multi-Tab Stress)
- **Interface:** Multiple Browser Tabs
- **Target Account / State:** Portal Tab + TV Tab + Screener Tab

## 2. Preconditions
- Tab 1: Portal, Tab 2: TradingView, Tab 3: Screener.

## 3. Step-by-Step Instructions
1. In Tab 1, click **Logout**.
2. Immediately view Tab 2 (TradingView) and Tab 3 (Screener) without refreshing.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView locks immediately via `AUTH_STATE_CHANGED` message.
  - Screener strips Pro highlights immediately and shows activation banner.
  - Neither tab requires page reload.
- **STOP/FAIL:**
  - Tabs remain unlocked until manually refreshed.
- **What Must NOT Happen:**
  - No delayed lock propagation.

## 5. Evidence to Capture
- `TV Locked without reload (Yes/No): `
- `Screener Locked without reload (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

