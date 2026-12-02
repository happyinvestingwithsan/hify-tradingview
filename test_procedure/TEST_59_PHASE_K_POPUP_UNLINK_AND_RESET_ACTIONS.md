# [TEST_59] Phase K (Extension Popup): Popup Factory Reset & Unlink Actions

## 1. Metadata
- **Step ID:** `TEST_59`
- **Phase:** Phase K (Extension Popup)
- **Interface:** Extension Popup
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Popup open.

## 3. Step-by-Step Instructions
1. Click **Factory Reset** in popup.
2. Verify P/E resets to 70 and ROCE to 12.
3. Click **Unlink** button.
4. Verify popup switches to 'Not Linked'.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Factory reset restores default values.
  - Unlink clears session and locks active tabs.
- **STOP/FAIL:**
  - Buttons do not respond or fail to update storage.
- **What Must NOT Happen:**
  - No partial state wipe.

## 5. Evidence to Capture
- `Post-Reset P/E: `
- `Post-Unlink Status: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

