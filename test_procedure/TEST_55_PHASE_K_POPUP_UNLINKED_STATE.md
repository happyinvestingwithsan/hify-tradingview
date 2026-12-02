# [TEST_55] Phase K (Extension Popup): Popup Unlinked State Presentation

## 1. Metadata
- **Step ID:** `TEST_55`
- **Phase:** Phase K (Extension Popup)
- **Interface:** Extension Popup
- **Target Account / State:** Unlinked / Logged Out

## 2. Preconditions
- User logged out.

## 3. Step-by-Step Instructions
1. Click HIFY Nexus icon in browser toolbar.
2. Inspect popup UI.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Badge: 'Not Linked' (grey badge).
  - Account text: 'No HIFY account linked yet'.
  - Button: 'Sign in on HIFY (Google SSO) ↗' linking to `https://dev.happy-investing.in/nexus`.
- **STOP/FAIL:**
  - Shows old email or broken link.
  - Points to production URL.
- **What Must NOT Happen:**
  - No production link.

## 5. Evidence to Capture
- `Badge Text: `
- `Button Target URL: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

