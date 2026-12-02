# [TEST_15] Phase D (Entitlement States): Trial Available Lock Overlay ('30-Day Pass Ready')

## 1. Metadata
- **Step ID:** `TEST_15`
- **Phase:** Phase D (Entitlement States)
- **Interface:** TradingView + Screener + Popup
- **Target Account / State:** Account with nexus_tool.status: 'trial_available'

## 2. Preconditions
- Logged into account where trial is available but not yet activated.

## 3. Step-by-Step Instructions
1. Open TradingView chart tab.
2. Inspect HIFY watchlist panel overlay.
3. Open Screener tab (`screener.in/company/TCS/`).
4. Inspect top banner.
5. Open extension popup.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView overlay title: '30-Day Pass Ready'.
  - TradingView button text: 'Start 30-Day Free Pass ↗' linking to `https://dev.happy-investing.in/nexus`.
  - Zero proprietary stock lists (F40/E40/S200) exposed.
  - Popup badge: 'Trial Ready'. Button: 'Activate 30-Day Free Pass ↗'.
- **STOP/FAIL:**
  - Stock symbols exposed behind overlay.
  - Button links to production `www.happy-investing.in`.
  - UI flickers between locked and unlocked.
- **What Must NOT Happen:**
  - No proprietary symbols leaked.

## 5. Evidence to Capture
- `TV Overlay Title: `
- `TV CTA URL: `
- `Popup Badge: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

