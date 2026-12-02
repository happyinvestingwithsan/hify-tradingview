# [TEST_19] Phase E (TradingView Operations): TradingView Panel Hotkey (Alt + W) & Minimize

## 1. Metadata
- **Step ID:** `TEST_19`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- TradingView open with HIFY extension loaded and authorized.

## 3. Step-by-Step Instructions
1. On TradingView chart, press `Alt + W` on keyboard.
2. Verify panel disappears and class `collapsed` is added to `#hify-tv-panel`.
3. Press `Alt + W` again.
4. Verify panel reappears.
5. Click the minimize (`−`) button in the panel header.
6. Verify panel hides.
7. Click the floating blue HIFY button on the right edge. Verify panel re-opens.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `Alt + W` reliably toggles panel visibility in both directions.
  - Minimize button hides panel.
  - Floating blue toggle button reopens panel smoothly.
- **STOP/FAIL:**
  - `Alt + W` does not respond or triggers native browser behavior unexpectedly.
  - Panel remains stuck or broken.
- **What Must NOT Happen:**
  - Hotkey must not conflict with native TradingView chart hotkeys destructively.

## 5. Evidence to Capture
- `Alt+W Close (Pass/Fail): `
- `Alt+W Open (Pass/Fail): `
- `Toggle Button (Pass/Fail): `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

