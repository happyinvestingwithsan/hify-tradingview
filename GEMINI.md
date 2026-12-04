# GEMINI.md — HIFY Nexus Pro TradingView & Screener Extension

> **Read this file first** at the start of any task in `D:\AI Projects\Trading Log\tradingview`.
> **Strict Write-Boundary Rule:** You have **NO permission** to create, modify, or delete any file outside `D:\AI Projects\Trading Log\tradingview\`. Sibling folders (`Indian Stocks`, `OptionSelling`, `US Stocks`, `HIFY-Hub`, `UI`) are **READ-ONLY**.

---

## 1. Purpose, Scope & Stack

**HIFY Nexus Pro** (`extension/`, v1.9.1) is a Chrome/Edge Manifest V3 browser extension providing unlimited TradingView watchlists, zero-flicker chart switching with drawing preservation, fundamental visualizers, and dual-market (India/US) strategy scanners.

* **Sole Distribution Folder:** `extension/` is the **ONLY** folder uploaded to the Chrome Web Store or loaded unpacked in Chrome/Edge.
* **Tech Stack:** Vanilla ES6+ JavaScript (zero bundler), Chart.js (`extension/chart.min.js`), Node.js QA/unit test suite (`tests/`), Python data & store-asset scripts (`scripts/`, `store_assets/`).
* **Supported Sites:** TradingView (`/chart*`), Screener.in, StockAnalysis.com, ROIC.ai, StockResearch.app, VCPScanner.com, and Happy-Investing Portal (`www.happy-investing.in`).

---

## 2. Authoritative Reference Documents

1. **Micro-Planned Backlog (Atomic Units):** `docs/IMPLEMENTATION_PLAN.md`
2. **Chat-Independent Resume State:** `docs/PROGRESS_LOG.md` (read lines `1–80` at session open)
3. **Mother-Chat Orchestration Workflow:** `agents/WORKFLOW.md`
4. **UI & Short-Tag Code Map:** `docs/EXTENSION_CODE_MAP.md`
5. **Parameters & Data Sources:** `docs/HIFY_PARAMETERS_AND_DATA_SOURCES.md`
6. **Drawing Migration & UI Guide:** `docs/kt/DRAWING_MIGRATION_AND_UI_GUIDE.md`

---

## 3. Role-Based Agent System (12 Skills in `.agents/skills/`)

All work is orchestrated by the **Mother Agent (`product-owner`)** in the main chat, delegating 1–3 file atomic units (`Uxx`) to specialist subagents:

| Role | Skill Path | Ownership |
| :--- | :--- | :--- |
| **Product Owner** | `.agents/skills/product-owner/SKILL.md` | Mother Agent: owns backlog, 90% Confidence Gate, atomic delegation |
| **Prompt Agent** | `.agents/skills/prompt-agent/SKILL.md` | Converts requests/units into minimal-token subagent briefs |
| **Planner Agent** | `.agents/skills/planner-agent/SKILL.md` | Maintains atomic units in `docs/IMPLEMENTATION_PLAN.md` |
| **Session Historian** | `.agents/skills/session-historian/SKILL.md` | Reads/prepends `docs/PROGRESS_LOG.md` in IST (zero chat memory) |
| **Execution Agent** | `.agents/skills/execution-agent/SKILL.md` | Implements 1 scoped atomic unit at a time inside write boundary |
| **QA Validation** | `.agents/skills/qa-validation-agent/SKILL.md` | Runs `node -c` on `extension/*.js`, `tests/run_all_qa_tests.js`, unit tests |
| **Security Auditor** | `.agents/skills/security-auditor-agent/SKILL.md` | Audits MV3 permissions, CSP, `MAIN`-world `postMessage`, OAuth/secrets |
| **Git Safe Commit** | `.agents/skills/git-safe-commit/SKILL.md` | Polyrepo isolation; keeps `archive/` ignored and `extension/` clean |
| **MV3 Developer** | `.agents/skills/mv3-extension-developer/SKILL.md` | `background.js` SW, `content.js`, `tv_main_bridge.js`, multi-site scripts |
| **Release Packager** | `.agents/skills/extension-release-packager/SKILL.md` | Version parity, pre-release QA gates, clean zip to `archive/releases/` |
| **Data Pipeline** | `.agents/skills/watchlist-data-pipeline/SKILL.md` | `data/` & `scripts/organize_us_stocks.py` -> `config.js` / `content.js` sync |
| **Drive Sync & Auth** | `.agents/skills/drive-sync-auth-specialist/SKILL.md` | Google Drive `appDataFolder` CRDT LWW sync, STS refresh, single-seat lock |

---

## 4. Mandatory Agent Operating Rules

1. **90% Confidence Gate:** Any agent with `< 90%` certainty must **STOP and escalate** (`subagent -> Mother Agent -> User`). Never guess.
2. **Token-Efficient Unit Execution:** Delegate 1 atomic unit (`Uxx`, 1–3 files) at a time with exact read-only line ranges and acceptance criteria.
3. **Mother-Chat Orchestration:** Main chat stays clean; specialist work runs in subagents and persists state in `docs/PROGRESS_LOG.md`.

---

## 5. Non-Negotiable Extension Guardrails

1. **`extension/` Isolation:** Never place tests, docs, scripts, zips, or secrets inside `extension/`.
2. **`MAIN`-World Chart Switching (`tv_main_bridge.js`):** Preserve zero-flicker symbol switching and drawing migration invariants.
3. **Drive CRDT & Single-Seat Sync (`config.js` / `background.js`):** Preserve Google Drive `appDataFolder` tombstone LWW merging and single-seat anti-thrashing.
4. **Version/Build-Date Parity:** Keep `extension/manifest.json` (`version`) and `extension/config.js` (`HIFY_EXTENSION_VERSION`, `HIFY_BUILD_DATE`) in sync.
5. **Mandatory Syntax & QA Gate:** Run `node -c` on modified `extension/*.js` and `node tests/run_all_qa_tests.js` (plus relevant unit tests) before any release or commit.

---

## 6. Git Polyrepo Isolation & Backend Contract

* **Polyrepo:** `D:\AI Projects\Trading Log\tradingview\` is an independent repository boundary; never stage sibling folders or commit `archive/`, `*.zip`, `.env*`, or `logs/`.
* **Backend Contract:** Production portal `https://www.happy-investing.in` and Cloud Run API `https://hify-backend-198420183028.us-central1.run.app/api`.
