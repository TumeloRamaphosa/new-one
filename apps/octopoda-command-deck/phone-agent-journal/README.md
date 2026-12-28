# Phone Factory — offline work journal and read-only storage reference

Review-only, standalone module to embed into the existing New One control panel and
later port to the Android app. No new UI, broker, server, worker, APK, or deployment.

Run: `node --test phone-agent-journal.test.mjs` (Node 24 tested; no dependencies).

## Phone/VM connection contract
1. Keep each worker on its own machine. The proposed private authenticated dispatcher
   maps an enrolled worker ID + host ID + workspace ID to one verified route. The
   existing Meta-bot PR #2 is a role-level broker, not that named route or a
   launcher. Implement binding and auth there before wiring this module to it.
2. Phone saves a sanitized task label, exact named target, stable request ID and
   current attempt correlation ID in its local outbox. Only inspect/draft/review
   operations are accepted. No arbitrary shell, free-form task credentials, raw logs
   or customer data. These fields must be sanitized and authorized by the caller.
3. Submit is an explicit call to a future authenticated adapter, never automatic on
   startup. Journal is written first. On an uncertain response, retain the request
   and retry only after owner/dispatcher reconciliation using the same request ID
   and payload. Server MUST enforce idempotency for that key and validate the actual
   worker assignment. The local library cannot guarantee remote deduplication.
4. Receipt must match current request, attempt, worker, host, workspace and server
   task; the trusted adapter reopens the authorized artifact and independently
   derives its SHA-256 and summary. A mismatch or inaccessible artifact is held.
   The journal's review-ready state means artifact verified by that adapter, not
   approval to merge, deploy, post or send. There is no approval function.
5. Keep the authoritative artifact and full audit trail in private project storage/
   Git review branches; use stable opaque evidence IDs and selected source-linked
   summaries in the private memory index. Do not sync raw terminal transcripts,
   private reasoning, credentials, or all files. The phone is a cached view, not the
   authority for authorization or worker identity.

## Persistence
The module depends on synchronous `getItem`/`setItem` and one writer. Browser
localStorage is one possible prototype adapter, but it is not a secure vault or a
multi-writer production queue. For the native Android app, port the state machine
to Room/SQLite with transactional compare-and-set, protected app storage, bounded
retention, device authentication, and a separate private transport. Android
WorkManager can schedule constrained synchronization after connectivity returns;
it does not guarantee a continuous microphone, persistent UI automation, or a
permanent foreground process. Never auto-enable accessibility, SMS, contacts or
microphone. Keep Play Protect intact.

## Storage panel
Pass owner-authorized OS/app measurement metadata only. Show total/free separately
from this app's cache, downloaded model weights, agent work and other apps' cache.
Unknown stays unavailable (not zero). No total reclaim estimate because categories
can overlap. Cache preview-only; other apps use Android's settings; model weights,
work and unknown categories protected. No scanning, filesystem traversal,
permission changes, cache deletion, or wipe action in this reference. For other
apps show a settings link, where the user may explicitly clear cache (not data).
The offline model file and unfinished work are not disposable cache.

## Verification limits
Node test uses temporary file-backed storage and an artificial persisted
dispatcher that commits one synthetic request then loses the first acknowledgement.
A synthetic local artifact is reopened and independently hashed. These tests
exercise actual saved module logic, not Android native storage, private route/TLS,
installed Cursor, Codex, Claude or Hermes, real dispatch, or actual phone storage.
The native adapter and named server verification remain integration work.
