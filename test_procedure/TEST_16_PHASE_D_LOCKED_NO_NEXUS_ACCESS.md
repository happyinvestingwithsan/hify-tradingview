# [TEST_16] Phase D (Entitlement States): No Nexus Entitlement Locked State (sathyarmsh)

## 1. Metadata
- **Step ID:** `TEST_16`
- **Phase:** Phase D (Entitlement States)
- **Interface:** TradingView + Screener + Popup
- **Target Account / State:** sathyarmsh.sr@gmail.com

## 2. Preconditions
- `sathyarmsh.sr@gmail.com` logged in (no active Nexus pass).

## 3. Step-by-Step Instructions
1. Open TradingView chart tab.
2. Inspect HIFY watchlist panel.
3. Inspect DOM via DevTools: confirm `#hify-stock-list` contains zero stock items.
4. Open Screener tab (`screener.in/company/TCS/`).
5. Inspect table for any color highlights.
6. Open extension popup.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView overlay title: 'Nexus Pro Required'.
  - Button: 'View Plans on Portal ↗' linking to `https://dev.happy-investing.in/nexus`.
  - Zero stock list elements exist in DOM.
  - Screener has no highlights, only top dark banner.
  - Popup badge: 'Locked' (or 'NEXUS_ACCESS_REQUIRED').
- **STOP/FAIL:**
  - Any stock tickers visible in TradingView or Screener.
  - TradingView panel crashes or turns blank white.
  - UI enters infinite retry loop.
- **What Must NOT Happen:**
  - Must never expose proprietary symbols to an unentitled user.

## 5. Evidence to Capture
- `TV Overlay Title: `
- `DOM Stock Element Count: `
- `Popup Badge: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

