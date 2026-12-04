# [TEST_27] Phase F (Screener Visualizer): 1-Click Open in TradingView from Screener

## 1. Metadata
- **Step ID:** `TEST_27`
- **Phase:** Phase F (Screener Visualizer)
- **Interface:** UI (screener.in/company/INFY/)
- **Target Account / State:** Authorized Account

## 2. Preconditions
- Screener open on `https://www.screener.in/company/INFY/`.

## 3. Step-by-Step Instructions
1. Click the **TradingView icon** button in the HIFY Action Toolbar.
2. Observe new browser tab.

## 4. Verification & Pass/Fail Criteria
- **PASS:**
  - New tab opens with URL: `https://in.tradingview.com/chart/?symbol=NSE:INFY`.
  - TradingView loads Infosys chart.
- **STOP/FAIL:**
  - Button does nothing or opens 404 URL.
  - Symbol missing exchange prefix.
- **What Must NOT Happen:**
  - No broken URL or invalid symbol format.

## 5. Evidence to Capture
- `Target URL Opened: `

## 6. Execution Log & Results
- **Status:** PENDING
- **Executed By:** 
- **Executed At:** 
- **Recorded Output:** 
- **Lessons Learned / Notes:** 

