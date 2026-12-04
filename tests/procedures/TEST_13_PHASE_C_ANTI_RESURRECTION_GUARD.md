# [TEST_13] Phase C (Identity Lifecycle): Anti-Resurrection Guard on Unauthenticated Refresh

## 1. Metadata
- **Step ID:** `TEST_13`
- **Phase:** Phase C (Identity Lifecycle)
- **Interface:** Service Worker Console
- **Target Account / State:** Logged Out State

## 2. Preconditions
- User logged out; `localStorage.getItem('hify_logged_out') === 'true'` on portal tab.

## 3. Step-by-Step Instructions
1. On portal tab, ensure user is logged out.
2. In extension background console, execute:
3. `chrome.runtime.sendMessage({ action: 'REQUEST_TOKEN_REFRESH', forceRefresh: true }, console.log)`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Response returns `{ success: false, error: 'LOGGED_OUT' }`.
  - No stale token is accepted or resurrected into storage.
  - Status remains `'unlinked'`.
- **STOP/FAIL:**
  - Response returns `success: true` or resurrects old session token.
- **What Must NOT Happen:**
  - A logged-out portal must never hand back a cached token.

## 5. Evidence to Capture
- `Refresh Response: `
- `hify_auth_status after call: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

