# [TEST_08] Phase B (Reviewer Baseline): Reviewer Logout Lockdown

## 1. Metadata
- **Step ID:** `TEST_08`
- **Phase:** Phase B (Reviewer Baseline)
- **Interface:** Portal + TV + Screener
- **Target Account / State:** reviewer@happy-investing.in ➔ Logged Out

## 2. Preconditions
- TradingView and Screener open in separate tabs; Reviewer logged in on portal.

## 3. Step-by-Step Instructions
1. On portal tab (`https://dev.happy-investing.in`), click Profile ➔ **Logout**.
2. Switch immediately to TradingView tab.
3. Switch immediately to Screener tab.
4. Check extension popup from toolbar icon.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - TradingView panel displays lock overlay: 'HIFY Account Required' / 'Sign in to HIFY Nexus'.
  - Screener removes Action Toolbar & color highlights, replacing with dark activation banner.
  - Extension popup shows badge: 'Not Linked'.
- **STOP/FAIL:**
  - TradingView or Screener continues to expose premium features while logged out.
  - Tabs require manual page refresh to recognize logout.
- **What Must NOT Happen:**
  - Stale token must not keep extension unlocked after portal logout.

## 5. Evidence to Capture
- `TradingView Lock Title: `
- `Screener Banner Present (Yes/No): `
- `Popup Badge: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

