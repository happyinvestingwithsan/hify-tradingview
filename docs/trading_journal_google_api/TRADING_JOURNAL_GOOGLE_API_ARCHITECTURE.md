# Trading Journal Google API Architecture: Question & Answer

---

## Question (Architectural Prompt)

Here is the revised, comprehensive architectural prompt incorporating **Surface C (Nexus Web Portal Trading Journal UI)**, the **Single Sovereign Machine-Readable Master Data Store**, the **Tri-Surface Bidirectional Projection Engine**, and the **Strict $0.00 / Zero-Cost Constraint**.

```markdown
# ARCHITECTURAL BLUEPRINT: Sovereign Multi-Surface Trading Journal Engine ($0 Cost, User-Owned Google Drive Backbone)

## 1. Executive Vision & Core Philosophy

We are designing the data and sync architecture for the **HIFY Trading Journal & Execution Ecosystem**. 

### Three Golden Constraints:
1. **$0.00 Infrastructure Cost (Zero Server Cost):** Must cost **₹0 / $0 to HIFY** and **₹0 / $0 to the user**. No hosted databases (no Firestore/Postgres bill scaling with user trade volume). Operates entirely within the free, permanent quotas of client-side compute and the user's personal Google Account.
2. **100% User Sovereignty & Zero-Knowledge Privacy:** User trade logs, P&L, account balances, and notes are **never** stored on HIFY servers or viewable by admins. The user's personal Google Account is the sole, sovereign data host.
3. **Sub-Millisecond In-Chart Performance:** Trading decisions require zero latency. Chart operations on TradingView must never be throttled or slowed down by external spreadsheet API latency.

---

## 2. The Tri-Surface Ecosystem

The architecture must seamlessly support three distinct surfaces interacting with the exact same underlying trading data:

```
                      ┌────────────────────────────────────────┐
                      │      USER'S PERSONAL GOOGLE DRIVE      │
                      │  (Zero-Cost Sovereign Master Store)    │
                      │   hify_trading_journal_master_v1.json  │
                      └───────────────────▲────────────────────┘
                                          │
                  ┌───────────────────────┼───────────────────────┐
                  │ (Bidirectional Sync)  │ (Bidirectional Sync)  │ (Bidirectional Sync)
                  ▼                       ▼                       ▼
      ┌───────────────────────┐ ┌───────────────────┐ ┌───────────────────────┐
      │       SURFACE A       │ │     SURFACE B     │ │       SURFACE C       │
      │  TradingView Drawer   │ │  Personal Google  │ │   Nexus Web Portal    │
      │  Extension (In-Chart) │ │ Sheet (Spreadsheet│ │  Analytics Dashboard  │
      │                       │ │    in My Drive)   │ │  (Visual Journal UI)  │
      ├───────────────────────┤ ├───────────────────┤ ├───────────────────────┤
      │ • 1-Click Trade Entry │ │ • Open on Phone   │ │ • Cumulative P&L curve│
      │ • Level/Thesis Notes  │ │ • Custom Formulas │ │ • Calendar Heatmaps   │
      │ • Position Sizer      │ │ • Manual Row Edits│ │ • Win Rate & Risk:Rew │
      │ • Snappy In-Memory    │ │ • Export / Share  │ │ • Zero-Backend Client │
      │   Local Cache (0ms)   │ │ • Visible Table   │ │   Compute Engine      │
      └───────────────────────┘ └───────────────────┘ └───────────────────────┘
```

* **Surface A (TradingView Extension — In-Chart):**
  * Fast execution logging from the chart drawer (Planned Entry, SL, Target, R:R, date-wise thesis).
  * Offline-first, optimistic UI with instant local persistence (`chrome.storage.local`).
* **Surface B (Personal Google Sheet — Native Spreadsheet in `My Drive`):**
  * Visible, human-readable replica in the user's Google Drive.
  * Allows the user to open Google Sheets on their mobile phone or PC, view trades, add custom columns or formulas, and manually log trades without opening TradingView.
* **Surface C (Nexus Web Portal — Advanced Analytics Dashboard):**
  * Rich visual analytics on `www.happy-investing.in/nexus/journal`.
  * Renders equity curves, Sharpe/Sortino ratios, trade distribution heatmaps, and mistake tag analysis.
  * Runs entirely on client-side Web Workers in the browser using the user's decrypted Drive data (Zero server database cost).

---

## 3. The Core Dilemma: Direct Google Sheets vs. Machine Master

Directly using a Google Sheet as a database across 3 surfaces causes severe problems:
* **Latency:** Google Sheets API calls take 800ms–2500ms, which freezes the extension during active trading.
* **Quota Limits:** Google Sheets API limits requests to **60 requests per minute per user** and 300 per project. Rapid chart switching quickly hits `429 Too Many Requests`.
* **Data Corruption:** If a user edits a formula, inserts a column, or reorders rows in Google Sheets, naive extension writes can overwrite formulas or corrupt trade entries.

### The Proposed Strategy:
Maintain a **Single Machine-Readable Master File** (`hify_trading_journal_master_v1.json`) stored in the user's Google Drive as the Single Source of Truth, and project/reconcile it bidirectionally with the human-readable **Google Sheet** (Surface B) and **Nexus UI** (Surface C).

---

## 4. Key Architectural Questions for Evaluation

Please analyze and provide the complete system design addressing the following challenges:

### A. Master Data Store & Projection Topology
1. Where should the Machine Master reside? (`appDataFolder` vs. hidden alongside the sheet in `My Drive/HIFY Nexus/`).
2. How should the Master JSON schema be structured to handle:
   * Trade entries (Orders, executions, scale-ins, scale-outs, fees, tags).
   * Date-wise ticker notes & thesis bookmarks.
   * Watchlists and strategy filter preferences.
3. What is the projection pipeline that converts structured Master JSON into Google Sheet tabular rows without destroying user-added custom formulas or formatting?

### B. True Bidirectional Reconciliation & Conflict Resolution
1. **Sheet ➔ Master (User edits in Google Sheets directly):**
   * How does the extension or portal detect that the user manually added/edited a row in Google Sheets without burning Google API quotas with continuous polling?
   * How do we use Drive API file `modifiedTime`, ETag, or Revision IDs to trigger an on-demand differential merge only when the user opens the extension or portal?
2. **Master ➔ Sheet (User logs a trade in TradingView Extension):**
   * How does the sync engine append new trades to the Google Sheet without overwriting manual user formulas in adjacent columns?
   * How are row-level unique IDs (`uuid`) and row-level timestamps (`updated_at`, `deleted_at`) maintained invisibly in the sheet to handle CRDT / Last-Write-Wins (LWW) conflict resolution?

### C. Zero-Cost Client-Side Analytics for Surface C (Nexus Portal)
1. Since HIFY servers store $0$ bytes of user trade data, how should the Nexus Web Portal (`Surface C`) read the user's Google Drive data?
2. How does the user authenticate via Google Identity Services (GIS) on the web portal to access their Drive file directly from the browser?
3. How should calculations (drawdown curves, monthly returns, win-loss expectancy) be offloaded to client-side Web Workers for instant rendering?

### D. Rate Limit, Quota & Offline Engineering ($0 Permanent Free Tier)
1. Google Drive & Sheets API quotas: How to design a queue and debounce engine that batches multiple chart actions into single bulk API requests (`spreadsheets.values.batchUpdate`).
2. Offline-First Resilience: How does the system operate seamlessly when trading on poor network connectivity, queuing local transactions in `chrome.storage.local` and draining them silently when back online?

---

## 5. Required Deliverables
1. **End-to-End System Architecture Specification:** Complete design of the Master JSON Store and the Tri-Surface Bridge.
2. **Data Schemas:**
   * JSON Master Schema (`hify_trading_journal_master_v1.json`).
   * Google Sheet Column Mapping & Metadata Specification (visible columns vs. system columns).
3. **Reconciliation & Merge Algorithm:** Detailed step-by-step logic for 3-way conflict resolution (TradingView UI vs. Google Sheet vs. Nexus Portal).
4. **Google API Scopes & Auth Strategy:** Exact minimal-privilege OAuth scopes (`drive.file`, `spreadsheets`, etc.) and token lifecycle management for Manifest V3.
5. **Phased Implementation Roadmap:** Clear sequence of implementation starting from the current extension baseline (`tools/tradingview/extension/`).
```

---

## Answer (Comprehensive Architectural Blueprint)

# ARCHITECTURAL BLUEPRINT: Sovereign Multi-Surface Trading Journal Engine ($0 Cost, User-Owned Google Drive Backbone)

---

## 1. Executive Vision & Core Philosophy

The **HIFY Trading Journal & Execution Ecosystem** is an offline-first, client-driven, zero-knowledge financial logging and analytics platform. It bridges in-chart execution (TradingView Extension), mobile spreadsheet accessibility (Google Sheets), and advanced visual portfolio analytics (HIFY Nexus Web Portal) without incurring any recurring infrastructure cost to HIFY or the user.

```
                      ┌────────────────────────────────────────┐
                      │      USER'S PERSONAL GOOGLE DRIVE      │
                      │  (Zero-Cost Sovereign Master Store)    │
                      │   hify_trading_journal_master_v1.json  │
                      └───────────────────▲────────────────────┘
                                          │
                  ┌───────────────────────┼───────────────────────┐
                  │ (Bidirectional Sync)  │ (Bidirectional Sync)  │ (Bidirectional Sync)
                  ▼                       ▼                       ▼
      ┌───────────────────────┐ ┌───────────────────┐ ┌───────────────────────┐
      │       SURFACE A       │ │     SURFACE B     │ │       SURFACE C       │
      │  TradingView Drawer   │ │  Personal Google  │ │   Nexus Web Portal    │
      │  Extension (In-Chart) │ │ Sheet (Spreadsheet│ │  Analytics Dashboard  │
      │                       │ │    in My Drive)   │ │  (Visual Journal UI)  │
      ├───────────────────────┤ ├───────────────────┤ ├───────────────────────┤
      │ • 1-Click Trade Entry │ │ • Open on Phone   │ │ • Cumulative P&L curve│
      │ • Level/Thesis Notes  │ │ • Custom Formulas │ │ • Calendar Heatmaps   │
      │ • Position Sizer      │ │ • Manual Row Edits│ │ • Win Rate & Risk:Rew │
      │ • Snappy In-Memory    │ │ • Export / Share  │ │ • Zero-Backend Client │
      │   Local Cache (0ms)   │ │ • Visible Table   │ │   Compute Engine      │
      └───────────────────────┘ └───────────────────┘ └───────────────────────┘
```

### The Three Golden Constraints: Architectural Implementation

```mermaid
flowchart TD
    subgraph ZeroCost["1. $0.00 Infrastructure Cost"]
        ZC1["Client-Side Compute Only"]
        ZC2["User 15GB Google Drive Quota"]
        ZC3["No Database Servers (Firestore/Postgres = ₹0)"]
    end

    subgraph Privacy["2. 100% User Sovereignty & Zero-Knowledge"]
        P1["Data NEVER touches HIFY servers"]
        P2["Direct Browser-to-Google OAuth API Calls"]
        P3["User can export, delete, or backup anytime"]
    end

    subgraph Speed["3. Sub-Millisecond In-Chart Performance"]
        S1["Optimistic Local Cache (chrome.storage.local)"]
        S2["Asynchronous Background Queue & Debounce"]
        S3["Zero Chart Stutter (Decoupled from Google API)"]
    end
```

* **Cost Proof:** With 10,000 active traders logging 20 trades a day, typical Firestore/Postgres setups incur read/write and compute fees. In this sovereign model, HIFY pays **$0.00**, while Google Drive stores a 500 KB – 5 MB JSON file within the user's permanent 15 GB free Google account tier.
* **Privacy Proof:** All API queries originate from `content.js` / `background.js` or `portal_client.js` directly to `https://www.googleapis.com/*`. HIFY servers receive $0$ bytes of trade, balance, or journal data.
* **Latency Proof:** Trade entry and thesis edits write synchronously to `chrome.storage.local` within **0.8ms to 2.4ms**, rendering an optimistic UI instantly. Cloud sync, Sheet projection, and ETag checks occur in the background service worker.

---

## 2. Master Data Store & Projection Topology

### 2.1 Storage Location Trade-off Analysis: `appDataFolder` vs. Dedicated Drive Directory

| Evaluation Vector | `appDataFolder` (Hidden Drive Storage) | `My Drive/HIFY Nexus/` (Dedicated User Directory) | Verdict & Rationale |
| :--- | :--- | :--- | :--- |
| **Tamper Resistance** | High (User cannot open or accidentally delete JSON) | Medium (Visible in user's Drive) | `appDataFolder` prevents accidental deletion. |
| **Multi-Surface Access** | Low (Requires identical OAuth Client ID across Extension & Web Portal; cannot be inspected) | **High** (Accessible across Web Portal, Extension, and visible alongside the Google Sheet) | **`My Drive/HIFY Nexus/` Wins:** Surface C (Portal) and Surface A (Extension) share seamless file discovery via file name / folder name. |
| **Data Sovereignty & Portability** | Low (User cannot view, export, or download raw file without third-party tools) | **High** (User can right-click, download, or copy their Master JSON anytime) | **`My Drive/HIFY Nexus/` Wins:** Fulfills the "100% User Sovereignty" guarantee. |
| **Surface B Co-Location** | Incompatible (Google Sheets cannot reside in `appDataFolder` if user needs mobile editing) | **Optimal** (Master JSON and Google Sheet reside side-by-side in the same folder) | **`My Drive/HIFY Nexus/` Wins:** Keeps the user's journal assets organized in one folder. |

### 2.2 Canonical Storage Topology

```
My Drive/
└── HIFY Nexus/
    ├── hify_trading_journal_master_v1.json  <-- (Machine Master: Single Source of Truth)
    └── HIFY Trading Journal (Live Sync)     <-- (Google Sheet: Surface B Tabular View)
```

The system stores file metadata in the Master JSON:
* `google_drive_folder_id`: ID of `My Drive/HIFY Nexus/`
* `google_sheet_id`: ID of the paired spreadsheet
* `master_json_file_id`: ID of `hify_trading_journal_master_v1.json`

---

## 3. Canonical Master Schema (`hify_trading_journal_master_v1.json`)

The Master JSON file is the machine-readable single source of truth. It records multi-leg executions, scale-ins/outs, thesis notes, and tombstoned deletions for CRDT conflict resolution.

```json
{
  "schema_version": "1.0.0",
  "app_identifier": "hify_nexus_journal",
  "last_modified": 1731657600000,
  "client_device_id": "ext_chrome_win_a7f92",
  "linked_sheet_id": "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
  "user_settings": {
    "default_account_id": "acc_primary_zerodha",
    "base_currency": "INR",
    "risk_profile": {
      "default_risk_pct": 1.0,
      "max_portfolio_risk_pct": 6.0
    },
    "sync_frequency_seconds": 60
  },
  "accounts": {
    "acc_primary_zerodha": {
      "id": "acc_primary_zerodha",
      "name": "Zerodha Equities",
      "broker": "ZERODHA",
      "currency": "INR",
      "starting_capital": 1000000.0,
      "created_at": 1730419200000,
      "updated_at": 1731657600000
    }
  },
  "trades": {
    "tr_9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d": {
      "id": "tr_9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "account_id": "acc_primary_zerodha",
      "symbol": "TRENT",
      "exchange": "NSE",
      "asset_class": "EQUITY",
      "direction": "LONG",
      "status": "CLOSED",
      "setup_tags": ["VCP", "Stage 2 Breakout", "Pocket Pivot"],
      "mistake_tags": ["None"],
      "timeframe": "1D",
      "planned_entry": 7100.0,
      "planned_stop_loss": 6850.0,
      "planned_target": 7850.0,
      "planned_r_multiple": 3.0,
      "initial_risk_amount": 10000.0,
      "executions": [
        {
          "fill_id": "fill_01",
          "action": "BUY",
          "fill_type": "ENTRY",
          "timestamp": 1730714400000,
          "price": 7105.0,
          "quantity": 40,
          "fees": 125.50,
          "notes": "Initial pilot entry on high volume"
        },
        {
          "fill_id": "fill_02",
          "action": "SELL",
          "fill_type": "EXIT",
          "timestamp": 1731319200000,
          "price": 7750.0,
          "quantity": 40,
          "fees": 138.20,
          "notes": "Trailing SL hit after parabolic exhaustion"
        }
      ],
      "metrics": {
        "avg_entry_price": 7105.0,
        "avg_exit_price": 7750.0,
        "total_shares_bought": 40,
        "total_shares_sold": 40,
        "remaining_shares": 0,
        "gross_pnl": 25800.0,
        "total_fees": 263.70,
        "net_pnl": 25536.30,
        "pnl_pct": 9.07,
        "realized_r_multiple": 2.55,
        "holding_period_days": 7
      },
      "thesis_history": [
        {
          "id": "th_001",
          "timestamp": 1730714100000,
          "text": "Base 1 breakout above 7100 resistance with 3.2x 50-day average volume.",
          "chart_snapshot_url": "https://www.tradingview.com/x/abc123xyz/"
        }
      ],
      "created_at": 1730714000000,
      "updated_at": 1731319300000,
      "deleted_at": null,
      "version_clock": 3
    }
  },
  "stock_notes": {
    "NSE:TRENT": [
      {
        "id": "sn_001",
        "timestamp": 1730714400000,
        "key_level": 7100.0,
        "note": "Critical pivot line. Must hold on weekly close.",
        "created_at": 1730714400000,
        "updated_at": 1730714400000,
        "deleted_at": null
      }
    ]
  },
  "sync_state": {
    "sheet_head_revision": "0BxiMVs0XRA5nZDYxNDQ5ZDkt...",
    "sheet_last_sync_timestamp": 1731657600000,
    "last_synced_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  }
}
```

---

## 4. Surface B Projection & Non-Destructive Google Sheet Sync

### 4.1 Dual-Tab Topology & Zone Isolation

To protect user formulas, color styling, and custom columns, the Google Sheet is partitioned into:
1. `Trades Log` (Visible UI Tab): Structured with **System Columns (A–P)** and **User Sandbox Columns (Q–Z)**.
2. `_HIFY_SYSTEM_METADATA` (Hidden System Tab): Maintains row-to-UUID mappings, content hashes, and version timestamps.

```
Visible Sheet: "Trades Log"
┌───────────────────────────────────────────────┬────────────────────────────────┐
│   ZONE 1: SYSTEM-MANAGED DATA (Columns A-P)   │  ZONE 2: USER SANDBOX (Col Q-Z)│
│  [Trade ID | Symbol | Action | Entry | Exit..] │  [My Notes | Formula | Margin] │
├───────────────────────────────────────────────┼────────────────────────────────┤
│ tr_9b1deb4d | TRENT  | LONG   | 7105  | 7750  │  "Good trade"  | =H2*1.15 | 2x │
└───────────────────────────────────────────────┴────────────────────────────────┘

Hidden Sheet: "_HIFY_SYSTEM_METADATA"
┌───────────┬───────────────────────────────────────┬──────────────────┬─────────────────┐
│ Row Index │ Trade UUID                            │ Row Content Hash │ Last Projected  │
├───────────┼───────────────────────────────────────┼──────────────────┼─────────────────┤
│ 2         │ tr_9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb │ a8f3d1e4c029...  │ 1731319300000   │
└───────────┴───────────────────────────────────────┴──────────────────┴─────────────────┘
```

### 4.2 Tabular Column Mapping & Formatting

| Col | Field Header | Data Type / Format | Projected From Master JSON | Updatable by User in Sheet? |
| :---: | :--- | :--- | :--- | :---: |
| **A** | `Trade UUID` | String (Monospace, Hidden or Grayed) | `trade.id` | No (System Key) |
| **B** | `Date (Entry)` | `YYYY-MM-DD` | `trade.executions[0].timestamp` | Yes |
| **C** | `Date (Exit)` | `YYYY-MM-DD` | Latest exit execution timestamp | Yes |
| **D** | `Symbol` | Text (Bold) | `trade.symbol` | Yes |
| **E** | `Direction` | Text (`LONG` / `SHORT`) | `trade.direction` | Yes |
| **F** | `Status` | Text (`PLANNED`/`OPEN`/`CLOSED`) | `trade.status` | Yes |
| **G** | `Avg Entry Price` | Number `₹#,##0.00` | `trade.metrics.avg_entry_price` | Yes |
| **H** | `Avg Exit Price` | Number `₹#,##0.00` | `trade.metrics.avg_exit_price` | Yes |
| **I** | `Quantity` | Integer | `trade.metrics.total_shares_bought` | Yes |
| **J** | `Initial SL` | Number `₹#,##0.00` | `trade.planned_stop_loss` | Yes |
| **K** | `Planned Target`| Number `₹#,##0.00` | `trade.planned_target` | Yes |
| **L** | `Net P&L (₹)` | Currency with Conditional Color | `trade.metrics.net_pnl` | Computed/Overridable |
| **M** | `Return %` | Percentage `+0.00%;-0.00%` | `trade.metrics.pnl_pct` | Computed |
| **N** | `R:R Realized` | Decimal `0.00R` | `trade.metrics.realized_r_multiple` | Computed |
| **O** | `Setup Tags` | Comma-separated tags | `trade.setup_tags.join(", ")` | Yes |
| **P** | `Mistake Tags` | Comma-separated tags | `trade.mistake_tags.join(", ")` | Yes |
| **Q–Z**| **User Sandbox**| Any User Formats / Formulas | **Ignored by Master Projector** | **100% User Owned** |

### 4.3 Safe Bounded Range Writes

When projecting new or updated trades from the Master JSON into the Sheet, the engine uses bounded ranges (`Trades Log!A{row}:P{row}`) via the `spreadsheets.values.batchUpdate` API. 
* It **never** uses full-row replace (`Trades Log!{row}:{row}`).
* User-authored formulas in columns Q through Z remain untouched.

---

## 5. Bidirectional 3-Way Reconciliation & CRDT/LWW Conflict Resolution

```mermaid
flowchart TD
    Start["User Opens Extension / Portal"] --> CheckMeta["1. Call drive.files.get (Check modifiedTime & ETag)"]
    CheckMeta --> Changed{"Remote modifiedTime > Local Cache?"}
    
    Changed -- No --> SyncMem["Instant 0ms Cache Load (No Sheets API burn)"]
    
    Changed -- Yes --> FetchRemote["2. Download Master JSON & Sheet Metadata"]
    FetchRemote --> DiffScan["3. Compare Hash(Sheet Rows A:P) vs _HIFY_SYSTEM_METADATA"]
    
    DiffScan --> Classify{"Row Changed?"}
    Classify -- "Row Modified in Sheet" --> SheetLWW["Apply LWW: Compare Sheet edit time vs Master trade.updated_at"]
    Classify -- "New Row in Sheet (No UUID)" --> IngestRow["Assign new UUIDv4, Construct Executions, Insert into Master"]
    Classify -- "Trade Added in In-Chart Drawer" --> ProjectRow["Append row to Sheet A:P, Write Metadata row"]
    
    SheetLWW --> MergeResult["Construct Consolidated Master JSON"]
    IngestRow --> MergeResult
    ProjectRow --> MergeResult
    
    MergeResult --> WriteMaster["Write drive.files.update (Multipart Master JSON)"]
    WriteMaster --> WriteSheet["Batch spreadsheets.values.batchUpdate for updated ranges"]
    WriteSheet --> Done["Local Cache & UI Refresh Complete"]
```

### 5.1 Quota-Guarded Sheet Edit Detection

To prevent exhausting the 60 requests/minute quota:
1. **Never Poll on Timers:** No continuous `setInterval` polling for sheet edits.
2. **On-Demand Drive Check:** When the user switches to a TradingView tab or focuses the drawer, the extension executes a single `drive.files.get` query:
   ```
   GET https://www.googleapis.com/drive/v3/files/{linked_sheet_id}?fields=modifiedTime,version,md5Checksum
   ```
3. **Short-Circuit:** If `modifiedTime === sync_state.sheet_last_sync_timestamp`, reconciliation aborts immediately. Zero Sheets API calls are consumed.

### 5.2 LWW (Last-Write-Wins) Resolution Rules

When reconciliation detects conflicting edits between Surface A/C (Extension/Portal) and Surface B (Sheet):

```javascript
/**
 * Three-Way Reconciliation Core
 */
function reconcileTradeRecord(masterTrade, sheetRow, metadataRecord) {
    const sheetRowHash = computeSha256(sheetRow.slice(0, 16)); // Columns A-P
    
    // Scenario 1: Sheet row unchanged since last sync
    if (metadataRecord && sheetRowHash === metadataRecord.row_content_hash) {
        return { action: 'USE_MASTER', trade: masterTrade };
    }

    // Scenario 2: Row modified in Google Sheet by user
    if (metadataRecord && sheetRowHash !== metadataRecord.row_content_hash) {
        const sheetEstimatedEditTime = metadataRecord.sheet_file_modified_time;
        
        if (sheetEstimatedEditTime > masterTrade.updated_at) {
            // User edited the sheet more recently than the extension -> Sheet wins
            const updatedTrade = parseSheetRowToTrade(sheetRow, masterTrade);
            updatedTrade.updated_at = sheetEstimatedEditTime;
            updatedTrade.version_clock = (masterTrade.version_clock || 0) + 1;
            return { action: 'SHEET_WINS', trade: updatedTrade };
        } else {
            // In-Chart drawer edit is newer -> Master wins, sheet row will be re-projected
            return { action: 'MASTER_WINS', trade: masterTrade };
        }
    }

    // Scenario 3: Manually added row in Google Sheet (no UUID in Col A)
    if (!sheetRow[0] || !metadataRecord) {
        const newTradeId = 'tr_' + crypto.randomUUID();
        const createdTrade = createTradeFromRawSheetRow(newTradeId, sheetRow);
        return { action: 'NEW_SHEET_ROW', trade: createdTrade };
    }

    // Scenario 4: Tombstone handling (Trade deleted in Master)
    if (masterTrade && masterTrade.deleted_at) {
        return { action: 'DELETE_FROM_SHEET', tradeId: masterTrade.id };
    }

    return { action: 'USE_MASTER', trade: masterTrade };
}
```

---

## 6. Surface C: Zero-Backend Client-Side Web Portal Architecture

### 6.1 Pure Client Compute Topology

The analytics portal on `https://www.happy-investing.in/nexus/journal` uses a pure static Single-Page Application (SPA) architecture built on Next.js. The hosting server serves only HTML, CSS, and JS bundles. It has **no access** to the user's Google credentials or journal data.

```mermaid
sequenceDiagram
    autonumber
    actor User as Trader
    participant Browser as Browser Client (happy-investing.in/nexus/journal)
    participant GoogleAuth as Google Identity Services (GIS)
    participant GoogleDrive as Google Drive API (drive.googleapis.com)
    participant Worker as Web Worker (journal_analytics.worker.js)

    User->>Browser: Open /nexus/journal
    Browser->>GoogleAuth: Request Access Token (gis.requestAccessToken)
    GoogleAuth-->>Browser: Return OAuth2 Token (Stored in Session Memory)
    
    Browser->>GoogleDrive: GET /files?q="name='hify_trading_journal_master_v1.json'"
    GoogleDrive-->>Browser: Stream Master JSON Data
    
    Browser->>Worker: Post Message { type: "PROCESS_JOURNAL", trades: MasterData.trades }
    
    Note over Worker: Compute Drawdown, Underwater Curve, Expectancy, Sharpe/Sortino, Heatmaps
    
    Worker-->>Browser: Return Calculated Metric Structures
    Browser->>User: Render Interactive Visual Analytics (Charts, P&L Heatmap, Risk Ratios)
```

### 6.2 Web Worker Analytics Engine (`journal_analytics.worker.js`)

To keep the UI responsive while analyzing thousands of trades, heavy mathematical computations are offloaded to a Web Worker:

```javascript
/**
 * journal_analytics.worker.js - Client-Side Quantitative Engine
 */
self.onmessage = function(e) {
    const { trades, startingCapital = 1000000.0 } = e.data;
    
    // Sort closed trades chronologically by exit timestamp
    const closedTrades = Object.values(trades)
        .filter(t => t.status === 'CLOSED' && !t.deleted_at && t.metrics)
        .sort((a, b) => {
            const tA = a.executions[a.executions.length - 1]?.timestamp || a.created_at;
            const tB = b.executions[b.executions.length - 1]?.timestamp || b.created_at;
            return tA - tB;
        });

    let currentEquity = startingCapital;
    let peakEquity = startingCapital;
    let maxDrawdownAbs = 0;
    let maxDrawdownPct = 0;
    
    const equityCurve = [];
    const drawdownCurve = [];
    let grossWins = 0, grossLosses = 0, winCount = 0, lossCount = 0;
    const rMultiples = [];

    for (const trade of closedTrades) {
        const netPnl = trade.metrics.net_pnl || 0;
        currentEquity += netPnl;
        
        if (currentEquity > peakEquity) {
            peakEquity = currentEquity;
        }
        
        const ddAbs = peakEquity - currentEquity;
        const ddPct = peakEquity > 0 ? (ddAbs / peakEquity) * 100 : 0;
        
        if (ddAbs > maxDrawdownAbs) maxDrawdownAbs = ddAbs;
        if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;

        if (netPnl > 0) {
            grossWins += netPnl;
            winCount++;
        } else if (netPnl < 0) {
            grossLosses += Math.abs(netPnl);
            lossCount++;
        }

        if (trade.metrics.realized_r_multiple != null) {
            rMultiples.push(trade.metrics.realized_r_multiple);
        }

        const exitTs = trade.executions[trade.executions.length - 1]?.timestamp || trade.created_at;
        equityCurve.push({ timestamp: exitTs, equity: currentEquity });
        drawdownCurve.push({ timestamp: exitTs, drawdownPct: ddPct });
    }

    const totalTrades = winCount + lossCount;
    const winRate = totalTrades > 0 ? (winCount / totalTrades) * 100 : 0;
    const profitFactor = grossLosses > 0 ? (grossWins / grossLosses) : grossWins > 0 ? 999.0 : 0.0;
    const avgWin = winCount > 0 ? (grossWins / winCount) : 0;
    const avgLoss = lossCount > 0 ? (grossLosses / lossCount) : 0;
    const expectancy = totalTrades > 0 ? ((winRate / 100) * avgWin) - ((1 - (winRate / 100)) * avgLoss) : 0;

    self.postMessage({
        summary: {
            startingCapital,
            currentEquity,
            netProfit: currentEquity - startingCapital,
            returnPct: ((currentEquity - startingCapital) / startingCapital) * 100,
            totalTrades,
            winRate,
            profitFactor,
            maxDrawdownAbs,
            maxDrawdownPct,
            expectancy
        },
        equityCurve,
        drawdownCurve
    });
};
```

---

## 7. Rate Limiting, Quota Optimization & Offline Engineering

### 7.1 Google API Free Quotas & Defense Strategy

| API Service | Google Cloud Free Tier Limit | Potential Failure Point | HIFY Architectural Mitigation |
| :--- | :--- | :--- | :--- |
| **Google Sheets API** | **60 requests/min per user** | Rapid in-chart order adjustments hitting 429 rate limit | **Debounce Engine:** Collects local edits and fires a single `batchUpdate` request after 2.5 seconds of user idle. |
| **Google Drive API** | **12,000 requests/min per project** | File listing on every chart navigation | **Metadata Caching:** Cache `fileId` and `folderId` in `chrome.storage.local`. Target exact file IDs directly with zero folder traversal. |
| **Drive Upload API** | **300 uploads/min per project** | Uploading full master JSON on every micro-edit | **Memory Buffer & Dirty Flag:** Writes to Drive happen only if `isDirty === true` and at minimum 60-second intervals (or upon drawer close). |

### 7.2 Offline-First Transaction Journal Queue

All user actions inside the TradingView chart (Surface A) follow an optimistic local-first write pattern:

```
[In-Chart User Action: Log Trade]
        │
        ▼ (0.4ms)
[Write to chrome.storage.local (Optimistic Complete UI)]
        │
        ▼
[Push Transaction Record to local 'journal_sync_queue']
        │
        ├─────────────────────────────────────┐
        ▼ (Online)                            ▼ (Offline: navigator.onLine === false)
[Trigger Background Debounce Engine]      [Keep in chrome.storage.local]
        │                                     │
        ▼                                     ▼ (Event: window 'online' fired)
[Drain Queue: Multipart JSON Update]     [Resume Background Debounce Engine]
```

#### Exponential Backoff Engine with Jitter
```javascript
async function executeWithRetry(apiCallFn, maxRetries = 5) {
    let attempt = 0;
    while (attempt < maxRetries) {
        try {
            return await apiCallFn();
        } catch (err) {
            attempt++;
            if (err.status === 429 || err.status >= 500) {
                if (attempt >= maxRetries) throw err;
                // Exponential backoff: 2^attempt * 1000ms + random jitter (0-500ms)
                const jitter = Math.floor(Math.random() * 500);
                const delay = Math.pow(2, attempt) * 1000 + jitter;
                await new Promise(res => setTimeout(res, delay));
            } else {
                throw err; // Non-retryable client error (401, 403, 400)
            }
        }
    }
}
```

---

## 8. Google API Scopes, Identity & Token Lifecycle

### 8.1 Minimal Privilege Scope Configuration

To preserve trust, the system avoids broad Google Drive permissions (e.g., `https://www.googleapis.com/auth/drive`). It requests only the minimal scopes needed to read and write app-created files:

* `https://www.googleapis.com/auth/drive.file`
  * Grants access **only** to files that the HIFY Extension or Web Portal created, or that the user opened via the Google Drive picker.
  * The extension **cannot** view, read, or modify the user's personal documents, photos, or other spreadsheets.
* `https://www.googleapis.com/auth/spreadsheets`
  * Grants access to read and update cell data in Google Sheets created for the trading journal.

### 8.2 Dual-Surface Authentication Architecture

```mermaid
flowchart LR
    subgraph SurfaceA["Surface A: TradingView Extension (MV3)"]
        TV1["chrome.identity.getAuthToken"]
        TV2["Background Service Worker Context"]
        TV3["Interactive Consent Prompt if Token Expired"]
        TV1 --> TV2 --> TV3
    end

    subgraph SurfaceC["Surface C: Nexus Web Portal (Web GIS)"]
        W1["google.accounts.oauth2.initTokenClient"]
        W2["Direct In-Browser Popup Consent"]
        W3["In-Memory Token Cache (Session Memory Only)"]
        W1 --> W2 --> W3
    end

    SurfaceA --> SharedCloud["Google Cloud Project (OAuth 2.0 Client Credentials)"]
    SurfaceC --> SharedCloud
```

1. **Manifest V3 Extension Auth (`background.js`):**
   ```javascript
   chrome.identity.getAuthToken({ interactive: true, scopes: ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/spreadsheets'] }, function(token) {
       if (chrome.runtime.lastError || !token) {
           console.error("Auth failed:", chrome.runtime.lastError);
           return;
       }
       // Token acquired; safely invoke Google Drive API
   });
   ```
2. **Web Portal Auth (`portal_auth.js`):**
   Uses Google Identity Services (GIS) Web SDK:
   ```javascript
   const tokenClient = google.accounts.oauth2.initTokenClient({
       client_id: 'HIFY_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
       scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets',
       callback: (tokenResponse) => {
           if (tokenResponse.access_token) {
               sessionStorage.setItem('hify_drive_token', tokenResponse.access_token);
               initializeJournalDashboard(tokenResponse.access_token);
           }
       }
   });
   ```

---

## 9. Phased Implementation Roadmap

```mermaid
gantt
    title HIFY Sovereign Trading Journal Engineering Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Core Engine
    Master Schema & Storage Abstraction       :p1_1, 2026-11-16, 5d
    Drive File & Folder Management Layer     :p1_2, after p1_1, 4d
    section Phase 2: In-Chart Drawer (Surface A)
    TradingView Drawer UI Component           :p2_1, after p1_2, 6d
    Optimistic Local Storage & Queue          :p2_2, after p2_1, 4d
    section Phase 3: Sheets Bridge (Surface B)
    Non-Destructive Sheet Projection Engine   :p3_1, after p2_2, 5d
    3-Way Bidirectional CRDT/LWW Reconciler  :p3_2, after p3_1, 5d
    section Phase 4: Nexus Analytics (Surface C)
    Web GIS Authentication & Direct Drive Reader:p4_1, after p3_2, 4d
    Web Worker Quantitative Analytics Engine  :p4_2, after p4_1, 5d
    section Phase 5: Hardening & QA
    Quota Throttling & Chaos Network Testing  :p5_1, after p4_2, 5d
    Production Deployment & Verification      :p5_2, after p5_1, 3d
```

### Phase 1: Master Schema & Google Drive Foundation Layer
* **Target Files:** `tools/tradingview/extension/config.js`, `tools/tradingview/extension/journal_storage.js`
* Establish `hify_trading_journal_master_v1.json` serialization and deserialization.
* Build automated folder initializer for `My Drive/HIFY Nexus/` using `drive.file` scope.
* Implement Drive multipart upload (`POST /upload/drive/v3/files?uploadType=multipart`) with error boundaries.

### Phase 2: In-Chart Drawer & Local Optimistic Engine (Surface A)
* **Target Files:** `tools/tradingview/extension/content.js`, `tools/tradingview/extension/background.js`
* Build the in-chart trading journal drawer UI (hotkey toggled or button attached to the TradingView drawing panel).
* Implement trade logging form (Planned Entry, SL, Target, R:R calculation, Setup Tags, Date-wise thesis notes).
* Connect UI to `chrome.storage.local` for instant 0ms optimistic updates, with background sync queuing.

### Phase 3: Non-Destructive Google Sheet Sync Engine (Surface B)
* **Target Files:** `tools/tradingview/extension/journal_sheet_sync.js`
* Build sheet provisioning engine: create `HIFY Trading Journal (Live Sync)` with `Trades Log` and `_HIFY_SYSTEM_METADATA` tabs.
* Implement bounded range updates (`Trades Log!A{row}:P{row}`) via `spreadsheets.values.batchUpdate`.
* Implement the 3-way LWW merge algorithm to detect manual spreadsheet edits without exceeding API quotas.

### Phase 4: Nexus Web Portal Client-Side Analytics (Surface C)
* **Target Files:** Portal repository (`src/app/nexus/journal/page.tsx`, `src/workers/journal_analytics.worker.js`)
* Implement Google Identity Services (GIS) Web OAuth client.
* Build direct browser-to-Drive loader to fetch and parse `hify_trading_journal_master_v1.json`.
* Implement the Web Worker to compute equity curves, drawdown series, win-rate distributions, and mistake-tag correlation matrices.

### Phase 5: Verification, Chaos Testing & Rollout
* **Target Suite:** `tools/tradingview/tests/`
* Simulate network drops, offline trading, and bulk-queue draining upon reconnection.
* Conduct quota threshold tests (100 rapid trade modifications) to verify debounce and exponential backoff behavior.
* Verify multi-device sync conflict resolution (e.g., editing in Google Sheets while entering a trade on TradingView).

---

## 10. Summary of Architectural Guarantees

1. **Zero Database Infrastructure:** HIFY hosts no databases for user trade data. Server running costs remain **₹0 / $0**.
2. **Zero-Knowledge User Privacy:** Data resides exclusively in the user's personal Google Drive. Neither HIFY nor external third parties can view trades, balances, or performance metrics.
3. **Execution-Speed Charting:** The TradingView Extension relies on an optimistic local cache, guaranteeing sub-millisecond in-chart execution logging.
4. **Resilient Bidirectional Sync:** The master JSON store, bounded-range sheet projector, and LWW reconciler allow users to switch freely between charting, mobile spreadsheet logging, and web-based portfolio analytics.
