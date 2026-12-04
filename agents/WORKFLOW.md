# Multi-Agent Execution Workflow — HIFY Nexus Pro (`tradingview`)

> **Core Principle:** Zero memory in chat. All state, decisions, and next-unit pointers live in `docs/IMPLEMENTATION_PLAN.md` and `docs/PROGRESS_LOG.md`. Any new chat or interrupted session resumes cleanly by reading `GEMINI.md` and lines `1–80` of `docs/PROGRESS_LOG.md`.

---

## 1. Agent Roster

* **Orchestration:** `product-owner` (Mother Agent), `prompt-agent`, `planner-agent`, `session-historian`
* **Implementation:** `execution-agent`, `mv3-extension-developer`, `watchlist-data-pipeline`, `drive-sync-auth-specialist`
* **Verification & Release:** `qa-validation-agent`, `security-auditor-agent`, `extension-release-packager`, `git-safe-commit`

---

## 2. Mother-Chat Delegation Loop

For every unit `Uxx` in `docs/IMPLEMENTATION_PLAN.md`:
1. **Session Open:** `session-historian` reads `GEMINI.md` + `docs/PROGRESS_LOG.md` (lines `1–80`) and identifies the next pending unit.
2. **90% Confidence Check:** `product-owner` checks if any ambiguity or missing contract blocks `Uxx`. If `< 90%` sure, STOP and ask the user.
3. **Brief Generation (`prompt-agent`):** Convert `Uxx` into a minimal-token subagent brief containing ONLY exact write paths, read-only line ranges, relevant skill, and acceptance criteria.
4. **Implementation (`execution-agent` + domain specialist):** Executes the single atomic unit (`1–3` files) strictly inside `D:\AI Projects\Trading Log\tradingview\`.
5. **Verification (`qa-validation-agent` + `security-auditor-agent`):**
   * `qa-validation-agent` runs `node -c` on `extension/*.js`, `node tests/run_all_qa_tests.js`, and targeted unit tests in `tests/`.
   * `security-auditor-agent` runs after manifest, `MAIN`-world bridge, auth, or Drive sync changes.
6. **Release / Commit (`extension-release-packager` / `git-safe-commit`):** Packages `extension/` cleanly to `archive/releases/` (if releasing) and commits only tracked repo files.
7. **Persist Progress (`session-historian`):** Prepend a timestamped (IST) entry to `docs/PROGRESS_LOG.md` with exact files changed, test outputs, and the next pending unit `Uxx+1`.

---

## 3. Subagent Brief Template (Token-Efficient)

```text
Role: <skill-name>
Unit: <Uxx — Title>
Write Scope: ONLY D:\AI Projects\Trading Log\tradingview\<exact target files>
Read-Only References: <exact paths & line ranges>
Requirements: <3-6 bullet points>
Acceptance Criteria: <exact node -c / test / output checks>
Confidence Gate: Escalate to Mother Agent if < 90% sure.
```

---

## 4. Token-Saving & Confidence Rules

* **Read Ranges, Not Whole Files:** Use `docs/EXTENSION_CODE_MAP.md` short tags and line ranges before reading `extension/content.js` or `extension/config.js`.
* **90% Confidence Gate:** Never guess TV DOM selectors, Firebase/Drive schemas, or version bumps. Escalate immediately when `< 90%` certain.
