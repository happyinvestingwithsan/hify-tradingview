# [TEST_18] Phase D (Entitlement States): Expired Entitlement Overlay

## 1. Metadata
- **Step ID:** `TEST_18`
- **Phase:** Phase D (Entitlement States)
- **Interface:** TradingView + Popup
- **Target Account / State:** Account with nexus_tool.status: 'expired'

## 2. Preconditions
- Account with expired Nexus subscription (or simulated in mock).

## 3. Step-by-Step Instructions
1. Open TradingView chart tab.
2. Inspect HIFY overlay title and button text.
3. Open extension popup.
4. Inspect badge text.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Overlay title: 'Nexus Pro Required'.
  - Overlay button text: 'Renew Nexus Pro ↗'.
  - Popup badge: 'Expired'.
- **STOP/FAIL:**
  - Watchlists unlock or allow switching.
  - Button text is generic or points to production.
- **What Must NOT Happen:**
  - Expired users must not retain cached watchlists after server re-check.

## 5. Evidence to Capture
- `TV Overlay Button Text: `
- `Popup Badge: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

