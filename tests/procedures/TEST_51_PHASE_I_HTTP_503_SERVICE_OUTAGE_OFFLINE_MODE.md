# [TEST_51] Phase I (Fault Tolerance): HTTP 503 Service Outage Offline Mode

## 1. Metadata
- **Step ID:** `TEST_51`
- **Phase:** Phase I (Fault Tolerance)
- **Interface:** Popup + TradingView
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Mock 503 on `/api/extension/hydrate` via DevTools.

## 3. Step-by-Step Instructions
1. Trigger extension popup.
2. Observe popup account badge and message.
3. Open TradingView chart tab.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Popup badge shows amber: 'Offline / Service'.
  - Message: 'Server temporarily unavailable (using cached watchlists)'.
  - TradingView retains and displays cached watchlists without locking user.
- **STOP/FAIL:**
  - Treated as subscription expiry (locks user out).
  - Cached watchlists deleted.
- **What Must NOT Happen:**
  - Service outage must never be treated as entitlement expiry.

## 5. Evidence to Capture
- `Popup Badge Text: `
- `Cached Watchlists Active: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

