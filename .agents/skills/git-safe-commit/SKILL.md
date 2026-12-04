---
name: git-safe-commit
description: Enforces polyrepo isolation for tradingview, ensuring archive/ stays ignored, extension/ stays clean, and no sibling folders or secrets are staged.
---

# Git Safe Commit Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Protect polyrepo isolation and repository cleanliness in `D:\AI Projects\Trading Log\tradingview\`.

## Non-Negotiable Rules
1. **Polyrepo Isolation:** Operate strictly inside `D:\AI Projects\Trading Log\tradingview\`. Never stage or commit files from sibling folders (`Indian Stocks`, `OptionSelling`, `US Stocks`, `HIFY-Hub`, `UI`).
2. **`.gitignore` Verification:** Confirm `archive/`, `*.zip`, `test_unzipped_*/`, `.env*`, `logs/`, `*.db`, `*.sqlite*` remain ignored and untracked.
3. **`extension/` Cleanliness:** Verify `git status` shows zero test scripts, docs, or zip artifacts inside `extension/`.
4. **Pre-Commit Gate:** Confirm `qa-validation-agent` (`node -c` + `node tests/run_all_qa_tests.js`) passed after the final edit.
