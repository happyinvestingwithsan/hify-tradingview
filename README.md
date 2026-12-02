# TradingView Unlimited Watchlists (Tampermonkey Integration)

This script removes TradingView's free watchlist restrictions (no 30-stock limit, unlimited watchlists) while **preserving 100% of your drawings, indicator templates, and cloud layout**.

---

## 🚀 How to Test It Right Now (Takes 60 Seconds)

### Step 1: Install Tampermonkey
If you don't already have Tampermonkey installed in your browser (Chrome, Brave, Edge, or Firefox):
* Install from: [tampermonkey.net](https://www.tampermonkey.net/) or from the Chrome Web Store.

### Step 2: Add the Script
1. Click the **Tampermonkey icon** in your browser toolbar -> select **"Create a new script..."**.
2. Select all existing text and delete it.
3. Open [`tv_custom_watchlist.user.js`](file:///D:/AI%20Projects/hify-nexus/dev3/tradingview/tv_custom_watchlist.user.js).
4. Copy the entire contents and paste it into the Tampermonkey editor.
5. Press `Ctrl + S` (or `File > Save`) to save.

### Step 3: Test on TradingView
1. Open any chart on TradingView: [https://www.tradingview.com/chart/](https://www.tradingview.com/chart/)
2. You will see a blue **📋 button** on the top right edge of your screen.
3. Click the button (or press `Alt + W`) to open your **HIFY Watchlists** panel.
4. Click on any stock:
   * It instantly switches the chart to that ticker!
   * **Notice:** Your drawings, indicators, and chart layout stay completely intact and synced to your TradingView account.

---

## ⚙️ How to Configure Your 4 Watchlists in Code

Open [`tv_custom_watchlist.user.js`](file:///D:/AI%20Projects/hify-nexus/dev3/tradingview/tv_custom_watchlist.user.js) and edit lines 23–48:

```javascript
const CODE_WATCHLISTS = {
    "Watchlist 1 - Large Cap Core": [
        "NSE:RELIANCE", "NSE:TCS", "NSE:HDFCBANK", ... // Add 30, 50, 100+ stocks here
    ],
    "Watchlist 2 - Momentum & Breakouts": [
        "NSE:TRENT", "NSE:DIXON", ...
    ],
    "Watchlist 3 - High Conviction Swing": [
        "NSE:TATAPOWER", "NSE:IRFC", ...
    ],
    "Watchlist 4 - Sector Radar & Indices": [
        "NSE:NIFTY", "NSE:BANKNIFTY", ...
    ]
};
```

> **Tip:** If you already have your list of stocks, you can paste them comma-separated or one by one. If you update the code, simply click the **↺ (Reset)** button in the sidebar header to reload your code defaults into your browser.

---

## 🛠️ Features Included in the Sidebar

* **Dropdown Selector:** Seamlessly switch between all your watchlists.
* **+ New Button:** Create a brand new custom watchlist directly from the UI without touching code.
* **🗑️ Trash Button:** Delete unwanted watchlists.
* **🔍 Instant Filter:** Filter stocks in real time as you type (great when you have 100+ stocks).
* **Batch Stock Adder:** Paste `RELIANCE, TCS, INFY` into the bottom input to add multiple stocks at once.
* **Remove Stock (`×`):** Hover over any stock to remove it.
* **Hot-key Toggle:** Press `Alt + W` at any time to toggle the drawer open or closed.
