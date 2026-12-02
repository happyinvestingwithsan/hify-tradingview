# [TEST_23] Phase E (TradingView Operations): Market Cap Slicer Filtering (Large, Mid, Small, All)

## 1. Metadata
- **Step ID:** `TEST_23`
- **Phase:** Phase E (TradingView Operations)
- **Interface:** UI (tradingview.com/chart/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- HIFY panel open; select `S200` watchlist.

## 3. Step-by-Step Instructions
1. Observe cap slicer buttons below header: `All`, `Large`, `Mid`, `Small` with count badges.
2. Click `Large` button.
3. Verify list filters to only Large Cap stocks (e.g. `ABB`, `BEL`, `HAL`).
4. Click `Mid` button. Verify only Mid Cap stocks display.
5. Click `Small` button. Verify only Small Cap stocks display.
6. Click `All` button. Verify all 200 stocks return.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - Cap buttons filter list instantaneously.
  - Active cap button highlights blue with white text.
  - Count badges accurately reflect items in current view.
- **STOP/FAIL:**
  - Slicers do not filter items.
  - Badges show NaN or 0 incorrectly.
- **What Must NOT Happen:**
  - No stocks dropped or permanently lost from memory during slicing.

## 5. Evidence to Capture
- `Large Cap Count Badge: `
- `Mid Cap Count Badge: `
- `Small Cap Count Badge: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

