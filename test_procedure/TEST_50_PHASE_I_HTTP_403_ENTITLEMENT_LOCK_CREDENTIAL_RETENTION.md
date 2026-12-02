# [TEST_50] Phase I (Fault Tolerance): HTTP 403 Entitlement Lock & Credential Retention

## 1. Metadata
- **Step ID:** `TEST_50`
- **Phase:** Phase I (Fault Tolerance)
- **Interface:** TradingView + Storage
- **Target Account / State:** sathyarmsh.sr@gmail.com (403)

## 2. Preconditions
- `sathyarmsh.sr@gmail.com` logged in.

## 3. Step-by-Step Instructions
1. Hydrate with `sathyarmsh.sr@gmail.com`.
2. Check HTTP status in Network tab (403).
3. Inspect storage via `chrome.storage.local.get(null, console.log)`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Server returns 403 Forbidden (`NEXUS_ACCESS_REQUIRED`).
  - `hify_auth_status` is `'locked'`.
  - `hify_user_email` is STILL present (`sathyarmsh.sr@gmail.com`).
  - Auth token is NOT purged (user is not logged out).
- **STOP/FAIL:**
  - 403 wipes user email or triggers total logout.
- **What Must NOT Happen:**
  - Do not confuse entitlement lock (403) with session logout (unlinked).

## 5. Evidence to Capture
- `HTTP Status: `
- `hify_auth_status: `
- `Email Retained: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

