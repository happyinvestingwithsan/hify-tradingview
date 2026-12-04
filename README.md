# HIFY Nexus Pro — TradingView & Screener Extension

Chrome/Edge Manifest V3 extension (`extension/`, v1.9.1) providing unlimited TradingView watchlists, zero-flicker chart switching with drawing preservation, fundamental visualizers, and dual-market (India/US) strategy scanners.

---

## Folder Structure

| Folder | Purpose |
| :--- | :--- |
| `extension/` | **Sole folder uploaded to Chrome Web Store or loaded unpacked in Chrome/Edge.** |
| `tests/` | Node.js adversarial QA & unit tests (`run_all_qa_tests.js`) + 60 manual QA procedures (`tests/procedures/`). |
| `scripts/` | Browser launch helpers (`launch_tradingview_chrome.bat`, `launch_tradingview_edge.bat`) & Python data scripts. |
| `docs/` | Architecture docs, `EXTENSION_CODE_MAP.md`, `IMPLEMENTATION_PLAN.md`, `PROGRESS_LOG.md`. |
| `data/` | Master watchlist JSONs and US stock universe Excel/cache inputs. |
| `store_assets/` | Chrome Web Store screenshots, icons, and promo tile generators. |
| `archive/` | Local release zips (`archive/releases/`), version snapshots (`archive/versions/`), and backups (git-ignored). |
| `agents/` & `.agents/` | Tailored AI agent workflow (`agents/WORKFLOW.md`) and 12 specialist skills (`.agents/skills/`). |

---

## Quick Commands

* **Load Extension in Chrome / Edge (Unpacked):**
  * Load `D:\AI Projects\Trading Log\tradingview\extension\` in `chrome://extensions` (Developer Mode), or run:
    ```bat
    scripts\launch_tradingview_chrome.bat
    scripts\launch_tradingview_edge.bat
    ```
* **Syntax Check (`extension/*.js`):**
  ```powershell
  Get-ChildItem extension\*.js | ForEach-Object { node -c $_.FullName }
  ```
* **Run QA Test Suite:**
  ```powershell
  node tests\run_all_qa_tests.js
  ```

---

## AI Agent Framework

Start every AI-assisted task by reading [`GEMINI.md`](file:///D:/AI%20Projects/Trading%20Log/tradingview/GEMINI.md), [`agents/WORKFLOW.md`](file:///D:/AI%20Projects/Trading%20Log/tradingview/agents/WORKFLOW.md), and lines `1–80` of [`docs/PROGRESS_LOG.md`](file:///D:/AI%20Projects/Trading%20Log/tradingview/docs/PROGRESS_LOG.md).
