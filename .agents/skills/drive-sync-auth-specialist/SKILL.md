---
name: drive-sync-auth-specialist
description: Owns Google Drive appDataFolder CRDT tombstone LWW sync, Firebase STS token refresh, single-seat anti-thrashing, and hify_bridge.js portal handoff.
---

# Drive Sync & Auth Specialist Skill — HIFY Nexus Pro (`tradingview`)

## Role & Ownership
Maintain dual-authority authentication, Firebase STS token refresh, Google Drive `appDataFolder` sync, and single-seat session protection.

## Key Files
- `extension/config.js`: `mergeWatchlistEnvelopes` (CRDT tombstone LWW engine), `GOOGLE_STS_TOKEN_ENDPOINT`, `getFirebaseApiKey`
- `extension/background.js`: Service Worker auth state, single-flight mutex, Drive `appDataFolder` sync, seat displacement
- `extension/hify_bridge.js`: Portal handoff on `https://www.happy-investing.in`

## Non-Negotiable Rules
1. **CRDT Tombstone LWW Integrity:** Never break `deleted_at` / `updated_at` last-write-wins semantics (`tests/test_tombstone_engine.js`, `tests/test_desk_wipe_resilience.js`).
2. **Single-Flight & Single-Seat Guards:** Preserve mutex locking (`tests/test_single_flight_mutex.js`), seat displacement (`tests/test_seat_displacement.js`), and offline grace period (`tests/test_offline_grace_period.js`).
3. **Logout Scrubbing:** Logout must scrub active tokens across tabs without resurrecting stale credentials.
