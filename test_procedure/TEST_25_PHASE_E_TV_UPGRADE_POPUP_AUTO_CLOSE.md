# [TEST_25] Phase E (TradingView Operations): TradingView Upgrade Popup Auto-Close Toggle

## 1. Metadata
- **Step ID:** `TEST_25`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open.

## 3. Step-by-Step Instructions
1. Locate the toggle switch in panel header labeled 'Auto-close popups'.
2. Turn toggle ON.
3. Verify `document.body` has class `hify-autoclose-active`.
4. Inspect CSS rules for `[data-dialog-name='gopro']` and `[class*='banner-'][class*='upgrade']`.
5. Turn toggle OFF. Verify class is removed.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Toggle ON adds `hify-autoclose-active` class and suppresses upgrade popups via `display: none !important`.
  - Toggle OFF removes class cleanly.
- **STOP/FAIL:**
  - Toggle does not update class or causes styling breakage.
- **What Must NOT Happen:**
  - Must not hide legitimate TradingView tool settings dialogs.

## 5. Evidence to Capture
- `Class Present when ON (Yes/No): `
- `Class Removed when OFF (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

