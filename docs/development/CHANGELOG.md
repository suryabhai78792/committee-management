## WF-M29 | 18 Dec 2026 | Preview preparation

- [x] Adopt scoped routine execution and compact reporting per REPORTING-STANDARD.md. No product credit. C04 M2.9 remains BLOCKED at G4, G5 review required. Project 18/55 developed, 0 verified, 37 remaining. Prior 125 checks and production/PWA build are historical. Preview target preview/messaging-m29 only. No isolated deployment verified. See local task-reports and test-reports WF-M29-2026-12-18-01.md for delivery and checks.

## 2026-12-18 | C04 M2.9 v1.0 | G5 Owner Review | BLOCKED at G4

- [ ] M2.9 integration remains open. IN10 passed. IN01–IN09 require isolated DB-backed acceptance. Socket revalidation now rejects changed Member assignment and lost Admin ownership. Local evidence covers 122 Node leaf checks and 3 Chrome scenarios, production/PWA PASS. M1.4 separate and pending.
- Latest provisional overlay on M2.8 TASK-REGISTRY rows. C04 PARTIAL 11/13 developed (84.62%), 2 remaining, 0 verified, 1 blocked. Project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled bundle. C10 release blocker unchanged. Replace historical M2.9 integration allowance with 90–180 min estimated after disposable replica set available. Setup and full module/project totals unknown.
- [Spec](specifications/M2.9-v1.0.md) · [Task](task-reports/M2.9-2026-12-18-01.md) · [Evidence](test-reports/M2.9-2026-12-18-01.md)

# Development history and change log
- 2026-11-24: basic Committee project scaffold, Admin/Member, Atlas/seed/login reported working; basic domain features not production certified.
- 2026-12-12–15: React Query provider, router warning fixes, socket client, secure auth/session foundation; event-based preload requirement.
- 2026-12-16: advanced presence recovery proposals (historical reference only).
- 2026-12-17: owner simplified presence; S1–S5 dev complete, obsolete recovery removed; 34 formal +12 focused checks, 19 syntax. M1.1–3 group compatibility changes, backend static tests and frontend build pass. M2.1 SocketProvider build pass. Owner rejected polling/manual retry; five statuses, automatic retry, changed-record sync. Both Client Admin and SCC indicators mandatory.
- 2026-12-18: Codex handover planning pack created; no local source changed by this pack. Next read-only inventory and M2.2/3 contract review. Local repo state must be reconciled.

## Append template
Date | Task ID | Owner approval | files changed | decision/reason | test commands/results | remaining blockers | next task | remaining effort. Update STATUS and ROADMAP in same approved documentation change; retain historical entries. New requirements receive unique IDs, dependency and acceptance test. Do not erase superseded requirements; mark CANCELLED with reason.

## v1.1 — 18 Dec 2026
Added mandatory automated test creation, test evidence and progress accounting policy; historical folder retention/reconciliation. Documentation only; no application code or runtime tests changed.


## v1.2 — 18 Dec 2026
Added spec-driven workflow, Hindi setup, usage optimization, specification/task/test report templates, approval prompts and draft M2.2/M2.3 with MSG-001–012 pending acceptance tests. Preserved all V1.1 schedules, blueprint reference bytes and historical evidence. No app code, Git state or test result changed. Next: read-only audit, resolve draft questions, then owner approval.


## 18 Dec 2026 • G1 • C04 M2.2/M2.3 v0.2

Owner authorized documentation only. Created [v0.2 draft](specifications/M2.2-M2.3-v0.2.md), retained v0.1, reconciled AUD-01 through AUD-16 in ROADMAP and updated STATUS, MESSAGING, TESTS and this CHANGELOG. Development remains 4/13 reported. Full acceptance pending. No application changes, builds or tests. Next gate is explicit G2 scope approval. Estimate including planning and local verification 03h 10m–06h 00m plus separate runtime verification 01h 00m–02h 30m.


## V1.3 — Single-Approval Scoped Execution (18 Dec 2026)
Method 3 in DEVELOPMENT-WORKFLOW.md governs over earlier workflow text. Owner permanently adopted Smart Spec-Driven Development with Single-Approval Scoped Execution. Updated AGENTS, workflow, usage, prompts, specification template, testing policy, decisions, README and changelog. No schedule or evidence reset.

## G2 • 18 Dec 2026 — M2.2/M2.3 v0.2
Owner explicitly approved scoped implementation in the V1.3 prompt for specifications/M2.2-M2.3-v0.2.md SHA-256 82C6FDAC8BB64D924871D67D28C3AEFB41E0302A0EC84491AEF2925A583CBCC7 including its seven paths, local checks and evidence. Draft label retained on the immutable G1 file. No runtime, backend or Git approval.


## V1.3 • 18 Dec 2026 • C04 M2.2/M2.3 v0.2

M2.2/M2.3 v0.2 DONE-DEV. Added MessageContext, messageCache and three executable suites. Updated App, Messages, schedules, test registry and reports. 49 unique local passes and successful frontend build via npm.cmd. C04 6/13 developed. Await owner review.

[Task report](task-reports/M2.2-M2.3-2026-12-18-01.md) • [Local evidence](test-reports/M2.2-M2.3-2026-12-18-01.md). Allow 01h 00m–02h 30m for separate runtime verification after approval.

## V1.4 — Permanent concise reporting • 18 Dec 2026
Permanent nine-section concise Hindi reporting added to V1.3. Established provisional Committee leaves and separate future references. C04 unchanged at 6/13, runtime pending. Documentation only. [Report](task-reports/V1.4-2026-12-18-01.md).

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Permanent V1.5 scorecard adopted. Owner prompt approved scoped M2.4 v1.0. Added native IndexedDB pending messages and focused tests. C04 M2.4 v1.0 DONE-DEV, G5 Owner Review. M1 3/4 and M2 4/9 give 7/13 developed, 6 remaining, 0 confirmed VERIFIED. Local 26 client + 34 presence passes, frontend build passed. R1–R3 runtime groups pending. Next M2.5 automatic retry requires separate approval. [Spec](specifications/M2.4-v1.0.md) · [Task](task-reports/M2.4-2026-12-18-01.md) · [Evidence](test-reports/M2.4-2026-12-18-01.md)

## V1.5 • M2.5 • 18 Dec 2026

C04 M2.5 v1.0 DONE-DEV at G5 Owner Review. M1 3/4 + M2 5/9 = 8/13 (61.54%), 5 remaining, 0 fully verified. M1.4, M2.6–M2.9 remain open. Next M2.6 five message status indicators requires separate approval. Local 40 client + 34 presence passed, frontend build PASS, R1–R3 pending. [Spec](specifications/M2.5-v1.0.md) · [Task](task-reports/M2.5-2026-12-18-01.md) · [Evidence](test-reports/M2.5-2026-12-18-01.md)

Scoped automatic retry, permanent background policy and V1.5 progress clarification. Preserved RT05 failed cleanup case and corrected it. No release authorization.

## V1.5 + CHRP v1.0 • 18 Dec 2026

CHRP v1.0 adopted under V1.5. C04 M2.6 v1.0 DONE-DEV, G5 Owner Review. M1.1–3 and M2.1–6 developed, M1.4 and M2.7–9 pending. C04 9/13 developed (69.23%), 4 remaining, 0 fully verified. Next M2.7 receipts and unread requires separate approval. [Spec](specifications/M2.6-v1.0.md) · [Task](task-reports/M2.6-2026-12-18-01.md) · [Tests](test-reports/M2.6-2026-12-18-01.md)

47 client and 34 presence passed, build PASS. Browser layout, real account/reconnect and backend checks pending. Only Pending, Sent and Failed active. Delivered and Read rendering tested with synthetic fixtures only.

## V1.5 + CHRP v1.0 • M2.7 • 18 Dec 2026

C04 M2.7 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–7 developed, M1.4 and M2.8–9 pending. 10/13 (76.92%), 3 remaining, 0 fully verified. Next M2.8 incremental missed-event synchronization needs separate approval. [Spec](specifications/M2.7-v1.0.md) · [Task](task-reports/M2.7-2026-12-18-01.md) · [Tests](test-reports/M2.7-2026-12-18-01.md)

Added protected snapshot acknowledgements, sender information, authorized socket invalidations and receipt-backed unread badge. No schema changes. Local 55 client + 7 receipt server + 34 presence = 96 passed, 0 failed, 0 skipped, build PASS. Real browser visibility and gestures, multi-device sockets and isolated DB enforcement pending.

## V1.5 + CHRP v1.0 • M2.8 • 18 Dec 2026

C04 M2.8 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–8 developed, M1.4 and M2.9 pending. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 integration and M1.4 closure requires separate approval. [Spec](specifications/M2.8-v1.0.md) · [Task](task-reports/M2.8-2026-12-18-01.md) · [Evidence](test-reports/M2.8-2026-12-18-01.md)

The current guarded /messages/sync path replaces the interim reconnect GET for the integrated client. First history still requests the latest 500. An anchor-only request can establish a verified background baseline before opening chat. The server uses in-order MongoDB resume tokens and an operation-time fence for pages of up to 100 changes, including receipt-only changes to older messages. Invalid or expired checkpoints trigger a scoped keyset snapshot followed by journal replay. Scope-bound in-memory cursors are lost on reload. A server process restart invalidates sealed cursors. No DB schema change. Requires database change-stream permissions and retention. Missing evidence or stream errors remain visible. Every recovered page reaches Outbox and recipient acknowledgement processing, including rows beyond the latest 500. Earlier messages can be opened in a separate bounded window. No idle history polling. Existing retry, receipt timestamps, unread source and C06/C07 authorization policy retained.

Local 67 client + 16 server messaging + 34 presence = 117 passed, 0 failed, 0 skipped. Frontend build PASS. Real browser, live sockets and isolated replica-set evidence pending.
