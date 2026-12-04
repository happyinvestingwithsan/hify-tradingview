# [TEST_11] Phase C (Identity Lifecycle): Logout Token Scrubbing & Custom List Retention

## 1. Metadata
- **Step ID:** `TEST_11`
- **Phase:** Phase C (Identity Lifecycle)
- **Interface:** Portal + Storage Console
- **Target Account / State:** santech146@gmail.com ➔ Logged Out

## 2. Preconditions
- `santech146@gmail.com` logged in; has custom list `S1`.

## 3. Step-by-Step Instructions
1. In portal, click Profile ➔ **Logout**.
2. In background service worker console, inspect storage:
3. `chrome.storage.local.get(null, console.log)`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `hify_auth_token`, `hify_user_email`, `hify_user_uid` are removed (`undefined`).
  - `hify_auth_status` is `'unlinked'`.
  - The key `hify_custom_watchlists_<uid>` STILL EXISTS with all user custom lists intact.
- **STOP/FAIL:**
  - Auth token or email remains in storage after logout.
  - User's custom watchlists were destroyed or deleted.
- **What Must NOT Happen:**
  - Logout must never delete user's saved custom watchlists.

## 5. Evidence to Capture
- `Token Present (Yes/No): `
- `hify_auth_status: `
- `Custom List Key Present: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

