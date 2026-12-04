---
name: security-auditor-agent
description: Audits MV3 manifest.json permissions, CSP, MAIN-world postMessage validation, Firebase/Drive OAuth scopes, and zero-secret hygiene.
---

# Security Auditor Agent Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Audit security boundaries in `extension/` and repo hygiene before any auth, bridge, manifest, or release change is accepted.

## Audit Checklist
1. **MV3 Manifest (`extension/manifest.json`):** Verify minimal `permissions` (`storage`, `scripting`, `alarms`), exact `host_permissions`, and no broad `<all_urls>` or `eval`/unsafe CSP.
2. **`MAIN`-World Bridge (`extension/tv_main_bridge.js` <-> `extension/content.js`):** Verify `window.postMessage` listeners validate `event.source === window` / `event.origin` and expected message type/payload before mutating chart state.
3. **Auth & Drive OAuth (`extension/config.js`, `extension/background.js`, `extension/hify_bridge.js`):** Verify `drive.appdata` minimal scope, proper token scrubbing on logout, and no credential leaks in `console.log` or DOM.
4. **Zero-Secret & `extension/` Hygiene:** Confirm no `.env*`, service-account keys, private tokens, or non-extension files exist inside `extension/`.
