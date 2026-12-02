# [TEST_04] Phase B (Reviewer Baseline): Reviewer Portal Login & Token Handoff

## 1. Metadata
- **Step ID:** `TEST_04`
- **Phase:** Phase B (Reviewer Baseline)
- **Interface:** UI (dev.happy-investing.in/login)
- **Target Account / State:** reviewer@happy-investing.in

## 2. Preconditions
- Browser opened to `https://dev.happy-investing.in/login`.

## 3. Step-by-Step Instructions
1. On login page, scroll down and click **Reviewer & QA Sign In** toggle.
2. Confirm email field defaults to `reviewer@happy-investing.in`.
3. Enter password: `Reviewer@Hify2026!` and click **Sign In with Reviewer Account**.
4. Wait for portal to authenticate and redirect to `/dashboard`.
5. In extension background console, run: `chrome.storage.local.get(['hify_user_email', 'hify_auth_status', 'hify_auth_token'], console.log)`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Login succeeds with custom token exchange.
  - Extension bridge receives `HIFY_AUTH_TOKEN_HANDOFF`.
  - `hify_user_email` is `'reviewer@happy-investing.in'`.
  - `hify_auth_token` is populated with a non-empty JWT string.
- **STOP/FAIL:**
  - Login fails or shows 'Invalid credentials'.
  - Extension storage does not receive email or auth token.
- **What Must NOT Happen:**
  - Token handoff must not stall or fail cross-origin validation.

## 5. Evidence to Capture
- `Login Redirect URL: `
- `hify_user_email in storage: `
- `Token Sub / UID: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

