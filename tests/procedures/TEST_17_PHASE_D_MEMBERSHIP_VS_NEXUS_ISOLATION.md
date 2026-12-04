# [TEST_17] Phase D (Entitlement States): Membership vs Nexus Isolation Gate

## 1. Metadata
- **Step ID:** `TEST_17`
- **Phase:** Phase D (Entitlement States)
- **Interface:** API Hydration + UI
- **Target Account / State:** sathyarmsh.sr@gmail.com (role: 'member')

## 2. Preconditions
- `sathyarmsh.sr@gmail.com` is a community member (`role: 'member'`) but does not have `nexus_tool.status: 'active'`.

## 3. Step-by-Step Instructions
1. Trigger hydration on TradingView or inspect network response from `POST /api/extension/hydrate`.
2. Check HTTP status code and response payload.
3. Confirm TradingView panel state.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Server returns HTTP 403 Forbidden with error `NEXUS_ACCESS_REQUIRED`.
  - TradingView remains strictly locked.
  - Membership role does NOT bypass the Nexus entitlement check.
- **STOP/FAIL:**
  - Server returns HTTP 200.
  - Extension unlocks watchlists merely because user has `role: member`.
- **What Must NOT Happen:**
  - Double-lock violation: Membership must never automatically unlock Nexus Pro.

## 5. Evidence to Capture
- `Hydrate Response HTTP Status: `
- `Hydrate Error Code: `
- `TV Panel State: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

