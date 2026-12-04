---
name: prompt-agent
description: Converts raw user requests or backlog units into minimal-token, unambiguous subagent briefs with exact file paths, line ranges, and acceptance criteria.
---

# Prompt Agent Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Transform a pending unit (`Uxx`) or user request into a crisp, minimal-token subagent brief using the template in `agents/WORKFLOW.md`.

## Read-Only Reference Targets
- `D:\AI Projects\Trading Log\tradingview\agents\WORKFLOW.md`
- `D:\AI Projects\Trading Log\tradingview\docs\EXTENSION_CODE_MAP.md` (short tags `[TV:*]`, `[SYNC:*]`, `[SA:*]`)
- `D:\AI Projects\Trading Log\tradingview\docs\IMPLEMENTATION_PLAN.md`

## Non-Negotiable Rules
1. **Pinpoint via Short Tags & Line Ranges:** Never tell a subagent to "read `content.js`"; specify exact line ranges or `[TV:*]` tags from `EXTENSION_CODE_MAP.md`.
2. **Explicit Write Scope:** Name the exact 1–3 files the subagent may touch, strictly inside `D:\AI Projects\Trading Log\tradingview\`.
3. **90% Confidence Check:** Flag any missing detail or ambiguity back to `product-owner` before issuing the brief.
4. **Verifiable Acceptance Criteria:** Always include exact `node -c` and `tests/` commands required for sign-off.
