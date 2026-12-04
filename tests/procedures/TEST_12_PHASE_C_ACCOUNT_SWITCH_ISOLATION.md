# [TEST_12] Phase C (Identity Lifecycle): Account Switch Isolation (santech146 to sathyarmsh)

## 1. Metadata
- **Step ID:** `TEST_12`
- **Phase:** Phase C (Identity Lifecycle)
- **Interface:** Portal + Storage Console
- **Target Account / State:** santech146 ➔ sathyarmsh.sr@gmail.com

## 2. Preconditions
- Logged out from `santech146`.

## 3. Step-by-Step Instructions
1. Navigate to `https://dev.happy-investing.in/login`.
2. Sign in with Google using Account B: `sathyarmsh.sr@gmail.com`.
3. Check background console storage keys for Account B.
4. Open TradingView and inspect active watchlist panel.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - `hify_user_email` updates to `'sathyarmsh.sr@gmail.com'`.
  - `hify_user_uid` updates to Account B's UID.
  - Account A's custom lists are NOT rendered for Account B.
  - Account B sees only their own custom lists (or default S1-S4).
- **STOP/FAIL:**
  - Account A's custom watchlists or stocks appear for Account B.
  - Account A's email or UID remains in storage.
- **What Must NOT Happen:**
  - Zero cross-user data pollution.

## 5. Evidence to Capture
- `Account B Email in storage: `
- `Account B UID in storage: `
- `Custom Lists visible: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

