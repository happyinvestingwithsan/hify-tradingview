# [TEST_09] Phase C (Identity Lifecycle): Member Login Handoff (santech146@gmail.com)

## 1. Metadata
- **Step ID:** `TEST_09`
- **Phase:** Phase C (Identity Lifecycle)
- **Interface:** UI (dev.happy-investing.in/login)
- **Target Account / State:** santech146@gmail.com

## 2. Preconditions
- Extension in unlinked state; user at portal login page.

## 3. Step-by-Step Instructions
1. Click **Sign In with Google**.
2. Authenticate using Google account: `santech146@gmail.com`.
3. Wait for redirection to Member Dashboard.
4. Inspect extension storage via background worker console.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `hify_user_email` is `'santech146@gmail.com'`.
  - `hify_auth_token` is populated with a valid non-expired JWT.
  - `hify_auth_status` transitions from `'verifying'` to authorized state.
- **STOP/FAIL:**
  - Storage retains previous reviewer email.
  - Token is missing or empty.
- **What Must NOT Happen:**
  - No cross-account email residue.

## 5. Evidence to Capture
- `Logged In Email: `
- `Storage hify_user_uid: `
- `Storage hify_auth_status: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

