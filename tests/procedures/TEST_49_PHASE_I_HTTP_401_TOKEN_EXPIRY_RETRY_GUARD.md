# [TEST_49] Phase I (Fault Tolerance): HTTP 401 Token Expiry & Single-Retry Loop Guard

## 1. Metadata
- **Step ID:** `TEST_49`
- **Phase:** Phase I (Fault Tolerance)
- **Interface:** Network / Console
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Active portal session open in background tab.

## 3. Step-by-Step Instructions
1. In background console, corrupt stored token: `chrome.storage.local.set({ hify_auth_token: 'corrupted.jwt.token' })`.
2. Trigger hydration on TradingView tab.
3. Inspect DevTools Network tab for `/api/extension/hydrate`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Initial request returns 401.
  - Extension initiates `requestTokenRefreshFromPortal()`.
  - Fresh token received from portal tab.
  - Request retried exactly ONCE with fresh token and succeeds (200 OK).
  - Zero infinite retry loops.
- **STOP/FAIL:**
  - Extension loops continuously on 401.
  - Does not attempt token refresh.
- **What Must NOT Happen:**
  - Max retry limit is strictly 1.

## 5. Evidence to Capture
- `Retry Attempt Count: `
- `Final HTTP Status: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

