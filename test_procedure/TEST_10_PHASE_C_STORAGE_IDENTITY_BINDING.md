# [TEST_10] Phase C (Identity Lifecycle): Storage Identity Binding Verification

## 1. Metadata
- **Step ID:** `TEST_10`
- **Phase:** Phase C (Identity Lifecycle)
- **Interface:** Service Worker Console
- **Target Account / State:** santech146@gmail.com

## 2. Preconditions
- `santech146@gmail.com` logged in.

## 3. Step-by-Step Instructions
1. In background service worker console, execute:
2. `chrome.storage.local.get(['hify_auth_token', 'hify_user_uid', 'hify_user_email'], (d) => { console.log('UID:', d.hify_user_uid); console.log('JWT SUB:', parseJwtPayload(d.hify_auth_token)?.sub); console.log('EMAIL:', d.hify_user_email); });`
3. Compare `UID` and `JWT SUB`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `UID` exactly matches `JWT SUB`.
  - Email matches `santech146@gmail.com`.
  - JWT is not expired (`exp * 1000 > Date.now()`).
- **STOP/FAIL:**
  - UID mismatch (token sub does not match stored UID).
  - Token is expired.
- **What Must NOT Happen:**
  - Never allow mismatched token to bind to wrong user identity.

## 5. Evidence to Capture
- `Stored UID: `
- `JWT Sub: `
- `JWT Expire Date: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

