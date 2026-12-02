# [TEST_01] Phase A (Clean Environment): Single Extension Check

## 1. Metadata
- **Step ID:** `TEST_01`
- **Phase:** Phase A (Clean Environment)
- **Interface:** Browser (chrome://extensions)
- **Target Account / State:** N/A

## 2. Preconditions
- Google Chrome or Microsoft Edge browser open.

## 3. Step-by-Step Instructions
1. Open browser and navigate to `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode** toggle in top-right corner.
3. Verify all listed extensions. Ensure no older HIFY extension (v1.3 or older) is present or enabled.
4. Confirm that only the development extension from `D:\AI Projects\hify-nexus\dev1\tools\tradingview\extension` is enabled.
5. Check the version badge on the extension card. Confirm it shows `1.4.0`.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Exactly one HIFY Nexus Pro extension is loaded and active.
  - Extension version is 1.4.0.
  - No ID collisions or duplicate active content scripts.
- **STOP/FAIL:**
  - More than one HIFY extension active simultaneously.
  - Version is not 1.4.0 or points to another folder.
- **What Must NOT Happen:**
  - Do not leave legacy v1.3 installed alongside v1.4.0 as it causes content script collision.

## 5. Evidence to Capture
- `Extension ID: `fhmhbjopjeenenmiiagegpgamncbojgb
- `Extension Version: `1.4.0
- `Extension Load Path: `D:\AI Projects\hify-nexus\dev1\tools\tradingview\extension

## 6. Execution Log & Results
- **Status:** PASS
- **Executed By:** Santosh (QA / PO) & Antigravity
- **Executed At:** 2026-09-20 13:40 IST
- **Recorded Output:** 
  - Extension ID: `fhmhbjopjeenenmiiagegpgamncbojgb`
  - Version: `1.4.0`
  - Load Path: `D:\AI Projects\hify-nexus\dev1\tools\tradingview\extension`
  - Active extension count: Exactly 1 HIFY extension active (no legacy collisions)
- **Lessons Learned / Notes:** 
  - Verified Developer mode toggle enabled.
  - Confirmed unpacked directory strictly points to `dev1` worktree root with version badge displaying `1.4.0`.

