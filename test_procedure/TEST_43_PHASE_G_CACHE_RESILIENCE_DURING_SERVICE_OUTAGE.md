# [TEST_43] Phase G (Watchlists Regression): Cache Resilience During Service Outage (Story 2C)

## 1. Metadata
- **Step ID:** `TEST_43`
- **Phase:** Phase G (Watchlists Regression)
- **Interface:** TradingView + DevTools Network Block
- **Target Account / State:** Authorized Account

## 2. Preconditions
- TradingView loaded with cached watchlists.

## 3. Step-by-Step Instructions
1. In DevTools Network tab, right click `/api/extension/hydrate` ➔ **Block request URL**.
2. Refresh TradingView tab (`F5`).
3. Observe HIFY panel initialization.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Extension uses `hify_cached_watchlists` from local storage.
  - User is NOT locked out.
  - Official watchlists remain populated and tickers can be switched.
  - Console logs: `Retaining last-known-good cached watchlists`.
- **STOP/FAIL:**
  - User is falsely locked out with 'Nexus Pro Required' during network outage.
  - Watchlists wiped to empty.
- **What Must NOT Happen:**
  - A temporary service outage must never revoke valid user access.

## 5. Evidence to Capture
- `Cached Watchlists Loaded (Yes/No): `
- `Falsely Locked (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

