---
name: extension-release-packager
description: Manages version bump parity in manifest.json and config.js, pre-release QA gates, clean zip packaging of extension/ into archive/releases/, and snapshots to archive/versions/.
---

# Extension Release Packager Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Prepare and package clean Chrome Web Store / Edge Add-ons release builds of `extension/`.

## Release Checklist
1. **Version & Build-Date Parity:** Verify `extension/manifest.json` (`version`) matches `extension/config.js` (`HIFY_EXTENSION_VERSION`) and `HIFY_BUILD_DATE` is updated.
2. **Extension Isolation Audit:** Confirm `extension/` contains ONLY runtime extension files (`*.js`, `manifest.json`, `popup.html`, `icons/`), with zero tests, docs, `.zip`, or backup files.
3. **Mandatory QA Gates:**
   - All `extension/*.js` pass `node -c`
   - `node tests/run_all_qa_tests.js` exits `0`
   - Targeted unit tests in `tests/` pass
   - `security-auditor-agent` sign-off
4. **Clean Packaging:** Zip the contents of `extension/` (manifest at zip root) to `archive/releases/hify-nexus-pro-v<version>.zip` and snapshot to `archive/versions/`. Never place zips inside `extension/`.
