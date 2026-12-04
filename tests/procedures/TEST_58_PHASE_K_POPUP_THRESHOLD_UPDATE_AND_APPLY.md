# [TEST_58] Phase K (Extension Popup): Popup Screener Threshold Update & Apply

## 1. Metadata
- **Step ID:** `TEST_58`
- **Phase:** Phase K (Extension Popup)
- **Interface:** Extension Popup + Screener Tab
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Screener tab open on `screener.in/company/TCS/`.

## 3. Step-by-Step Instructions
1. Open extension popup.
2. Change 'Stock P/E Max' input from `70` to `50`.
3. Click **Save & Apply Thresholds**.
4. Observe Screener tab.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Settings save to `chrome.storage.local`.
  - Popup broadcasts `UPDATE_UI` to Screener tab.
  - Screener reflects new threshold without page reload.
- **STOP/FAIL:**
  - Settings not saved or Screener fails to update.
- **What Must NOT Happen:**
  - No broken threshold calculation.

## 5. Evidence to Capture
- `Storage pe_max Value: `
- `Screener Updated (Yes/No): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

