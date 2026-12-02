# HIFY Nexus Extension — Master UI & Code Element Map

> **Purpose:** Use the **Short Tags** below in your prompts to pinpoint the exact screen element, file, and function you want to modify.  
> **How to use in prompts:**  
> Simply write: `"On [TV:StockRow], change the score badge styling"` or `"On [SYNC:Drive], add trading_log to the cloud envelope"`.  
> This guarantees the AI modifies the exact right file and function without guessing or touching unrelated code.

---

## 1. Quick Tag Directory by Screen

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TRADINGVIEW CHART TAB                          │
├────────────────────────────────────────────────────────────────────────┤
│ [TV:Panel]             → Main left sidebar panel container & header    │
│ [TV:FocusMode]         → 🎯 Focus Mode toggle (hides TV ads & popups)  │
│ [TV:RegionToggle]      → India 🇮🇳 vs US 🇺🇸 button switcher            │
│ [TV:WatchlistSelect]   → Dropdown to select universes & custom lists   │
│ [TV:ManageLabels]      → 🏷️ Manage universal labels & create tags      │
│ [TV:WatchlistActions]  → Delete 🗑️ or Rename ✏️ custom watchlist      │
│ [TV:AddStock]          → Input box & button to add tickers to list     │
│ [TV:CapSlicers]        → [All] [Large] [Mid] [Small] market cap pills  │
│ [TV:StrategySlicers]   → [All] [Envelope] [52WHL] [Rally 20] [SMA]     │
│ [TV:LabelSlicer]       → [All] [💼 Holding] in-watchlist label pills   │
│ [TV:SearchFilter]      → Text input box to filter stocks dynamically   │
│ [TV:SortHeaders]       → Clickable column headers (Symbol, Last, Chg%) │
│ [TV:StockRow]          → 6-column stock item (Price, Chg, Score, ATH)  │
│ [TV:StockLabel]        → Universal label badges (e.g. 💼 Holding)       │
│ [TV:LabelPicker]       → Quick floating multi-label toggle popover     │
│ [TV:EmptyState]        → "No stocks match filters" placeholder         │
│ [TV:BookmarkModal]     → Popup modal to save stock to custom list      │
│ [TV:DrawerToggle]      → "⚡ Filters & Info" button opening side drawer │
│ [TV:DrawerTabs]        → 4 Drawer Tabs: Filters, Funda, TradeLog, Notes│
│ [TV:VersionCard]       → Drawer Page 1: Version & sync status card     │
│ [TV:DrawerPage1]       → Drawer Page 1: 11 Batch Strategy filter chips │
│ [TV:DrawerPage2]       → Drawer Page 2: Stock PE, Drawdown, P&L links  │
│ [TV:DrawerPage3]       → Drawer Page 3: Trade Log & Execution (WIP)    │
│ [TV:DrawerPage4]       → Drawer Page 4: Date-Wise Stock Notes (Active) │
│ [TV:StrategySettings]  → Dual-Market (India & US) Strategy Thresholds  │
│ [AUTH:SeatModal]       → Anti-thrashing Single-Seat Displacement Modal │
├────────────────────────────────────────────────────────────────────────┤
│                      US FINANCIALS (NEW TABS)                          │
├────────────────────────────────────────────────────────────────────────┤
│ [SA:QoQTable]          → StockAnalysis.com Quarterly Income Statement  │
│ [SA:FullWidth]         → StockAnalysis Full Width Lock Bypass & 100%   │
│ [ROIC:YoYTable]        → roic.ai Annual Income Statement & Multi-Year  │
│ [ROIC:SplitTable]      → roic.ai Frozen metric names + horizontal grid │
│ [US:StatusPill]        → Bottom-right floating "HIFY US P&L Pro" pill  │
├────────────────────────────────────────────────────────────────────────┤
│             STOCKRESEARCH.APP & VCP SCANNER (NEW TABS)                 │
├────────────────────────────────────────────────────────────────────────┤
│ [SR:MetricGrid]        → StockResearch 3Y/10Y Median PE Summary Grid   │
│ [SR:StatsCalc]         → Reconstructed unrounded weekly PE history     │
│ [SR:Pill]              → Floating status badge bottom-right            │
│ [VCP:Toolbar]          → Sticky top action bar with TV button & tabs   │
│ [VCP:SplitTable]       → VCP Scanner YoY/QoQ table highlighters & ATH  │
│ [VCP:OverviewBadges]   → Piotroski, ROIC, and Beat Rate badges         │
│ [VCP:DataBridge]       → Fundamental metrics extraction bridge         │
├────────────────────────────────────────────────────────────────────────┤
│                      SCREENER.IN (INDIAN STOCKS)                       │
├────────────────────────────────────────────────────────────────────────┤
│ [SCREENER:Visualizer]  → Injected financial radar, charts & trend bars │
│ [SCREENER:Radar]       → Radar chart (conviction booster balance)      │
│ [SCREENER:TrendBars]   → Quarterly Sales & PAT trend bar charts        │
│ [SCREENER:Metrics]     → Metric cards (PE, Median PE, ROCE, D/E)       │
├────────────────────────────────────────────────────────────────────────┤
│            PORTAL SYNC, GOOGLE DRIVE CLOUD SYNC & CONFIG               │
├────────────────────────────────────────────────────────────────────────┤
│ [SYNC:Drive]           → Google Drive appDataFolder cloud sync engine  │
│ [SYNC:Envelope]        → hify_user_cloud_sync_v2 schema & LWW CRDT     │
│ [SYNC:PopupPill]       → Extension popup Cloud Sync status & Sync Now  │
│ [PORTAL:Bridge]        → Syncing login, watchlists & 30-day pass       │
│ [PORTAL:AuthSync]      → Background hydration, JWT refresh & seat check│
│ [AUTH:Heartbeat]       → Visibility-aware periodic device heartbeat    │
│ [STORAGE:CustomWl]     → Local chrome.storage.local custom watchlists  │
│ [BG:Worker]            → Background service worker & tab messaging     │
│ [POPUP:Menu]           → Extension browser bar icon menu card          │
│ [CONFIG:Master]        → Portal URL, Firebase API keys & drive config  │
│ [MANIFEST:V3]          → Version number, permissions & website rules   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Complete Element & Code Map

### Area 1: TradingView Watchlist Panel & Controls
Target File: `tools/tradingview/extension/content.js`

| Short Tag | What You See on Screen | Target Function / Section | CSS / DOM Selector | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[TV:Panel]` | Entire left sidebar panel | `injectUI()` | `#hify-tv-panel` | Panel width, background, header title, Focus Mode toggle |
| `[TV:FocusMode]` | "🎯 Focus Mode" switch | `injectUI()` | `#hify-autoclose-switch` | Automatically hides TradingView chart ads and tool popups |
| `[TV:RegionToggle]` | `[🇮🇳 India]` and `[🇺🇸 US]` buttons | `setRegion()` | `.hify-region-btn` | Switches between Indian universes (F40, E40) and US universes |
| `[TV:WatchlistSelect]`| Dropdown showing active list (e.g. `S1 (15)` or `U1 (10)`) | `renderSelect()` | `#hify-wl-select` | Displays official universes, regional custom lists (`S1`-`S4` for India, `U1`-`U4` for US), and Smart Labels |
| `[TV:ManageLabels]`   | `🏷️` Button next to dropdown | `openLabelManagerDialog()` | `#hify-btn-manage-labels` | Modal to create, rename, recolor, and delete universal labels |
| `[TV:WatchlistActions]`| 🗑️ Delete & ✏️ Rename buttons | `handleDeleteWatchlist()`, `handleRenameWatchlist()` | `#hify-btn-del-wl`, `#hify-btn-rename-wl` | Managing custom user watchlists and smart labels |
| `[TV:AddStock]`       | "Add symbol..." input box & `+ Add` button | `handleAddStock()` | `#hify-add-input`, `#hify-add-btn` | Adding tickers to custom lists or tagging with active label |
| `[TV:CapSlicers]`     | `[All 15] [Large 10] [Mid 3] [Small 2]` pills | `updateSlicerBadges()` | `.hify-slicer-btn`, `.hify-cap-badge` | Market cap segmentation filters and count chips |
| `[TV:StrategySlicers]`| `[All] [Envelope] [52WHL] [Rally 20] [SMA]` pills | `updateStrategySlicerUI()`, `isStockInStrategy()` | `.hify-strat-btn`, `.hify-strat-badge`, `#hify-strat-slicer` | Dynamic strategy filtering shrinking watchlist to open setups only |
| `[TV:LabelSlicer]`    | `[All 15] [💼 Holding 5]` pills row | `updateLabelSlicerUI()` | `#hify-label-slicer` | Filter active watchlist stocks by specific label |
| `[TV:SearchFilter]`   | "🔍 Filter stocks..." search input | `renderStockList()` | `#hify-filter-input` | Live character search filter shrinking list dynamically |
| `[TV:SortHeaders]`    | Column headers: Symbol, Last, Chg, Chg%, 52wH, 200D | `updateSortHeadersUI()`, `compareStocksBySort()` | `.hify-col-th`, `#hify-sort-select` | Sorting stocks alphabetically, by price, biggest dip, or change |
| `[TV:ChartPush]`      | Dynamic dual-pane chart auto-resize engine | `syncTradingViewChartPush()` | `.chart-page`, `#hify-chart-push-style`, `.widgetbar-tabs` | Full-height seamless docking (0px top/bottom gaps); keeps TV native tray pinned at right: 0; dynamically shrinks TV .chart-page so right price scale and candles stay 100% visible; supports live dual-pane resizing |

---

### Area 2: TradingView Stock Rows & Items
Target File: `tools/tradingview/extension/content.js`

| Short Tag | What You See on Screen | Target Function / Section | CSS / DOM Selector | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[TV:StockRow]`       | Individual stock row (6 columns) | `renderStockList()` | `.hify-stock-item` | Row layout, hover highlights, active selection border |
| `[TV:RowSymbol]`      | Ticker name + Cap tag (L/M/S) | `renderStockList()` | `.hify-cell-symbol`, `.hify-cap-tag` | Canonical ticker text, exchange prefix, and cap indicator |
| `[TV:StockLabel]`     | `💼 Holding` color badge on row | `renderStockList()` | `.hify-stock-label-badge` | Universal label badge attached to unique ticker (flows across watchlists) |
| `[TV:ScoreBadge]`     | `13/13 ⭐` or `7/13` or `⚠️` badge | `evaluateFundamentalStrategy()` | `.hify-score-badge` | Must-Have strategy compliance score and clean tooltip report (Color - M# - Actual value) |
| `[TV:RowHoverBtns]`   | 🗑️, 🔖 Bookmark & 🏷️ Label icons on hover | `renderStockList()` | `.hify-stock-actions` | Deleting stock, copying to list, or assigning global labels |
| `[TV:LabelPicker]`    | Quick floating multi-label toggle popover | `openLabelPickerPopover()` | `#hify-label-popover` | Toggles labels on/off for ticker & creates inline labels |
| `[TV:RowPrices]`      | Last price, Chg, Chg% (green/red) | `renderStockList()` | `.hify-cell-last`, `.hify-cell-chg`, `.hify-cell-chgpct` | Price format, comma separators, currency symbols |
| `[TV:RowDip]`         | `%52wH` (e.g. `-24.5%`) | `renderStockList()` | `.hify-cell-52wh` | Cap-specific drawdown percentage from 52-week peak |
| `[TV:Row200D]`        | `%200D` (e.g. `-5.2%`) | `renderStockList()` | `.hify-cell-200d` | Distance above/below 200-day moving average |
| `[TV:ChartSwitch]`    | Clicking row to switch chart | `switchSymbolInstant()` | `.hify-stock-item` click | Zero-flicker instant TradingView chart switching |
| `[TV:EmptyState]`     | "No stocks match active filters" message | `renderStockList()` | `.hify-empty-state` | Placeholder box when all stocks are filtered out |

---

### Area 3: TradingView Sliding Left Drawer
Target File: `tools/tradingview/extension/content.js`

| Short Tag | What You See on Screen | Target Function / Section | CSS / DOM Selector | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[TV:DrawerToggle]`   | "⚡ Filters & Info" toggle button | `setDrawerOpen()` / `isUserActivated()` | `#hify-btn-drawer-toggle` | Opens and closes sliding left drawer only for activated Nexus Pro emails; triggers lock overlay for unactivated users |
| `[TV:DrawerTabs]`     | 4 Tab buttons (`⚙️ Filters`, `📊 Fundamentals`, `🎯 Trade Log`, `📝 Notes`) | `switchDrawerPage()` | `#hify-drawer-tabs`, `.hify-drawer-tab` | Switching between strategy filter chips, active stock data, trade log, and notes |
| `[TV:VersionCard]`    | "HIFY Nexus Pro v1.8.1" status card | `injectUI()` | `#hify-drawer-version-card` | Extension version, build date (Nov 10, 2026), and Active / Synced status badge |
| `[TV:DrawerPage1]`    | Page 1: 11 Batch Strategy Filter Chips | `renderDrawerPage1()` | `#hify-drawer-page-1` | Container for All-Star toggle and 11 batch criteria chips |
| `[TV:AllStarChip]`    | "⭐ All-Star" master toggle | `toggleAllStarFilter()` | `.hify-chip-btn[data-filter="allStar"]` | Selects all 11 batch Must-Have criteria simultaneously |
| `[TV:StrategyChips]`  | 11 clean chips (200DMA, 52W Dip, ATH Dip, P/E, Net D/E, ROIC/ROCE, ROE, PAT, Sales Gr, PAT Gr, OPM) | `toggleFundFilter()` | `.hify-chip-btn` | 100% batch-screenable filter chips natively populated via TradingView Scanner for India & US |
| `[TV:DrawerPage2]`    | Page 2: Active Stock Fundamental Dossier | `updateDrawerActiveStock()` | `#hify-drawer-page-2` | Deep-dive metrics for the currently clicked stock |
| `[TV:TechnicalsTable]`| Must-Have Technicals Table (4 Rows) | `updateDrawerActiveStock()` | `.hify-fund-card .hify-fund-table:first-of-type` | Market Cap, Down 200 DMA, Down 52w High, Down from ATH |
| `[TV:FundamentalsTable]`| Must-Have Fundamentals Table (14 Rows) | `updateDrawerActiveStock()` | `.hify-fund-card .hify-fund-table:last-of-type` | Stock PE, 5Yrs PE, ROCE/ROIC, ROE, D/E, Net D/E, Net Debt/EBITDA, Net Debt/FCF, Interest Coverage, Public Holding, Pledge, Sales ATH, PAT ATH, OPM |
| `[TV:SolvencyMetrics]`| 3 Cash-Flow Solvency & Capital Efficiency Ratios | `updateDrawerActiveStock()` | `.hify-fund-row` | Net Debt / EBITDA, Net Debt / FCF, and Interest Coverage Ratio |
| `[TV:GoodToHaveTable]`| Good-to-Have Parameters Table (11 Rows) | `updateDrawerActiveStock()` | `.hify-fund-card:nth-of-type(2) .hify-fund-table` | 10Yrs PE, 3Yrs PE, P/B, Book Value, PEG, P/S, EV/EBITDA, FCF, Current Ratio, Div Yield, EPS |
| `[TV:DrawerPe]`       | 3Y, 5Y, 10Y Median PE & Valuation Status | `updateDrawerActiveStock()` | `.hify-fund-cell` | Historical PE multiples and undervalued/overvalued Screener pastel highlights |
| `[TV:DrawerAth]`      | ATH Drawdown & 200 DMA status | `updateDrawerActiveStock()` | `.hify-fund-cell` | Split-adjusted All-Time High price, peak drawdown %, 200 DMA distance |
| `[TV:DrawerLinks]`    | `[QoQ P&L ↗]`, `[YoY P&L ↗]`, and `[VCP PNL ↗]` direct links | `updateDrawerActiveStock()` | `.hify-dossier-meta .hify-dossier-badge` | Direct navigation to StockAnalysis (QoQ), roic.ai 15-Year Financials (`?yearRange=15`), and VCP Scanner Financials (`vcpscanner.com/stock/:ticker/financials`) / Screener.in |
| `[TV:StrategySettings]`| Dual-Market (India & US) Strategy Thresholds | `populateStrategySettingsInputs()`, `saveStrategySettingsIn()`, `saveStrategySettingsUs()` | `#hify-strategy-settings`, `#hify-settings-panel-in`, `#hify-settings-panel-us` | Dedicated India (NSE) and US Market configuration tabs for custom PE, ROCE, ROE, D/E, Cap-tiered Drawdowns, and PAT benchmarks |
| `[TV:DrawerPage3]`    | Page 3: Trade Decision & Position Sizing (WIP) | HTML template in `injectUI()` | `#hify-drawer-page-3` | Planned Entry Price, Stop Loss / Invalidation, Risk per Trade %, Target 1 & R:R Ratio |
| `[TV:DrawerPage4]`    | Page 4: Date-Wise Stock Notes & Thesis (Active) | `renderDrawerNotes()`, `handleAddStockNote()`, `handleDeleteStockNote()` | `#hify-drawer-page-4` | Date-wise technical thesis timeline, Quick Add Note textarea, Google Drive AppData Cloud Sync |

---

### Area 4: Single-Seat Enforcement & Multi-Device Protection
Target Files: `content.js`, `background.js`

| Short Tag | What You See on Screen | Target Function / Section | CSS / DOM Selector | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[AUTH:SeatModal]`    | "Active On Another Computer" modal | `showDisplacedSeatModal()`, `hideDisplacedSeatModal()` | `#hify-displaced-seat-modal` | Anti-thrashing displacement modal with 10s cooldown timer and manual "Reclaim This Computer" action |
| `[AUTH:Heartbeat]`    | Background seat verification | `background.js` (`HEARTBEAT_CHECK`, `CLAIM_DEVICE_SEAT`) | `content.js:setInterval`, `focus`, `visibilitychange` | Visibility-aware 5-minute background heartbeat and immediate tab-focus seat verification |
| `[PORTAL:Overlay]`    | "Nexus Pro Required" or "30-Day Pass Ready" | `showLockOverlay()` | `#hify-lock-overlay` | Subscription lock screen shown when user is logged out or unlinked |

---

### Area 5: US Financials P&L Highlighter (QoQ & YoY)
Target File: `tools/tradingview/extension/us_financials_content.js`

| Short Tag | What You See on Screen | Target Function / Section | Target Platforms | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[SA:QoQTable]`       | Quarterly Income Statement table | `processFinancialTable()` | `stockanalysis.com/stocks/*/financials/` | Highlighting QoQ revenue, gross profit, opex %, and net income |
| `[SA:FullWidth]`      | Native toolbar "Full Width" button & 100% table layout | `applyFullWidthLayout()`, `unlockStockAnalysisFullWidthButtons()` | `stockanalysis.com` | Unlocks Pro-gated full width lock, neutralizes paywall redirect, expands table across viewport |
| `[ROIC:YoYTable]`     | Annual Income Statement table | `processFinancialTable()` | `roic.ai/quote/*/financials` | Highlighting YoY multi-year expansion, ATH peak (dark green) |
| `[ROIC:SplitTable]`   | Frozen left metric names + scrollable grid | `scanAndHighlightAll()` | `roic.ai` | Linking split-table row names to numeric columns |
| `[US:Colors]`         | Green, Red, Yellow background colors | `COLORS` palette | `stockanalysis.com` & `roic.ai` | Pastels: `#d1ffd1` (green), `#28a745` (ATH), `#ffcccc` (red) |
| `[US:Parser]`         | Money amounts ($130B, 60M, 416,161) | `parseNum()` | `stockanalysis.com` & `roic.ai` | Multi-currency ($, €, £, ₹), negative parentheses, scale units |
| `[US:PeriodScore]`    | Period headers (2025, FY25, Q3 2026, TTM) | `parsePeriodScore()` | `stockanalysis.com` & `roic.ai` | Chronological sort to accurately identify prior quarter/year |
| `[US:StatusPill]`     | Bottom-right floating "HIFY US P&L Pro" pill | `injectToggleToolbar()` | `#hify-us-pill` | Floating toggle to turn highlighters ON/OFF on the fly |

---

### Area 6: StockResearch.app Valuation Enhancer (3Y & 10Y Median P/E)
Target File: `tools/tradingview/extension/stockresearch_content.js`

| Short Tag | What You See on Screen | Target Function / Section | Target Platforms | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[SR:MetricGrid]`     | Metric summary `<dl>` grid | `injectMetrics()` | `stockresearch.app/stocks/*` | Injects 3-Year Median P/E, 3-Year Low to High, and 10-Year Low to High with HIFY badge |
| `[SR:StatsCalc]`      | In-memory parser for history deltas | `calculateStats()` | `stockresearch.app/stocks/*` | Reconstructs unrounded weekly historical P/E series from Next.js stream payload |
| `[SR:Pill]`           | Floating status badge bottom-right | `injectFloatingPill()` | `stockresearch.app/stocks/*` | Indicates HIFY Valuation Pro is active on StockResearch |

---

### Area 7: VCP Scanner Visualizer & Pro Highlighter
Target File: `tools/tradingview/extension/vcpscanner_content.js`

| Short Tag | What You See on Screen | Target Function / Section | Target Platforms | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[VCP:Toolbar]`       | Sticky top action bar with TV button & tabs | `injectToolbar()` | `vcpscanner.com/stock/*` | TradingView 1-Click Launch, ON/OFF toggle switch, quick jump nav pills |
| `[VCP:SplitTable]`    | Financial table rows & values | `processFinancialTable()` | `vcpscanner.com/stock/*/financials*`, `.../balance-sheet*` | Chronology-aware YoY/QoQ highlighting, margins, expense ratios, ATH peaks, Net Cash |
| `[VCP:OverviewBadges]`| Overview Piotroski, ROIC, Beat Rate pills | `processOverviewPage()` | `vcpscanner.com/stock/*` | Visual badges for Piotroski score (7-9 green, <=4 red), ROIC/ROE, Beat Rates |
| `[VCP:DataBridge]`    | Fundamental extraction bridge | `extractFundamentalData()` | `vcpscanner.com/stock/*` | Extracts metrics into HIFY fundamental filter cache (strictly excluding P/E) |

---

### Area 8: Screener.in Visualizer (Indian Stocks)
Target File: `tools/tradingview/extension/screener_content.js`

| Short Tag | What You See on Screen | Target Function / Section | Target Platform | What It Controls |
| :--- | :--- | :--- | :--- | :--- |
| `[SCREENER:Visualizer]`| Injected financial visualizer section | `initScreenerVisualizer()` | `screener.in/company/*` | Main injected box above standard company financial tables |
| `[SCREENER:Radar]`    | Radar chart (conviction booster balance) | `renderRadarChart()` | `#hify-screener-radar` | Multi-axis visualizer for profitability, growth, debt, solvency |
| `[SCREENER:TrendBars]`| Quarterly Sales & PAT trend bar charts | `renderTrendBars()` | `#hify-screener-trends` | 8-quarter visual bar charts with color-coded QoQ growth |
| `[SCREENER:Metrics]`  | Metric cards (PE, Median PE, ROCE, D/E) | `renderMetricCards()` | `.hify-screener-card` | Key financial ratio summary cards with HIFY benchmark tags |

---

### Area 9: Google Drive Cloud Sync & Data Envelopes
Target Files: `background.js`, `config.js`, `popup.html`, `popup.js`

| Short Tag | What You See / System Boundary | Target Function / File | What It Controls |
| :--- | :--- | :--- | :--- |
| `[SYNC:Drive]`        | Google Drive `appDataFolder` Cloud Sync Engine | `background.js` (`syncGoogleDriveData`, `_executeDriveSyncInternal`, `getValidDriveAccessToken`) | Chrome Identity OAuth2 (`https://www.googleapis.com/auth/drive.appdata`), hidden folder query, exponential backoff, ETag precondition checks |
| `[SYNC:Envelope]`     | Master JSON cloud schema (`hify_user_cloud_sync_v2`) | `config.js` (`mergeWatchlistEnvelopes`, `convertLegacyWatchlistsToRecords`) | CRDT / Tombstone-aware Last-Write-Wins (LWW) conflict resolution across devices; persists watchlist items and per-stock notes |
| `[SYNC:PopupPill]`    | Extension popup Cloud Sync Pill | `popup.html` (`.sync-card`, `#drive_sync_text`, `#sync_now_btn`), `popup.js` (`updateDriveSyncUI`) | Live sync status badge ("Cloud Sync: Synced (Xm ago)"), manual "Sync Now" button, OAuth prompt |
| `[SYNC:Alarm]`        | Periodic Background Sync Alarm | `background.js` (`chrome.alarms.create('hify_drive_sync')`) | Automatic 30-minute background sync timer across browser sessions |
| `[STORAGE:CustomWl]`  | Persistence of custom watchlists | `content.js` (`saveCustomWatchlists()`) | Local browser storage (`chrome.storage.local`) keeping custom watchlists safe and scheduling `SYNC_DRIVE_NOW` |

---

### Area 10: Portal Bridge, Configuration & Manifest
Target Files: `hify_bridge.js`, `config.js`, `manifest.json`, `popup.js`

| Short Tag | What You See / System Boundary | Target Function / File | What It Controls |
| :--- | :--- | :--- | :--- |
| `[PORTAL:Bridge]`     | Syncing watchlists to `happy-investing.in` | `hify_bridge.js` | Bidirectional cross-origin message sync between web app and extension |
| `[PORTAL:AuthSync]`   | Login detection & 30-day free pass | `content.js` (`performServerHydration()`) | Validating user subscription, JWT tokens, and trial entitlement |
| `[CONFIG:Master]`     | Master Environment URL & API Keys | `config.js` (`HIFY_PORTAL_URL`, `FIREBASE_API_KEYS`) | Single source of truth switching between `dev`, `qa`, and `www.happy-investing.in` |
| `[MANIFEST:V3]`       | Manifest V3 metadata & permissions | `manifest.json` (`"permissions"`, `"host_permissions"`, `"content_scripts"`) | Script matches, identity, alarms, storage, tabs permissions |
| `[BG:Worker]`         | Extension background service worker | `background.js` | Tab communication, extension lifecycle, autonomous STS refresh, alarms |
| `[POPUP:Menu]`        | Extension browser toolbar popup | `popup.html`, `popup.js` | Account status card, seat displacement alerts, portal shortcuts, Cloud Sync pill |

---

## 3. Example Prompt Recipes (How to Request Changes)

When you want a change, use this simple format in your prompt:

### Example 1: Expanding Google Drive Cloud Sync
> **Prompt:**  
> "On `[SYNC:Envelope]`, expand `mergeWatchlistEnvelopes` to support a top-level `trades` array for the Trading Journal."  
> *(The AI will immediately go to `config.js:mergeWatchlistEnvelopes` and add trades CRDT LWW merging).*

### Example 2: Activating Stock Notes in Drawer Page 4
> **Prompt:**  
> "On `[TV:DrawerPage4]`, replace the WIP mock timeline with dynamic date-wise notes saved to `chrome.storage.local` and trigger `[SYNC:Drive]`."  
> *(The AI will target `#hify-drawer-page-4` in `content.js` and connect it to the storage & sync pipelines).*

### Example 3: Changing a TradingView visual element
> **Prompt:**  
> "On `[TV:StockRow]`, change the 52-week dip text color to amber if the fall is between -10% and -20%."  
> *(The AI will immediately go to `content.js:renderStockList` line ~4698 and update `dipCls`).*

### Example 4: Modifying financial highlighting on roic.ai
> **Prompt:**  
> "On `[ROIC:YoYTable]`, make the All-Time High peak year background dark gold instead of dark green."  
> *(The AI will immediately go to `us_financials_content.js:processFinancialTable` and update `COLORS.darkGreen`).*

### Example 5: Changing a strategy filter condition
> **Prompt:**  
> "On `[TV:StrategyChips]`, change the threshold for M-04 (Low Debt) from D/E <= 0.5 to D/E <= 0.3."  
> *(The AI will immediately go to `content.js:evaluateFundamentalStrategy` under M-04).*
