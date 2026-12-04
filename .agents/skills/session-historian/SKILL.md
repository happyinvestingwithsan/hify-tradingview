---
name: session-historian
description: Reads and prepends reverse-chronological IST session entries to docs/PROGRESS_LOG.md so all state persists outside chat memory.
---

# Session Historian Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Own chat-independent continuity via `D:\AI Projects\Trading Log\tradingview\docs\PROGRESS_LOG.md`.

## Write Scope
- `D:\AI Projects\Trading Log\tradingview\docs\PROGRESS_LOG.md`

## Non-Negotiable Rules
1. **Session Open:** Read `GEMINI.md` and lines `1–80` of `docs/PROGRESS_LOG.md`; report the last completed unit and next pending unit `Uxx`.
2. **Session Close / Unit Complete:** Prepend a new entry at the top of `docs/PROGRESS_LOG.md` using **IST (`YYYY-MM-DD HH:MM IST`)**.
3. **Fact-Only Logging:** Record exact files modified, exact `node -c` / `tests/` commands run and their observed counts/exit codes, any blockers, and the next pending unit.
4. **Never Summarize Away Failures:** Log pre-existing or newly discovered test failures explicitly.
