# Implementation Plan — HIFY Nexus Pro (`tradingview`)

> Atomic unit backlog (`Uxx`). Each unit targets `1–3` files, includes exact read-only references, and is executed one at a time via `agents/WORKFLOW.md`.

---

## Unit Template

```markdown
### Uxx — <Short Title>
- **Status:** pending | in_progress | done | blocked
- **Skill:** `<skill-name>` (+ `<verifier-skill>`)
- **Write Scope:** `<exact file paths>`
- **Read-Only Refs:** `<paths & line ranges>`
- **Requirements:** <concise bullets>
- **Acceptance Criteria:** <exact commands & expected exit code 0>
```

---

## Active & Upcoming Units

### U01 — Align Version Assertions (`1.9.0` -> `1.9.1`) in Unit Tests
- **Status:** pending
- **Skill:** `execution-agent` + `qa-validation-agent`
- **Write Scope:** `tests/test_financial_filters_unit.js`, `tests/test_scanner_strategies_unit.js`
- **Read-Only Refs:** `extension/manifest.json` (L1–L10), `extension/config.js` (L9–L13)
- **Requirements:**
  * Update hardcoded `'1.9.0'` version assertions and log banners in both test files to `'1.9.1'` (or read dynamically from `extension/config.js` / `manifest.json` parity check).
  * Do not modify any file inside `extension/`.
- **Acceptance Criteria:**
  * `node tests/test_financial_filters_unit.js` exits `0`
  * `node tests/test_scanner_strategies_unit.js` exits `0`

### U02 — Consolidate QA & Unit Test Execution in `run_all_qa_tests.js`
- **Status:** pending
- **Skill:** `execution-agent` + `qa-validation-agent`
- **Write Scope:** `tests/run_all_qa_tests.js`
- **Read-Only Refs:** `tests/run_all_qa_tests.js` (L1–L57), `tests/` directory listing
- **Requirements:**
  * Evaluate adding `test_financial_filters_unit.js`, `test_scanner_strategies_unit.js`, and other standalone Node tests in `tests/` to `run_all_qa_tests.js` (or document a `--all` flag) so a single command validates both adversarial QA and unit suites.
- **Acceptance Criteria:**
  * `node tests/run_all_qa_tests.js` runs cleanly and exits `0`
