## WF-M29 | 18 Dec 2026 | Preview preparation

- [x] Adopt scoped routine execution and compact reporting per REPORTING-STANDARD.md. No product credit. C04 M2.9 remains BLOCKED at G4, G5 review required. Project 18/55 developed, 0 verified, 37 remaining. Prior 125 checks and production/PWA build are historical. Preview target preview/messaging-m29 only. No isolated deployment verified. See local task-reports and test-reports WF-M29-2026-12-18-01.md for delivery and checks.

## 2026-12-18 | C04 M2.9 v1.0 | G5 Owner Review | BLOCKED at G4

- [ ] M2.9 integration remains open. IN10 passed. IN01–IN09 require isolated DB-backed acceptance. Socket revalidation now rejects changed Member assignment and lost Admin ownership. Local evidence covers 122 Node leaf checks and 3 Chrome scenarios, production/PWA PASS. M1.4 separate and pending.
- Latest provisional overlay on M2.8 TASK-REGISTRY rows. C04 PARTIAL 11/13 developed (84.62%), 2 remaining, 0 verified, 1 blocked. Project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled bundle. C10 release blocker unchanged. Replace historical M2.9 integration allowance with 90–180 min estimated after disposable replica set available. Setup and full module/project totals unknown.
- [Spec](specifications/M2.9-v1.0.md) · [Task](task-reports/M2.9-2026-12-18-01.md) · [Evidence](test-reports/M2.9-2026-12-18-01.md)

# Test and verification register
Historical evidence is user-reported, not rerun by this handover. Never sum overlapping reruns. Static/build/mock ≠ live DB/socket. Test IDs below are acceptance gates; add actual files/commands after inspection.

## Existing commands (run only after approved audit/implementation)
```powershell
cd F:\committee-management\server
node --check controllers/appController.js
node --check routes/index.js
node --input-type=module -e "import { sendMessage,getMessages,getNotifications,readNotification } from './controllers/appController.js'; for(const f of [sendMessage,getMessages,getNotifications,readNotification]) if(typeof f!=='function') throw Error('invalid export'); console.log('PASS')"
node --input-type=module -e "import './routes/index.js'; console.log('PASS')"
node --test tests/presence.test.js tests/presenceQueue.test.js tests/presenceWriteManager.test.js
cd F:\committee-management\client
npm run build
```
Check `$LASTEXITCODE` after EACH command, stop on nonzero. Inspect imports for side effects before running. Build writes dist; read-only audit must not build. Do not start server/DB in read-only phase.

## Historical presence evidence
- 34/34 formal tests: 15 legacy presence (reconnect1/45/119/120 true,121/-1 false, old disconnected duration excludes gap, IST rollover, midnight and aggregation scheduler cases); 5 queue (FIFO, independent admins, error, reuse, cleanup); 14 manager (initial, max5, FIFO, failed admin isolation, retry only failed, ordering, DB pause, timer cancellation, dedup, default permanent block, timestamp, classification, idle stop, stopped reject). Latest1155.0483ms fail0. Legacy tests do not establish new gap-including behavior.
- S5.2 six duration checks: normal30min, reconnect120 true/121 false, logical visit50min includes gap, live30min, invalid timestamp TypeError. Six monthly checks: Dec31 22:00–Jan1 02:00 IST4h split2/2 visit1/0; repeat zero; extend Jan02:30 +30min count0; invalid accounted RangeError. 34 formal +12 focused groups =46 checks, not 46 formal tests. 19/19 syntax reported. S3 opt-in discard six assertions: first permanent and dependent rejected, other admin success, blocked0, next same admin accepted, pending0. Default manager block tests remain valid. S4 removed presenceDeadline.js/presenceRecovery.js/presenceRecoveryController.js; backup F:\committee-management-backups\presence-recovery-20261217-191058; removal verified. Historical recovery tests superseded, not current acceptance.
- Earlier lifecycle10/10 and recovery mock checks were reported; not evidence current code passes. Re-run applicable current tests, retire obsolete tests only after review.

## Acceptance matrix (pending unless explicitly reported)
| ID | Scope | Required evidence |
|---|---|---|
| T01 | Setup/build | lockfile/scripts, syntax/import, build/PWA, no secrets |
| T02 | Auth | invalid JWT, expiry, revoked/inactive, role/tenant, cross-tab, restore errors, remote logout, multi-device |
| T03 | Presence | actual Mongo transaction, multi-device/visibility, <=120/121s, graceful/abrupt, crash lazy replace, no startup scan, DB outage/retry, monthly split/idempotency, unaffected admin |
| T04 | Messaging | MESSAGING M2.9 complete matrix, no private leak, indexes, atomic receipts, same-ID race, idle no polling, one changed record, offline/reload/reconnect/read status |
| T05 | Multi committee | admin ownership, member isolation, all routes/socket/export, rapid switch and stale response |
| T06 | Quota | last slot race, duplicate create/approval, expiry/downgrade, pending no grant |
| T07 | Load | approved synthetic100/500/1000, bounded queue/timeout, CPU/RAM/latency/errors, existing clients protected |
| T08 | Finance | ACID rollback, exact balances, concurrent duplicates, ambiguous commit, offline retry, edit/reversal, scope and audit |
| T09 | Cache | login preload, tab no redundant GET, rapid mutations, targeted events, reconnect catchup, logout/switch |
| T10 | UI/language | mobile/desktop/toggle, accessibility, Hindi/English, date/INR, actual connection status |
| T11 | Export/PWA/files | scoped PDF totals, static cache only, install/update, private R2 if approved |
| T12 | SCC/connector | enrollment/SSRF/replay, version/rotation, auth/remote commands, plan/payment, event reconciliation, outage, indicators |
| T13 | Release | backup/restore, migration dry-run, regression/security, staging health/rollback, owner approval |

Use existing node:test first; Vitest/React Testing Library/Supertest/Playwright proposed where appropriate, install only approved. Isolated test DB with synthetic users, explicit env guard against production, no real financial/customer data. Verify indexes without modifying production. For each test record date, task ID, command, environment, expected/actual, exit code, pass/fail count, evidence path, unresolved issues. Never print secrets. Tests requiring server restart/DB must wait for owner approval. Final report separates implemented, static, mock, live verified and blocked.

## Mandatory ongoing test creation
Follow TESTING-PROGRESS-POLICY.md for executable test files, registry and per-task evidence.


## v1.2 new test registry entry (draft, NOT EXECUTED)
C04/M2.2–M2.3: MSG-001 through MSG-012 in specifications/M2.2-M2.3-v0.1.md, mapped to rules BR-01–09. All pending; actual test paths, commands and runner to be established in read-only audit and approved specification. Add executable tests, preserve historical tests, use test-reports/TEMPLATE.md and task-reports/TEMPLATE.md. No runtime or build tests executed in this documentation-only revision. Keep static/mock and actual runtime evidence separate.


## G1 • 18 Dec 2026 — C04 v0.2 proposed registry

[MSG-001 through MSG-012 matrix, section 6](specifications/M2.2-M2.3-v0.2.md) defines expected outcomes and maps C/L/H to proposed executable files. All UNRUN. No execution date, exit codes or evidence yet. No test files created. Proposed commands from repository root, subject to G2 approval.

```powershell
node --test client/tests/messageCache.test.js client/tests/messageLifecycle.test.js client/tests/messageHistory.test.js
node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js
npm --prefix client run build
```

First command covers MSG-001 through MSG-011 local logic/mocks. Remaining commands support MSG-012 plus scoped diff and registry review. Client manifest declares ESM without a test script. Verify Node compatibility before execution. Browser/component behavior and M1.4 isolated runtime remain separate gates. Future sanitized evidence under test-reports/M2.2-M2.3-<date>-<sequence>.md requires documentation permission. Historical results remain unchanged.


## V1.3 • 18 Dec 2026 • C04 M2.2/M2.3 v0.2

MSG-001–012 local coverage. Final Node suite 15/15, presence 34/34, no skipped cases. PowerShell npm.ps1 blocked, npm.cmd build passed. See linked evidence for ID mapping, commands, timings and separate runtime gates.

[Task report](task-reports/M2.2-M2.3-2026-12-18-01.md) • [Local evidence](test-reports/M2.2-M2.3-2026-12-18-01.md). Allow 01h 00m–02h 30m for separate runtime verification after approval.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

OB01–OB05 in client/tests/messageOutbox.test.js cover persistence, scope, confirmation and failures using mocks. MSG-001–012 and presence regression retained. C04 M2.4 v1.0 DONE-DEV, G5 Owner Review. M1 3/4 and M2 4/9 give 7/13 developed, 6 remaining, 0 confirmed VERIFIED. Local 26 client + 34 presence passes, frontend build passed. R1–R3 runtime groups pending. Next M2.5 automatic retry requires separate approval. [Spec](specifications/M2.4-v1.0.md) · [Task](task-reports/M2.4-2026-12-18-01.md) · [Evidence](test-reports/M2.4-2026-12-18-01.md)

`node --test client/tests/messageOutbox.test.js client/tests/messageCache.test.js client/tests/messageHistory.test.js client/tests/messageLifecycle.test.js`

`node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js`

`npm.cmd --prefix client run build`

## V1.5 • M2.5 • 18 Dec 2026

RT01–05 in client/tests/messageRetry.test.js cover authenticated restore, reconnect, single flight, cross-tab coordination, scope changes, backoff, rejection, confirmation and storage. See spec matrix for expected outcomes. C04 M2.5 v1.0 DONE-DEV at G5 Owner Review. M1 3/4 + M2 5/9 = 8/13 (61.54%), 5 remaining, 0 fully verified. M1.4, M2.6–M2.9 remain open. Next M2.6 five message status indicators requires separate approval. Local 40 client + 34 presence passed, frontend build PASS, R1–R3 pending. [Spec](specifications/M2.5-v1.0.md) · [Task](task-reports/M2.5-2026-12-18-01.md) · [Evidence](test-reports/M2.5-2026-12-18-01.md)

Initial 38/38 client. Expanded 39/40 exposed failed-delete reappearance. Fixed local cleanup exclusion and reran 40/40. Mocks only, no live DB or browser. Commands from root

`node --test client/tests/messageOutbox.test.js client/tests/messageCache.test.js client/tests/messageHistory.test.js client/tests/messageLifecycle.test.js client/tests/messageRetry.test.js`

`node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js`

`npm.cmd --prefix client run build`

## V1.5 + CHRP v1.0 • 18 Dec 2026

ST01–03 in client/tests/messageStatus.test.js cover accessible icon markup, synthetic receipt rendering, scoped status mapping, restoration, duplicate reconciliation and stale callbacks. 47 client and 34 presence passed, build PASS. Browser layout, real account/reconnect and backend checks pending. Only Pending, Sent and Failed active. Delivered and Read rendering tested with synthetic fixtures only. C04 M2.6 v1.0 DONE-DEV, G5 Owner Review. M1.1–3 and M2.1–6 developed, M1.4 and M2.7–9 pending. C04 9/13 developed (69.23%), 4 remaining, 0 fully verified. Next M2.7 receipts and unread requires separate approval. [Spec](specifications/M2.6-v1.0.md) · [Task](task-reports/M2.6-2026-12-18-01.md) · [Tests](test-reports/M2.6-2026-12-18-01.md)

`node --test client/tests/messageOutbox.test.js client/tests/messageCache.test.js client/tests/messageHistory.test.js client/tests/messageLifecycle.test.js client/tests/messageRetry.test.js client/tests/messageStatus.test.js`

`node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js`

`npm.cmd --prefix client run build`

## V1.5 + CHRP v1.0 • M2.7 • 18 Dec 2026

RC01–03 server/tests/messageReceipts.test.js for scope, protected routes, timestamps, devices, aggregate and access. RC04–06 client/tests/messageReceipts.test.js for visible text, targeted cache, badge and stale callbacks. See spec for expectations and test report for runs including original 94 and expanded 96. C04 M2.7 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–7 developed, M1.4 and M2.8–9 pending. 10/13 (76.92%), 3 remaining, 0 fully verified. Next M2.8 incremental missed-event synchronization needs separate approval. [Spec](specifications/M2.7-v1.0.md) · [Task](task-reports/M2.7-2026-12-18-01.md) · [Tests](test-reports/M2.7-2026-12-18-01.md)

Local 55 client + 7 receipt server + 34 presence = 96 passed, 0 failed, 0 skipped, build PASS. Real browser visibility and gestures, multi-device sockets and isolated DB enforcement pending.

`node --test client/tests/messageOutbox.test.js client/tests/messageCache.test.js client/tests/messageHistory.test.js client/tests/messageLifecycle.test.js client/tests/messageRetry.test.js client/tests/messageStatus.test.js client/tests/messageReceipts.test.js`

`node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js`

`npm.cmd --prefix client run build`

`node --test server/tests/messageReceipts.test.js`

`node --check server/controllers/messageReceipts.js`

`node --input-type=module -e "import './server/routes/index.js'"`

## V1.5 + CHRP v1.0 • M2.8 • 18 Dec 2026

SY01–03 server/tests/messageSync.test.js cover cursor sealing, scope, 705 tied change events, expiry, 607-row fallback plus replay, interruption and old receipts. SY04–07 client/tests/messageSync.test.js cover 707 missed messages, concurrent events, pagination, stale sessions, background anchor, Outbox and unread reconciliation. Expected outcomes in spec. C04 M2.8 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–8 developed, M1.4 and M2.9 pending. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 integration and M1.4 closure requires separate approval. [Spec](specifications/M2.8-v1.0.md) · [Task](task-reports/M2.8-2026-12-18-01.md) · [Evidence](test-reports/M2.8-2026-12-18-01.md)

Local 67 client + 16 server messaging + 34 presence = 117 passed, 0 failed, 0 skipped. Frontend build PASS. Real browser, live sockets and isolated replica-set evidence pending.

`node --test client/tests/messageOutbox.test.js client/tests/messageCache.test.js client/tests/messageHistory.test.js client/tests/messageLifecycle.test.js client/tests/messageRetry.test.js client/tests/messageStatus.test.js client/tests/messageReceipts.test.js client/tests/messageSync.test.js`

`node --test server/tests/presence.test.js server/tests/presenceQueue.test.js server/tests/presenceWriteManager.test.js`

`npm.cmd --prefix client run build`

`node --test server/tests/messageReceipts.test.js server/tests/messageSync.test.js`
