## MUI.02-11 v1.0 | 18 Dec 2026 | G5 Owner Review

- [x] Messaging UI extension DONE-DEV.
- [x] 71 client tests and 8 syntax checks passed.
- [x] Production/PWA build passed.
- [x] Corrected MUI runtime: 9 PASS groups.
- [x] Four regression suites: 28 PASS groups.
- [x] Initial test counting failure corrected and retained
  in test evidence.
- Project provisional: 20/55 developed (36.36%),
  35 remaining, 0/55 fully verified.
- C04 remains 13/13 DONE-DEV. No new leaf credit.
- G5 Owner Review pending.
- Physical device acceptance and Git decisions deferred.
- C10 release blocker and deployed Member issue remain.
- Next: review C05 dependencies and release blockers.
- UUI.01-09 planned; messaging migration under UUI.06.
- No new implementation authorized by this checkpoint.

[Specification](specifications/MUI.02-11-v1.0.md)
[Task Report](task-reports/MUI.02-11-2026-12-18-01.md)
[Test Evidence](test-reports/MUI.02-11-2026-12-18-01.md)

---


## AUTH-01–03 v1.0 | 18 Dec 2026 | G5 Owner Review

- [x] Local Member/Admin login verification, distinct safe error feedback and accessible password visibility. Deployed Member failure unresolved. Offline reproduced the same fallback.
- [x] Admin Members menu reset and Edit share scoped validation, bcrypt, transactional session revocation and post-commit disconnect. Member login and reset require transaction support. 106/0/0 current checks and production/PWA build PASS.
- [ ] If deployed failure persists, owner review should record only HTTP status, request timing, service reachability and app version. Never share credentials, headers, request bodies, storage or unredacted network exports.
- Evidence toward C01.02, C02.01–04 and C09.01 only. No new active or completed leaves. Project provisional 20/55 developed (36.36%), 35 remaining, 0 verified. C04 remains 13/13 DONE-DEV. No deployment, Git write or TanStack changes.
- [Spec](specifications/AUTH-01-03-v1.0.md) · [Task](task-reports/AUTH-01-03-2026-12-18-01.md) · [Evidence](test-reports/AUTH-01-03-2026-12-18-01.md)

## 18 Dec 2026 | C04 Messaging DONE-DEV | G5 Owner Review

- [x] M2.9 v1.0 IN01–10 completed under owner PWA amendment. Real Chrome profiles, tabs, responsive and touch emulation, isolated replica set. [Task](task-reports/M2.9-2026-12-18-03.md) · [Runs](test-reports/M2.9-2026-12-18-03.md)
- [x] M1.4 v1.0 MC01–04 compatibility completed. Offline-revoked session now returns to login after HTTP confirmation on reconnect. [Spec](specifications/M1.4-v1.0.md) · [Task](task-reports/M1.4-2026-12-18-01.md) · [Runs](test-reports/M1.4-2026-12-18-01.md)
- C04 M1.1–4 + M2.1–9 = 13/13 developed (100%), 0 remaining, 0 verified. Project provisional 18 → 20/55 (36.36%), 35 remaining, 0 verified (0%), 0 development blocked, 1 hold, 1 cancelled bundle. Current 36 focused + 8 browser/integration scenarios passed, 0 final failures/skips. Production/PWA build PASS. Previous 139 reused without adding to current runs.
- [ ] Post-deployment owner acceptance remains separate. Physical mobile and cross-device testing not performed. C10 release blocker remains. No production clearance, Git write or deployment. Owner review precedes separate Git decisions. C05 backend integration remains unopened.
- [Read-only Dashboard audit](task-reports/TANSTACK-DASHBOARD-2026-12-18-01.md). Earlier status, checkboxes and estimates below are historical for C04.

| Module | State | Active | Developed | Remaining | Verified | Dev % | Verify % | Work min | Runtime min |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| C01 | EVIDENCE-PENDING | 3 | 0 | 3 | 0 | 0 | 0 | Unknown | Unknown |
| C02 | PARTIAL | 4 | 0 | 4 | 0 | 0 | 0 | 120–300 | Unknown |
| C03 | DONE-DEV | 7 | 7 | 0 | 0 | 100 | 0 | 0 known dev | Unknown |
| C04 | DONE-DEV | 13 | 13 | 0 | 0 | 100 | 0 | 0 | Owner pending |
| C05 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | Unknown | Unknown |
| C06 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 480–720 | Unknown |
| C07 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 240–420 | Unknown |
| C08 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 360–660 | Unknown |
| C09 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 480–720 | Unknown |
| C10 | TODO | 5 | 0 | 5 | 0 | 0 | 0 | 720–1080 | Unknown |
| C11 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 360–720 | Unknown |
| C12 | PARTIAL | 3 | 0 | 3 | 0 | 0 | 0 | 390–645 | Unknown |
| C13 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 180–300 | Unknown |
| C14 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 | Unknown |
| C15 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 60–120 core | Unknown |
| C16 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 540–1020 audit/security | Unknown |
| C17 | HOLD | 0 | 0 | 0 | 0 | N/A | N/A | 360–720 held | Unknown |
| C18 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 release | Unknown |

Non-C04 estimates historical. No additional count for tests, policy or Dashboard audit. Prior C04 integration allowance retired. Project and owner runtime effort unknown.

## 18 Dec 2026 | C04 M2.9 v1.0 | Attempt 02 | G5 Owner Review

- [ ] M2.9 PARTIAL–BLOCKED at G4. Real isolated MongoDB 7.0.37 replica set, production PWA, live API, Socket.IO and Chrome checks passed. 139 unique checks, 0 final failures, 0 skips. IN05/09 actual second device and mobile remain open. Offline auth retry, socket reauthorization and stale committee delivery guards added. M1.4 conditional approval remains gated and no work credited. No Git or deployment actions.
- Current overlay replaces previous MongoDB blocker and estimate. Provisional project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 hardware 30–60 min after setup, M1.4 review 15–30 min conditional. Setup and total project unknown. Full registry rows and prior evidence retained.
- [Task](task-reports/M2.9-2026-12-18-02.md) · [Tests and commands](test-reports/M2.9-2026-12-18-02.md) · [Spec](specifications/M2.9-v1.0.md)

## WF-M29 | 18 Dec 2026 | Preview preparation

- [x] Adopt scoped routine execution and compact reporting per REPORTING-STANDARD.md. No product credit. C04 M2.9 remains BLOCKED at G4, G5 review required. Project 18/55 developed, 0 verified, 37 remaining. Prior 125 checks and production/PWA build are historical. Preview target preview/messaging-m29 only. No isolated deployment verified. See local task-reports and test-reports WF-M29-2026-12-18-01.md for delivery and checks.

## 2026-12-18 | C04 M2.9 v1.0 | G5 Owner Review | BLOCKED at G4

- [ ] M2.9 integration remains open. IN10 passed. IN01–IN09 require isolated DB-backed acceptance. Socket revalidation now rejects changed Member assignment and lost Admin ownership. Local evidence covers 122 Node leaf checks and 3 Chrome scenarios, production/PWA PASS. M1.4 separate and pending.
- Latest provisional overlay on M2.8 TASK-REGISTRY rows. C04 PARTIAL 11/13 developed (84.62%), 2 remaining, 0 verified, 1 blocked. Project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled bundle. C10 release blocker unchanged. Replace historical M2.9 integration allowance with 90–180 min estimated after disposable replica set available. Setup and full module/project totals unknown.
- [Spec](specifications/M2.9-v1.0.md) · [Task](task-reports/M2.9-2026-12-18-01.md) · [Evidence](test-reports/M2.9-2026-12-18-01.md)

## V1.5 + CHRP v1.0 • M2.8 • 18 Dec 2026

C04 M2.8 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–8 developed, M1.4 and M2.9 pending. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 integration and M1.4 closure requires separate approval. [Spec](specifications/M2.8-v1.0.md) · [Task](task-reports/M2.8-2026-12-18-01.md) · [Evidence](test-reports/M2.8-2026-12-18-01.md)

Only M2.8 adds credit. Committee provisional 17 → 18/55 (32.73%), 37 remaining, 0 verified, 0 explicitly blocked, 1 hold, 1 cancelled bundle. C10 still blocks release.

| Module | State | Active | Developed | Remaining | Verified | Dev % | Verify % | Work min | Runtime min |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| C01 | EVIDENCE-PENDING | 3 | 0 | 3 | 0 | 0 | 0 | Unknown | Unknown |
| C02 | PARTIAL | 4 | 0 | 4 | 0 | 0 | 0 | 120–300 | Unknown |
| C03 | DONE-DEV | 7 | 7 | 0 | 0 | 100 | 0 | 0 known dev | Unknown |
| C04 | PARTIAL | 13 | 11 | 2 | 0 | 84.62 | 0 | Unknown | 30–60 H integration |
| C05 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | Unknown | Unknown |
| C06 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 480–720 | Unknown |
| C07 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 240–420 | Unknown |
| C08 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 360–660 | Unknown |
| C09 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 480–720 | Unknown |
| C10 | TODO | 5 | 0 | 5 | 0 | 0 | 0 | 720–1080 | Unknown |
| C11 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 360–720 | Unknown |
| C12 | PARTIAL | 3 | 0 | 3 | 0 | 0 | 0 | 390–645 | Unknown |
| C13 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 180–300 | Unknown |
| C14 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 | Unknown |
| C15 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 60–120 core | Unknown |
| C16 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 540–1020 audit/security | Unknown |
| C17 | HOLD | 0 | 0 | 0 | 0 | N/A | N/A | 360–720 held | Unknown |
| C18 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 release | Unknown |

Historical ranges in minutes. Remove completed M2.8 allowance of 30–60 once. M2.9 integration 30–60 remains the only priced C04 work. Do not add M1.4 again. Implementation subtotal 3570–5985, including C16 audit and C18 release 4290–7305. Runtime separate, C17 excluded. M2.8 runtime and complete C04/project totals Unknown.

## V1.5 + CHRP v1.0 • M2.7 • 18 Dec 2026

C04 M2.7 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–7 developed, M1.4 and M2.8–9 pending. 10/13 (76.92%), 3 remaining, 0 fully verified. Next M2.8 incremental missed-event synchronization needs separate approval. [Spec](specifications/M2.7-v1.0.md) · [Task](task-reports/M2.7-2026-12-18-01.md) · [Tests](test-reports/M2.7-2026-12-18-01.md)

M2.7 adds one developed leaf. Committee provisional 16 → 17/55 (30.91%), 38 remaining, 0/55 verified, 0 explicitly blocked, 1 hold, 1 cancelled bundle. C10 safety still blocks release.

| Module | State | Active | Developed | Remaining | Verified | Dev % | Verify % | Work min | Runtime min |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| C01 | EVIDENCE-PENDING | 3 | 0 | 3 | 0 | 0 | 0 | Unknown | Unknown |
| C02 | PARTIAL | 4 | 0 | 4 | 0 | 0 | 0 | 120–300 | Unknown |
| C03 | DONE-DEV | 7 | 7 | 0 | 0 | 100 | 0 | 0 known dev | Unknown |
| C04 | PARTIAL | 13 | 10 | 3 | 0 | 76.92 | 0 | 30–60 H subtotal | 30–60 H integration |
| C05 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | Unknown | Unknown |
| C06 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 480–720 | Unknown |
| C07 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 240–420 | Unknown |
| C08 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 360–660 | Unknown |
| C09 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 480–720 | Unknown |
| C10 | TODO | 5 | 0 | 5 | 0 | 0 | 0 | 720–1080 | Unknown |
| C11 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 360–720 | Unknown |
| C12 | PARTIAL | 3 | 0 | 3 | 0 | 0 | 0 | 390–645 | Unknown |
| C13 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 180–300 | Unknown |
| C14 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 | Unknown |
| C15 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 60–120 core | Unknown |
| C16 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 540–1020 audit/security | Unknown |
| C17 | HOLD | 0 | 0 | 0 | 0 | N/A | N/A | 360–720 held | Unknown |
| C18 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 release | Unknown |

Historical work minutes unless marked Unknown. M2.8 30–60 plus M2.9 integration 30–60, C04 priced subtotal 60–120. No separate M1.4 or M2.7 runtime estimate. Prior priced project subtotals remain 3600–6045 implementation and 4320–7365 including audit/security and release. C17 excluded. Full current totals Unknown.

## V1.5 + CHRP v1.0 • 18 Dec 2026

C04 M2.6 v1.0 DONE-DEV, G5 Owner Review. M1.1–3 and M2.1–6 developed, M1.4 and M2.7–9 pending. C04 9/13 developed (69.23%), 4 remaining, 0 fully verified. Next M2.7 receipts and unread requires separate approval. [Spec](specifications/M2.6-v1.0.md) · [Task](task-reports/M2.6-2026-12-18-01.md) · [Tests](test-reports/M2.6-2026-12-18-01.md)

M2.6 only increases provisional development 15 → 16 of 55 (29.09%). Remaining 39, verified 0/55, explicitly blocked 0, hold 1, cancelled 1 bundle. CHRP adds no product leaves. C10 remains a release blocker.

| Module | State | Active | Developed | Remaining | Verified | Dev % | Verify % | Work min | Runtime min |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| C01 | EVIDENCE-PENDING | 3 | 0 | 3 | 0 | 0 | 0 | Unknown | Unknown |
| C02 | PARTIAL | 4 | 0 | 4 | 0 | 0 | 0 | 120–300 | Unknown |
| C03 | DONE-DEV | 7 | 7 | 0 | 0 | 100 | 0 | 0 known dev | Unknown |
| C04 | PARTIAL | 13 | 9 | 4 | 0 | 69.23 | 0 | 30–60 H subtotal | 30–60 H integration |
| C05 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | Unknown | Unknown |
| C06 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 480–720 | Unknown |
| C07 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 240–420 | Unknown |
| C08 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 360–660 | Unknown |
| C09 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 480–720 | Unknown |
| C10 | TODO | 5 | 0 | 5 | 0 | 0 | 0 | 720–1080 | Unknown |
| C11 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 360–720 | Unknown |
| C12 | PARTIAL | 3 | 0 | 3 | 0 | 0 | 0 | 390–645 | Unknown |
| C13 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 180–300 | Unknown |
| C14 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 | Unknown |
| C15 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 60–120 core | Unknown |
| C16 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 540–1020 audit/security | Unknown |
| C17 | HOLD | 0 | 0 | 0 | 0 | N/A | N/A | 360–720 held | Unknown |
| C18 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 release | Unknown |

C04 M2.7 minutes Unknown. Historical 45–90 covered status and receipts together, so it cannot be assigned to receipts alone. Remaining priced pieces M2.8 30–60 and integration 30–60 give 60–120 min historical subtotal. C04 full remaining and separate runtime Unknown. Prior project work subtotal less the inseparable 45–90 allowance gives 3600–6045 min implementation and 4320–7365 min including audit/security and deployment. These historical planning subtotals omit unpriced work, including runtime, and do not measure time saved. Full project remaining Unknown.

## V1.5 • M2.5 • 18 Dec 2026

C04 M2.5 v1.0 DONE-DEV at G5 Owner Review. M1 3/4 + M2 5/9 = 8/13 (61.54%), 5 remaining, 0 fully verified. M1.4, M2.6–M2.9 remain open. Next M2.6 five message status indicators requires separate approval. Local 40 client + 34 presence passed, frontend build PASS, R1–R3 pending. [Spec](specifications/M2.5-v1.0.md) · [Task](task-reports/M2.5-2026-12-18-01.md) · [Evidence](test-reports/M2.5-2026-12-18-01.md)

Provisional Committee active 55 → 55. Only M2.5 changed development credit. Developed 14 → 15 (25.45% → 27.27%), remaining 41 → 40, confirmed VERIFIED 0/55 (0%), explicitly BLOCKED 0, HOLD 1 C17.01, CANCELLED 1 C03.X01. C10 safety remains a release blocker. No additional leaf for policy or C06/C07 acceptance.

Latest state overrides older snapshots below. C01 setup/login/basic navigation reported implemented, individual audit proof pending. C02 existing sessions, C11 QueryClient, C12–13 basic UI/layout, C15 PWA build and C16 existing safeguards are PARTIAL per STATUS and ROADMAP. C10 basic finance exists, transaction safety work TODO. A zero development numerator means no credited complete leaves. Preserve C03 seven named leaves, historical milestones and separate F programs.

| Module | State | Active | Developed | Remaining | Verified | Dev % | Verify % | Work min | Runtime min |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| C01 | EVIDENCE-PENDING | 3 | 0 | 3 | 0 | 0 | 0 | Unknown | Unknown |
| C02 | PARTIAL | 4 | 0 | 4 | 0 | 0 | 0 | 120–300 | Unknown |
| C03 | DONE-DEV | 7 | 7 | 0 | 0 | 100 | 0 | 0 known dev | Unknown |
| C04 | PARTIAL | 13 | 8 | 5 | 0 | 61.54 | 0 | 75–150 P | 30–60 H integration |
| C05 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | Unknown | Unknown |
| C06 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 480–720 | Unknown |
| C07 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 240–420 | Unknown |
| C08 | TODO | 3 | 0 | 3 | 0 | 0 | 0 | 360–660 | Unknown |
| C09 | TODO | 2 | 0 | 2 | 0 | 0 | 0 | 480–720 | Unknown |
| C10 | TODO | 5 | 0 | 5 | 0 | 0 | 0 | 720–1080 | Unknown |
| C11 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 360–720 | Unknown |
| C12 | PARTIAL | 3 | 0 | 3 | 0 | 0 | 0 | 390–645 | Unknown |
| C13 | PARTIAL | 2 | 0 | 2 | 0 | 0 | 0 | 180–300 | Unknown |
| C14 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 | Unknown |
| C15 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 60–120 core | Unknown |
| C16 | PARTIAL | 1 | 0 | 1 | 0 | 0 | 0 | 540–1020 audit/security | Unknown |
| C17 | HOLD | 0 | 0 | 0 | 0 | N/A | N/A | 360–720 held | Unknown |
| C18 | TODO | 1 | 0 | 1 | 0 | 0 | 0 | 180–300 release | Unknown |

H = historical ROADMAP work ranges unless marked P. Current estimates for historical items remain uncertain. C04 P uses MESSAGING remaining status/receipts 45–90 plus incremental 30–60 = 75–150 min implementation. Historical integration 30–60 min may overlap M1.4 and other runtime checks. Combined planning range 105–210 min (1h45–3h30) excludes unpriced checks. The older 60–150 min M2.2/M2.3 runtime allowance is separate historical context, not added. Current M2.5 runtime cost Unknown.

Provisional active work subtotal for C02, C04 implementation and C06–C15 is 3645–6135 min (60h45–102h15). C12 combines UI and language without recounting UI-C01. Including C16 audit/security and C18 deployment gives 4365–7455 min (72h45–124h15) of listed work. These mixed historical budgets may include local tests or overlap existing work. No separate runtime added. C01, C03 acceptance, C05, remaining runtime and new cross-committee verification lack complete prices. Full active project implementation and runtime totals Unknown. C17 and future programs excluded.

Permanent owner decision • Pending identity is (userId, committeeId, clientMessageId). Retain original records on switch/logout. Stop dispatch on account change, logout, revocation or lost authorization. Resume only under validated account and committee authority. M2.5 permits only the current server-authorized single committee. C06/C07 must implement and verify background processing across all authorized committees of the same account without revisiting a page. Switching must never delete, redirect or permanently pause queued work. Route each POST to its original committee under the future explicit backend contract. Test two committees, switch mid-send, access loss and restoration. These are acceptance criteria of existing C06/C07 leaves.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Current overlay supersedes historical states below. M2.4 IndexedDB pending outbox D, M2.5 NEXT. All other leaves unchanged. C04 M2.4 v1.0 DONE-DEV, G5 Owner Review. M1 3/4 and M2 4/9 give 7/13 developed, 6 remaining, 0 confirmed VERIFIED. Local 26 client + 34 presence passes, frontend build passed. R1–R3 runtime groups pending. Next M2.5 automatic retry requires separate approval. [Spec](specifications/M2.4-v1.0.md) · [Task](task-reports/M2.4-2026-12-18-01.md) · [Evidence](test-reports/M2.4-2026-12-18-01.md)

Provisional active denominator 55 → 55. Developed 13 → 14 (25.45%), remaining 42 → 41, verified 0 (0%), explicitly blocked 0, hold 1 (C17.01), cancelled 1 bundle (C03.X01). C10 remains a release risk. In-progress split and final totals Unknown. C01 has no individually evidenced completed leaf. Zero means zero credited. No F-program, policy or test double counting.

| Module | Active | Developed | Remaining | Verified | Dev % | Verification % | Remaining min |
|---|---:|---:|---:|---:|---:|---:|---|
| C01 | 3 | 0 | 3 | 0 | 0 | 0 | Unknown |
| C02 | 4 | 0 | 4 | 0 | 0 | 0 | Unknown |
| C03 | 7 | 7 | 0 | 0 | 100 | 0 | Unknown |
| C04 | 13 | 7 | 6 | 0 | 53.85 | 0 | Unknown |
| C05 | 2 | 0 | 2 | 0 | 0 | 0 | Unknown |
| C06 | 3 | 0 | 3 | 0 | 0 | 0 | Unknown |
| C07 | 2 | 0 | 2 | 0 | 0 | 0 | Unknown |
| C08 | 3 | 0 | 3 | 0 | 0 | 0 | Unknown |
| C09 | 2 | 0 | 2 | 0 | 0 | 0 | Unknown |
| C10 | 5 | 0 | 5 | 0 | 0 | 0 | Unknown |
| C11 | 2 | 0 | 2 | 0 | 0 | 0 | Unknown |
| C12 | 3 | 0 | 3 | 0 | 0 | 0 | Unknown |
| C13 | 2 | 0 | 2 | 0 | 0 | 0 | Unknown |
| C14 | 1 | 0 | 1 | 0 | 0 | 0 | Unknown |
| C15 | 1 | 0 | 1 | 0 | 0 | 0 | Unknown |
| C16 | 1 | 0 | 1 | 0 | 0 | 0 | Unknown |
| C17 | 0 | 0 | 0 | 0 | N/A | N/A | Unknown |
| C18 | 1 | 0 | 1 | 0 | 0 | 0 | Unknown |

Earlier estimates are historical. No reliable current remaining minutes. Update this overlay after each task and preserve prior snapshots.

# V1.4 • Task registry • 18 Dec 2026

[ROADMAP](ROADMAP.md) defines scope. Each ID below owns the corresponding acceptance bundle in roadmap order as of this snapshot. IDs are permanent even after reordering. New IDs require a recorded scope change. Retain old IDs as non-counting parents on splits. Module labels are historical summaries. Unchecked acceptance alone cannot establish development. Unless marked D (reported DONE-DEV), H (HOLD) or X (CANCELLED), leaves are incomplete, including partial and unknown. No full VERIFIED evidence recorded.

| Module / schedule state | Stable leaves and ownership |
|---|---|
| C01 reported developed, audit open | C01.01 inventory, C01.02 login/routes, C01.03 basic features. Individual completion Unknown |
| C02 partial | C02.01 JWT/guards, C02.02 sessions, C02.03 restoration, C02.04 credential policies |
| C03 developed, runtime pending | S1 inventory D, S2.1 visit option D, S2.2 process time D, S2.3 startup D, S3 failure isolation D, S4 recovery removal D, S5 calculations/regression D |
| C03 cancelled | C03.X01 persistent recovery bundle X per [DECISIONS](DECISIONS.md), including scanner, repair, checkpoints and exact crash tracking |
| C04 current | M1.1 inspection D, M1.2 controller D, M1.3 frontend D, M1.4 runtime compatibility |
| C04 continued | M2.1 provider D, M2.2 global cache D, M2.3 polling removal D, M2.4 IndexedDB outbox NEXT, M2.5 retry, M2.6 status icons, M2.7 receipts/unread, M2.8 catchup, M2.9 regression and closure |
| C05 TODO | C05.01 backend readiness, C05.02 integration regressions |
| C06 TODO | C06.01 ownership/API, C06.02 creation and scoping, C06.03 isolation checks |
| C07 TODO | C07.01 selection, C07.02 atomic switching |
| C08 TODO | C08.01 entitlement model, C08.02 quota enforcement, C08.03 purchase approval |
| C09 TODO | C09.01 login concurrency, C09.02 load bounds |
| C10 TODO, release blocker | C10.01 precision and reconciliation, C10.02 access and balances, C10.03 atomic operations, C10.04 financial pending queue, C10.05 safety tests |
| C11 partial | C11.01 page cache, C11.02 mutation sync excluding C04 |
| C12 mixed | C12.01 UI library, C12.02 languages, UI-C01 admin indicator |
| C13 partial | C13.01 layout modes, C13.02 role navigation |
| C14 TODO | C14.01 PDF/export |
| C15 partial | C15.01 PWA installation and cache safety |
| C16 partial | C16.01 audit and security |
| C17 hold | C17.01 private attachments H pending billing/setup approval |
| C18 TODO | C18.01 release acceptance and deployment |

## Reconciliation

- [STATUS](STATUS.md) and [TESTS](TESTS.md) preserve C03 5/5 milestones. S2 is a parent. Seven named implementation leaves replace five milestones for counting. S5.2 checks are evidence under S5. Wiring, indexes and live scenarios remain acceptance gates across C03.
- [MESSAGING](MESSAGING.md) and the [task report](task-reports/M2.2-M2.3-2026-12-18-01.md) supersede earlier NEXT and 4/13 entries. M1 3/4 + M2 3/9 = 6/13, 7 remaining, 0 verified, development 46.15%, verification 0%. M2.9 checks closure of M1.4 without recounting its runtime work.
- [v0.2](specifications/M2.2-M2.3-v0.2.md) approved at G2 per report, v0.1 historical. [Local results](test-reports/M2.2-M2.3-2026-12-18-01.md) cover 15 client + 34 presence tests and build. Browser, socket, DB and tenant acceptance pending. AUD, MSG and T references identify findings and checks only.
- V1.4 documentation adds zero product tasks. First provisional mapping of Committee bundles gives 55 active, 13 reported developed, 42 incomplete, 0 confirmed verified, 0 explicitly BLOCKED, 1 hold and 1 cancelled bundle. C10 blocks release but has no individually marked BLOCKED leaf. In-progress split Unknown. Provisional development 13/55 = 23.64%, verification 0/55 = 0%. Final totals and percentages Unknown pending finer decomposition and individual evidence, especially C01. Never add legacy totals.
- After every task update affected IDs, states, evidence, date, dependencies and estimates with STATUS and relevant schedules. Record old/new denominator and reason. Use [policy](TESTING-PROGRESS-POLICY.md). Current C04 runtime only 1h–2h30m. M2.4, module and project remaining estimates Unknown.

## Separate future register

[FUTURE](FUTURE.md) owns these provisional references. No future totals or progress confirmed. Exclude all from Committee.

| Program | Future leaves |
|---|---|
| F1 | F1.01 identity, F1.02 schema |
| F2 | F2.01 SCC foundation, SCC-C01 own connection, SCC-C02 client presence, SCC-C03 tests |
| F3 | F3.01 product enrollment UI, F3.02 connector protocol |
| F4 | F4.01 central sessions |
| F5 | F5.01 plans and payments |
| F6 | F6.01 usage and health |
| F7 | F7.01 Committee migration |
| F8 | F8.01 central integration tests |
| F9 | F9.01 universal base |
| F10 | F10.01 UDS components, F10.02 translation core, F10.03 UBS adapters |
| F11 | F11.01 product selection |
| F12 | F12.01 version management |

Cross-program references FUT-D01 distribution and FUT-D02 operations remain separate pending assignment. Optional packaging remains undecided. UI-C01 belongs only to C12. F10 extraction excludes local implementation already counted in Committee.


## UUI v1.0 - Universal UI Schedule

Date: 2026-12-18
Status: PLANNED - implementation approval pending
Parent: C12.01, C13.01, C13.02

These are implementation substeps, not new product leaves.

| ID | Scope | Parent | Minutes |
|---|---|---|---|
| UUI.01 | Existing UI architecture audit | C12.01 | 30-45 |
| UUI.02 | Colors, typography, spacing, dimensions, radius, shadows, themes and icons | C12.01 | 45-75 |
| UUI.03 | Shared Button, IconButton, Avatar, Input, Header, Modal, Card, Spinner, Table and UI states | C12.01 | 60-120 |
| UUI.04 | FullScreenLayout, MobileLayout, DesktopLayout | C13.01 | 60-120 |
| UUI.05 | useViewport, useKeyboard, safe areas and listener cleanup | C13.01 | 30-60 |
| UUI.06 | Messaging UI migration and shared token adoption | C12.01/C13.01 | 45-90 |
| UUI.07 | All remaining pages and role navigation migration | C12.01/C13.02 | 120-240 |
| UUI.08 | Legacy CSS and duplicate style cleanup | C12.01 | 30-60 |
| UUI.09 | Browser, responsive, accessibility, regression and PWA verification | C12/C13 | 60-120 |

Target structure:
- client/src/ui/tokens/
- client/src/ui/components/
- client/src/ui/layouts/
- client/src/ui/hooks/
- client/src/ui/themes/
- client/src/ui/icons/
- client/src/ui/styles/
- client/src/ui/index.js

Mandatory messaging migration:
- Move reusable design tokens, components, layouts and hooks
  into the Universal UI System.
- Keep messaging-specific styling scoped.
- Preserve message bubbles, tails, sender grouping, reply,
  selection, receipts, composer and Message Info.
- Preserve full-screen and keyboard behavior.
- Preserve API, authorization, cache, sockets and outbox.
- Remove legacy CSS only after verified migration.

Execution order:
1. Complete current MUI.02-11 testing and G5 review.
2. Review C05 integration dependencies and release blockers.
3. Obtain G2 approval for UUI implementation priority.
4. Execute UUI.01-09 in dependency order.
5. Complete G5 review and record evidence.

Planning estimate: 480-930 minutes.
Re-estimate after UUI.01.
Do not add overlapping historical UI/layout estimates.
C12.02 language and UI-C01 remain unchanged.
F10/UDS package extraction remains a separate future task.

No new active leaves or development credit.
No application implementation, Git write or deployment
authorized by this schedule update.
Existing project gates and C10 release blocker remain.



---

## F13 - Global Software Testing Center V1.0

Reference: F13-GTC-V1.0-2026-12-19
Decision date: 2026-12-19
Status: PLANNED / DEFERRED
Implementation approval: Pending
Proposed project: F:\global-testing-center

### Owner decision

Create one reusable testing infrastructure for all
current and future software products.

Supported target products:
- Committee Management
- Super Admin Software
- Software Control Center
- Business Management
- School Management
- Other future software products

### Architecture requirements

- One central testing dashboard and product registry.
- Shared frontend hosting where technically compatible.
- Shared backend runtime and product-specific adapters.
- Shared MongoDB cluster with isolated test databases.
- Separate product identities and test credentials.
- Reusable versioned testing connector and contracts.
- Product-specific API, browser, socket and PWA tests.
- Central test results, logs and regression reports.
- Synthetic test accounts and disposable test data.
- Product/version selection and environment isolation.
- No production credentials or production data.
- No cross-product data leakage.
- No arbitrary executable uploads.
- Validate shared runtime capacity and compatibility.
- Independent runtime fallback where isolation requires it.
- No paid resources without separate owner approval.

### Development schedule

| ID | Task | Minutes | State |
|---|---|---|---|
| GTC.01 | Architecture and project setup | 20-40 | TODO |
| GTC.02 | Global testing frontend | 40-60 | TODO |
| GTC.03 | Shared backend runtime | 45-75 | TODO |
| GTC.04 | Database infrastructure | 15-25 | TODO |
| GTC.05 | Universal testing connector | 45-75 | TODO |
| GTC.06 | Authentication and isolation | 30-50 | TODO |
| GTC.07 | Committee integration | 45-90 | TODO |
| GTC.08 | Testing environment deployment | 20-40 | TODO |
| GTC.09 | Regression and acceptance | 40-85 | TODO |

Total: 9 tasks, 0 developed, 0 verified.
Planning estimate: 300-540 minutes (5-9 hours).
Re-estimate after architecture and compatibility audit.

Future compatible product onboarding:
40-80 minutes provisional estimate per product.
Complex or incompatible products require re-estimation.

### Future expansion

GTC V2: automated regression, scheduling and reporting.
Historical planning estimate: 6-12 additional hours.

GTC V3: advanced load, compatibility and release testing.
Historical planning estimate: 10-20 additional hours.

V2/V3 require separate specifications and approval.

### Dependencies and counting

Coordinate with F1, F3, F8, F9, F11 and F12.
GTC provides shared infrastructure; product-specific
acceptance tests remain owned by their original tasks.
Do not double-count overlapping work.

F13 is an independent future program.
Do not add GTC tasks to Committee's 55 active leaves.
Preserve F1-F12 and all existing project gates.
No implementation, deployment or resource creation
authorized by this schedule registration.

## MUI.12 - Limited Messaging Release

Date: 2026-12-19

- Owner approved limited Messaging release to main.
- Git safety audit and fast-forward checks passed.
- Previous production commit:
  b7f2fa0ace5d1dbe06529ca1a774dffee2bfd428
- New main commit:
  b4b79b9c9d20835e3c55c686a7e15ac76ba5a0e2
- Verified remote rollback branch:
  backup/pre-messaging-20261219-120149
- GitHub main push and remote verification PASS.
- Owner reports updated mobile messaging looks good
  and works correctly.
- Additional messaging improvements deferred.
- Formal cross-device acceptance remains unverified.
- Independent Render deployment logs not reviewed.
- Rollback branch is a code backup, not a DB backup.
- C10 release blocker remains ACTIVE.
- Full production certification not granted.
- Deployed Member login issue remains unverified.

Committee progress remains:
55 active, 20 developed, 35 remaining, 0 fully verified.
Development: 36.36%.
C04: 13/13 DONE-DEV.
No additional product leaf credit.

Next: C05 dependency and backend readiness review.
UUI.01-09 remains planned under C12/C13.
F13 remains deferred.



## MED.01 | 19 Dec 2026 | G5 Owner Review

Company documentation only. [Master registry](ECOSYSTEM-REFERENCE.md). Current counts supersede historical snapshots. C17.01 hold and C03.X01 cancelled excluded. UUI.01-09 overlay only. P04 F13 separate.

Module | Active | Developed | Remaining | Verified
---|---:|---:|---:|---:
C01 | 3 | 0 | 3 | 0
C02 | 4 | 0 | 4 | 0
C03 | 7 | 7 | 0 | 0
C04 | 13 | 13 | 0 | 0
C05 | 2 | 0 | 2 | 0
C06 | 3 | 0 | 3 | 0
C07 | 2 | 0 | 2 | 0
C08 | 3 | 0 | 3 | 0
C09 | 2 | 0 | 2 | 0
C10 | 5 | 0 | 5 | 0
C11 | 2 | 0 | 2 | 0
C12 | 3 | 0 | 3 | 0
C13 | 2 | 0 | 2 | 0
C14 | 1 | 0 | 1 | 0
C15 | 1 | 0 | 1 | 0
C16 | 1 | 0 | 1 | 0
C17 | 0 | 0 | 0 | 0
C18 | 1 | 0 | 1 | 0


## P01 core priority | Execution r2.0 | 19 Dec 2026

C05.01 awaiting approved revision and acceptance criteria. [Evidence](task-reports/C05.01-readiness-r2-2026-12-19.md). C05 0/2, C06 0/3, C07 0/2, C11 0/2 credited. P01 developed 20/55, verified 0/55, remaining 35. P04 unchanged 0/9.


## P01 V1.6 | 19 Dec 2026 | Group G2 pending
C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0 DRAFT. One group authorization required. Independent Device Switching decision recorded, implementation and tests pending. C10 active. Developed 20/55, verified 0/55, remaining 35. C05 0/2, C06 0/3, C07 0/2, C11 0/2. Documentation checks only. See F:\committee-management\docs\development\task-reports\P01-G2-v1.0.md and F:\committee-management\docs\development\test-reports\P01-G2-v1.0.md.


## P01 V1.6 | 19 Dec 2026 17:58:57 IST | G5 Owner Review
Single conditional G2 granted for C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0. Supersedes pending G2 and DRAFT labels. All nine DONE-DEV. C05 2/2, C06 3/3, C07 2/2, C11 2/2. Developed 29/55 (52.73%), remaining 26, formally verified 0/55. Independent Device Switching PASS on three isolated Chrome profiles. Nine task runners, 56/56 regression tests, account and messaging runtime, review Vite build PASS after corrections. Physical acceptance and deployed Member login open. C10 active. No production clearance. Stop at group G5. Start 17:38:35 IST. Remaining project effort unknown.
Reports F:\committee-management\docs\development\task-reports\P01-G5-v1.0.md and F:\committee-management\docs\development\test-reports\P01-execution-v1.0.md.

Module | Active | Developed | Remaining | Verified
---|---:|---:|---:|---:
C01 | 3 | 0 | 3 | 0
C02 | 4 | 0 | 4 | 0
C03 | 7 | 7 | 0 | 0
C04 | 13 | 13 | 0 | 0
C05 | 2 | 2 | 0 | 0
C06 | 3 | 3 | 0 | 0
C07 | 2 | 2 | 0 | 0
C08 | 3 | 0 | 3 | 0
C09 | 2 | 0 | 2 | 0
C10 | 5 | 0 | 5 | 0
C11 | 2 | 2 | 0 | 0
C12 | 3 | 0 | 3 | 0
C13 | 2 | 0 | 2 | 0
C14 | 1 | 0 | 1 | 0
C15 | 1 | 0 | 1 | 0
C16 | 1 | 0 | 1 | 0
C17 | 0 | 0 | 0 | 0
C18 | 1 | 0 | 1 | 0

## CFD V1.1 - Final Approved Implementation Overlay

Marker: CFD-V1.1-FINAL-APPROVED
Registered: 2026-12-21 12:57:18

Owner authorized financial functionality from Reference Design V2
with mandatory preservation of the existing expandable-box UI.

Admin: 3 financial boxes.
Member: 6 financial boxes.
Authenticated role separation required.

All 15 CFD implementation steps are mapped to existing
C10/C12/C13 requirements with C11 reuse.

Specification:
F:\committee-management\docs\development\specifications\CFD-V1.1-APPROVED.md

Phase A: PowerShell registration.
Phase B: Codex substantive implementation.
Phase C: PowerShell and ChatGPT review.

Existing official schedule and task IDs preserved.
No additional leaf credit.

Baseline: 29/55 developed, 26 remaining, 0 verified.
C10 release blocker remains active.

Implementation pending.
No production clearance.


## CFD V1.1 Phase B | 2026-12-21 13:17:52 IST | partial G5
- [x] Local dashboard 3/6 roles, reports, scoped reads, atomic posting and recovery. Build passed, unit 61/61, isolated CFD and C11 passed. See [task](task-reports/CFD-2112.md) and [tests](test-reports/CFD-2112.md).
- [ ] C10.01–05 release blocker active. Confirm ledger mapping, calendar, rounding, opening balances, assessments, allocations and reversals. Outage gates and separate post-deployment physical review pending.
- C12/C13 reuse, C11 unchanged credit. Project 29/55 developed, 0 verified, 26 remaining. No V4 leaf changes. No production clearance.

## CFD V1.3 - Final Consolidated Registration

Marker: CFD-V1.3-CONSOLIDATED-FINAL-APPROVED

Owner approved consolidated financial rules, lifecycle,
loan approval, missed installment policy, month-wise
outstanding interest, deposit form, permanent receipts,
Universal UI and bilingual language system.

Authoritative project references:

- docs/client/COMMITTEE-RULES.md
- docs/development/specifications/CFD-V1.3-CONSOLIDATED-FINAL.md
- docs/development/specifications/CFD-RECEIPT-DESIGN-LOCK-V1.0.md

Client-facing editable Word rulebook:
docs/client/Committee_Rules_Hindi_V1.3.docx

Schedule overlays:
- CFD-LC.01 through CFD-LC.19
- CFD-RC.01 through CFD-RC.09
- UUI-CFD.01 through UUI-CFD.11

FINAL DESIGN LOCK:
Light lavender mobile page.
Purple rounded header.
White rounded member and calculation cards.
Cream outstanding interest region with square corners,
full parent-card width and zero additional horizontal inset.
Shared left, middle and right calculation columns.
Default Hindi + English; optional English Only.
Same calculation layout in deposit and both receipt views.

Read the consolidated contract and design lock before coding.
These references supersede conflicting earlier proposals.

Status: OWNER APPROVED - IMPLEMENTATION PENDING.
Registration grants no automatic task completion credit.
Preserve official task registry and C10 release blocker.

## CFD V1.3 Phase B | 21 Dec 2026 16:29:26 IST | G5 partial
- [x] New lifecycle, scoped approval, A01 deposit, receipt, dashboard, monthly reports, local build and isolated regression checks. 72/72 unit and integration tests on final Node run. Separate CFD13 synthetic replica/browser suite passed. [Task report](task-reports/CFD13.md) and [test evidence](test-reports/CFD13.md).
- [ ] C10.01–05 remain incomplete pending historical reconciliation, edge cases, authorized corrections, payout rules and outage/release review. C10 release blocker active. Separate physical acceptance pending. C11 reused, no additional C12/C13 credit.
- Official V4 unchanged. Developed 29/55 (52.73%), verified 0/55, remaining 26. No extra LC, RC or UUI leaves. Actual 00:30:49 from request timestamp. Remaining unknown. No production clearance.

## 22 Dec 2026 | DAILY-COLLECTION-V1.0 | G5 review
- [x] P01 CFD-LC.17 / UUI-CFD.07 Admin dashboard extension implemented and tested. See [task](task-reports/DAILY-COLLECTION-V1.0.md) and [tests](test-reports/DAILY-COLLECTION-V1.0.md).
- [ ] Separate Notification/Advertisement region absent in active React Home. Combined placement and physical acceptance pending. V4 before and after 29/55 developed, 0/55 formally verified, 26 remaining. C10 remains blocked.

## 22 Dec 2026 | DASH-NOTIFY-MOBILE-V1.2 | G5 partial
- [x] DASH-NOTIFY.01–04 scope review, before capture, panel, ribbon and two carousel themes using local fallback visuals. .05 authorized Member vote works. .06 priority and selected slide restoration. .07 editable configuration. .08 build, 76 tests and responsive Chrome evidence.
- [ ] Committee and SCC publishing feeds, campaign media and destinations, owner visual acceptance, physical review and legacy messaging timeout remain open. V4 P01 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. Reuse C11.01/02 and C12.01/02 under UUI-CFD.07/08. C10 remains blocked.
- Reports in docs/development/task-reports/DASH-NOTIFY-MOBILE-V1.2.md and docs/development/test-reports/DASH-NOTIFY-MOBILE-V1.2.md.

## DASH-NOTIFY.08 | 22 Dec 2026 | G5 gesture correction
- [x] Owner correction supersedes visible ad controls in V1.2. Gesture and keyboard navigation retained, counter and arrow UI removed. Member vote and dashboard regression passed. See docs/development/task-reports/DASH-NOTIFY.08-GESTURE.md and docs/development/test-reports/DASH-NOTIFY.08-GESTURE.md.
- [ ] G5 visual review of new captures. P01 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. No new leaf, deployment or C10 clearance. Prior limitations remain.

## DASH-NOTIFY V1.3 | 22 Dec 2026 | G5 partial
- [x] P01 DASH-NOTIFY.05–08, C11/C12 reuse. One dashboard for scoped approvals, review requests, committee notices, SCC content and gesture ads. Local SCC journal, authenticated delivery and compatible Universal UI 1.3.0 tested. 81/81 automated, build and isolated browser checks passed.
- [ ] C10 correction approvers, threshold, reversal, cancellation and posting require owner policy. Physical review, G5 visual acceptance and production infrastructure pending. Previous limitations retained. No deployment.
- P02 F10.01 and P05 F1.02, F2.01, F3.02, F8.01 and F12.01 partial scope only. See universal-ui/ROADMAP.md and scc/ROADMAP.md. P01 V4 unchanged 29/55 developed (52.73%), verified 0/55, remaining 26 (47.27%). No additional credit.
- Evidence in docs/development/task-reports/DASH-NOTIFY-V1.3.md and docs/development/test-reports/DASH-NOTIFY-V1.3.md. Synthetic G5 gallery in docs/development/test-reports/DASH-NOTIFY-V1.3/index.html.

## C10 DEPOSIT CORRECTION FINANCIAL INTEGRITY V1.0 | 22 Dec 2026 | G5 partial
- [x] C10.01/.02/.03/.05 scoped progress. Frozen active Member electorate including affected requester, ceil(N/2), no Admin bypass. Current A01 principal-only adjustments, compensation, atomic operation receipts, audit, dashboard sync, history and effective reports. 89/89 automated, build, synthetic replica and Chrome checks passed.
- [ ] C10 release blocker remains. Owner rules needed for historical or closed periods, other categories, manual review resolution and terminal rejection. Physical and production acceptance remain separate. No extra master leaves. P01 V4 before and after 29/55 developed (52.73%), verified 0/55, remaining 26 (47.27%).
- [Task and file list](task-reports/C10-DEPOSIT-CORRECTION-V1.0.md) · [Tests](test-reports/C10-DEPOSIT-CORRECTION-V1.0.md) · [G5 gallery](test-reports/C10-DEPOSIT-CORRECTION-V1.0/index.html).

## RECOVERY-EXPENSE | 22 Dec 2026 | C10 overlay, G5
- [x] Admin expense posting, immutable active Member split in paise, committee and personal capital, available cash, daily and monthly reports, filtered Admin and Member history and role manuals. Local development only.
- [ ] SCC Super Admin Manual Book — P05 follow-up. Document SCC permissions and operating instructions after SCC scope review.
- [ ] SCC Advertisement Management — P05 follow-up. Review campaign management against existing DASH-NOTIFY delivery before separately authorized implementation.
- [ ] C10 release blocker and earlier limitations retained. P01 V4 unchanged 29/55 developed, 0/55 verified, 26 remaining. No new leaf credit.
- [Task](task-reports/RECOVERY-EXPENSE.md) · [Tests](test-reports/RECOVERY-EXPENSE.md).

## C10-V2.0 | 22 Dec 2026 | G5 Owner Review
- [x] C10.01/.02/.03/.05 scoped progress. Admin request and separate Apply, dynamic active Member voting, immutable adjustments for installment, current interest, fine, principal repayment and expense. Existing C10.04 client queue remains separate. No unattended correction replay.
- [x] Final 98/98 automated tests, PWA build, isolated transaction, browser and live history checks passed after recorded retries.
- [ ] C10 remains release-blocking. Preserve original assessed dues, arrears, legacy locks and negative-balance safeguards pending any separate financial decisions. G5, production topology, outage and physical cross-device review outstanding.
- P01 V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. No new master leaves.
- [Specification](specifications/C10-V2.0.md) · [Task](task-reports/C10-V2.0.md) · [Tests](test-reports/C10-V2.0.md)

## C10.01 / CFD-LC.16 | 22 Dec 2026 | G5
- [x] Versioned summary receipt and repayment reconciliation. 35/35 focused tests and isolated correction API passed. Synthetic difference INR 0.00. C10-V2.0 dynamic active decisions retained.
- [ ] Legacy evidence and settlement authority outstanding. C10 release blocked. P01 29/55 developed, 0/55 formally verified, 26 remaining. [Task](task-reports/C10.01-CFD-LC.16-20261222.md) and [tests](test-reports/C10.01-CFD-LC.16-20261222.md).

## C10.01 / CFD-LC.16 and C10.02 | 22 Dec 2026 | G5
- [x] Historical exit deferral recorded. Empty profit pools preserve inactive capital. Settlement mirror, offset and scoped access checks passed. 44/44 focused plus isolated API. [Task](task-reports/C10-EXIT-20261222.md) and [tests](test-reports/C10-EXIT-20261222.md).
- [ ] Post-deactivation future income allocation and actual legacy evidence pending. C10 release blocked. P01 29/55 developed, 0/55 formally verified, 26 remaining.

## C10-EXIT recovery | 22 Dec 2026 | G5
- [x] C10.01 / CFD-LC.16 and C10.02 checkpoint recovered. 34/34 targeted checks and 3 isolated API runs passed. No controller changes. [Evidence](test-reports/C10-EXIT-20261222.md)
- [ ] Future allocation after deactivation and authorized legacy evidence pending. C10 release blocked. P01 29/55 developed, 0/55 formally verified, 26 remaining.

## C10.02-PROFIT-20261222 | 22 Dec 2026 | G5
- [x] Inactive contributors retain future interest and fine shares weighted by cumulative paid installments. Exit policy question resolved. Expense roster unchanged. 48/48, isolated API, Chrome and PWA build passed. [Task](task-reports/C10.02-PROFIT-20261222.md) and [tests](test-reports/C10.02-PROFIT-20261222.md).
- [ ] Legacy evidence and C10.03–05 release gates outstanding. C10 blocked. V4 29/55 developed, 0/55 verified, 26 remaining.

## C10.02 dynamic amendment and C10.03 | 22 Dec 2026 | G5
- [x] Scoped C10.02-DYNAMIC-20261222. Frozen equal expenses include inactive Members. Recorded future projected profits and actual maturity adjustments. 53/53, PWA, Chrome, replica PASS after duplicate import fix. Historical 48/48 separate. [Task](task-reports/C10.02-DYNAMIC-20261222.md) and [tests](test-reports/C10.02-DYNAMIC-20261222.md).
- [x] Scoped C10.03-ATOMIC-20261222 after C10.02. Rollback, API restart, replay, concurrent spend and ledger checks passed. [Task](task-reports/C10.03-ATOMIC-20261222.md) and [tests](test-reports/C10.03-ATOMIC-20261222.md).
- [ ] Legacy basis reconciliation, C10.04 client queue, C10.05 safety and release checks remain. C10 release blocked. P01 V4 29/55 developed, 0/55 formally verified, 26 remaining.

## C10.04-RECOVERY-20261222 | 22 Dec 2026 | G5 Owner Review
- [x] Scoped queue recovery, receipt-first retry, postcommit dashboard refresh, account and committee isolation. 68/68, PWA, Chrome crash/restart, API restart and multi-tab regression passed after two initial runtime failures. [Task and checkpoints](task-reports/C10.04-RECOVERY-20261222.md) and [test evidence](test-reports/C10.04-RECOVERY-20261222.md).
- [ ] C10.05 requires separate authorization. Hardware power-loss acceptance, legacy reconciliation and release gates remain. C10 release blocked. P01 V4 29/55 developed, 0/55 verified, 26 remaining.

## C10.05-SAFETY-20261222 | 22 Dec 2026 | G5 Owner Review pending
Scoped PASS after fixes. 70/70 automated, PWA build and eight isolated API/replica scenarios including Chrome passed. Physical power loss NOT RUN. Actual legacy evidence BLOCKED. C10 release BLOCKED. V4 P01 29/55 developed, 0/55 formally verified, 26 remaining. C11.01/02 remain DONE-DEV, acceptance pending. [G5 checklist](C10-RELEASE-CHECKLIST.md), [task](task-reports/C10.05-SAFETY-20261222.md), [tests](test-reports/C10.05-SAFETY-20261222.md).

## 22 Dec 2026 | Resource Quota V1 and dashboard review | G5 pending
- [x] C08.02 scoped hard cap only. Five real committees per Admin. Two creation surfaces and two-process last-slot test PASS. [Task](task-reports/C08.02-QUOTA-V1-20261222.md) and [tests](test-reports/C08.02-QUOTA-V1-20261222.md).
- [ ] C08.01 verified entitlement source, remaining C08.02 subscription and independent Member limits, C08.03 purchase approval remain open. No expiry, downgrade or inactive Member policy inferred.
- [x] C11.01/02 readiness PASS, existing DONE-DEV. C12.01 and C13.01/02 dashboard slice PASS. [Dashboard task](task-reports/C11-C13-DASHBOARD-20261222.md) and [tests](test-reports/C11-C13-DASHBOARD-20261222.md). Broader UI and language work remains.
- V4 P01 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. No whole task promoted. C10 release BLOCKED. Owner G5 pending.

### Demo Committee schedule overlay | OWNER-DEMO-COMMITTEE-20261222
Registered for planning only, 0/7 implemented here. After required core work and verification, before final release, subject to separate scope. Synthetic sandbox outside real Committee storage and quota. No real records, payments, subscription changes, notifications or cross-Admin data.
- [ ] DCS.01 Architecture and security boundaries.
- [ ] DCS.02 Synthetic financial fixtures covering supported modules.
- [ ] DCS.03 Demo selection at display position 0, retain database identity.
- [ ] DCS.04 Read-only Admin and Member exploration.
- [ ] DCS.05 Isolated practice and reset.
- [ ] DCS.06 Financial and security verification including quota exclusion.
- [ ] DCS.07 Universal Demo Engine preparation.

## OWNER-C08-G5-ENTITLEMENT-20261222

Date: 2026-12-22
Authority: Project Owner

### C08.02 Scoped G5 Acceptance

- APPROVED: Real committee hard-cap implementation.
- Maximum five real committees per Admin.
- Fifth committee allowed; sixth and above prohibited.
- Atomic concurrent creation protection accepted.
- Frontend capacity display accepted.
- Reusable quota engine V1.0 accepted.
- Reported evidence: 72/72 automated tests,
  eight isolated runtime scenarios and PWA build PASS.
- Acceptance applies only to the completed hard-cap scope.
- Full C08.02 remains partial.

### C08.01 Development Authorization

- APPROVED: Verified Subscription Entitlement Contract.
- APPROVED: Secure SCC provider integration.
- Preserve reusable resource quota architecture.
- Review existing SCC source before implementation.
- No fabricated subscription grants or fallback entitlement.

### Subscription Rules

- Committee No. 0: Free pre-built Demo Committee.
- Committee No. 1 through 5: Paid subscription only.
- Committee No. 6 and above: Prohibited.
- Demo Committee does not consume purchased quota.
- Effective real committee limit:
  min(verified purchased quota, 5).
- Zero purchased quota allows zero real committees.
- Each real committee has an independent Member quota.
- Software Control Center is the subscription authority.
- Available slot never means free subscription.

### Scope Restrictions

- Purchased quota enforcement remains pending.
- Member quota enforcement remains pending.
- Demo implementation remains pending.
- No expiry, grace, downgrade or inactive-member
  policy inferred.
- No production deployment or real payment authorized.
- C10 release blocker remains unchanged.
- Official V4 P01 progress remains 29/55 developed,
  0/55 whole tasks formally verified, 26 remaining.
- Scoped G5 acceptance is not whole-task completion.


## C08.01-ENTITLEMENT-V1-20261222 | 22 December 2026 | Steps 35.6–35.8
- [x] C08.01 product-side V1 provider and synthetic contract tests PASS. 102/102, five isolated regressions and PWA build. G5 Owner Review pending. [Task](task-reports/C08.01-ENTITLEMENT-V1-20261222.md), [tests](test-reports/C08.01-ENTITLEMENT-V1-20261222.md), [guide](C08-PROVIDER-GUIDE.md), [wire contract](specifications/C08-ENTITLEMENT-WIRE-V1.0.md).
- [ ] P05 authority, verified mappings, cross-instance revision/revocation and transactional paid activation pending. OWNER-C08-G5-ENTITLEMENT-20261222 accepts only C08.02 hard cap. C08.01 and full C08.02 partial. No Member enforcement, payment, Demo or existing-access changes. C10 release BLOCKED. P01 V4 29/55 developed, 0/55 whole tasks formally verified, 26 remaining.

## UIR.01–09 | UI Preview V1.0 | Owner directive 22 Dec, review 23 Dec 2026
Local milestone overlay. V4 P01 remains 29/55 developed, 0/55 whole tasks formally verified, 26 remaining. No new task credit. C08.01 G5 pending, C08.02 hard cap only accepted, C10 release BLOCKED.
- [x] UIR.01 inventory, dependency and design audit, verified external backup.
- [x] UIR.02 shared UI and role navigation. UIR.03 four Admin / six Member categories and shared financial calculation regression.
- [x] UIR.04 History, receipts and reports. UIR.05 dashboard notices and gesture-only promotion area. UIR.06 messaging recovery and interactions.
- [x] UIR.07 scoped switching, shared language selector and translated application copy. UIR.08 isolated Chrome matrix, local evidence gallery and regression checks.
- [ ] UIR.09 final pre-push HOLD. Local manifest and plan prepared. Live remote comparison BLOCKED. Owner visual, language and exact Git review pending. No Git writes or release.
- [Milestone](task-reports/UIR-V1-20261222.md) · [Tests](test-reports/UIR-V1-20261222/TESTS.md) · [Gallery](test-reports/UIR-V1-20261222/index.html) · [Preview hold](test-reports/UIR-V1-20261222/PREVIEW.md)

## UIR.12 | 23 Dec 2026 | Recovery complete, DONE-DEV pending G5
Owner direct resume under V1.6.1. Daily latest green in middle, total black at right. Member shared quote with zero rows, IST date and green collapsed payment. 4 Admin and 6 Member cards. No new financial rules. Build and isolated Chrome passed. Initial regression 160/168, rerun 172/172. V4 29/55 developed, 0 verified, 26 remaining. C10 release hold. React Query final integration unverified. Physical and cross-device review deferred. See task-reports/UIR.12.md and test-reports/UIR.12/index.html.

## UIR.12 | Permanent Universal Financial Calculation Design Lock | 23 Dec 2026
G2 owner directive for full-bleed #FFF0DB. DONE-DEV, G5 pending. Shared wrapper uses parent tokens, no unrelated padding changes. Build and both isolated CFD13 runs passed, 120/120 cream cases with exact 0px left and right, 10/10 absent when empty. V4 remains 29/55 developed, 0 verified, 26 remaining. C10 active. React Query final integration unverified. See task-reports/UIR.12-lock.md and test-reports/UIR.12-lock/edges.csv.

## UIR.12 | Universal Financial Calculation & Print Standard V1.1 | 23 Dec 2026
Direct Owner G2 mandatory presentation correction. DONE-DEV, G5 Owner visual and language review pending. Permanent AGENTS, DECISIONS and receipt lock apply to all nested amounts. Shared component for Daily, Committee Details, Committee Balance, reports, loan summaries, Next Installment, payments and receipts. Unchanged ledger, receipts, React Query and isolation. 172/172, builds and three final isolated runs passed. 552 measured nested groups including 54 browser print carries. Initial print overlap fixed. No built-in PDF export claim. See task-reports/UIR.12-V1.1.md and test-reports/UIR.12-V1.1/index.html. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 and C10 hold remain. No release, Git or remote authorization.


## UIR-RESTART-RECOVERY-20261223 | Local recovery verification

- Restored two corrupted source files after unexpected PC restart.
- Original corruption preserved in external recovery backup.
- Exact latest pre-crash file contents cannot be guaranteed.
- Source integrity scan: 160 files, zero empty or null-byte files.
- Isolated Vite production build and PWA generation PASS.
- C11.01 and C11.02 scoped runtime verification PASS.
- Admin seven and Member six authorized preload requests verified.
- Warm cache, cold retry, role isolation and selective synchronization PASS.
- Financial preview, next installment and full financial runtime PASS.
- Current selected automated regression: 179/179, zero failures.
- Additional entitlement and publication tests passed in full workspace.
- Universal Calculation V1.1: 552 groups, 6624 recorded checks, zero failures.
- Fresh dashboard captures: four Admin and six Member.
- Available browser-generated print PDFs: 34.
- Evidence manifest: 286 files verified before subsequent additions.
- Git remote main and preview matched local HEAD b4b79b9 at inspection.
- Preliminary secret scan: zero matches; not a complete security audit.
- Candidate selection remains provisional.
- Separate candidate-only dependency/build/runtime verification pending.
- Owner visual and language acceptance pending.
- Hosted review database, restricted access and Render configuration unverified.
- Temporary review release remains HOLD.
- No Git staging, commit, merge, push or deployment performed.
- C08.01 G5 pending; C10 production release BLOCKED.
- Official V4 remains 29/55 developed, 0/55 formally verified, 26 remaining.
- No new financial policy, subscription activation or production clearance.

Evidence:
F:\Committee-Recovery\Final-Release-Evidence-20261223-102912

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: Exact candidate verification and hosted review safety.
EXECUTOR: Terminal Cell and Owner review.
CODEX REQUIRED: NO for routine verification.
AUTHORIZATION: Local preparation only.
GATE: Separate Owner Release Review before Git writes or deployment.


## R22.06 – R24 | 23 Dec 2026 | Local PASS, release HOLD
Owner MASTER TASK authorized temporary review preparation only. R22.05G Atlas and synthetic account evidence owner-supplied. R22.06 restricted gateway, R23 single-origin Render plan and R24 local candidate prepared. 6 access and 9 regression checks passed, review build and two-tab Chrome passed after corrections. No hosted verification. V4 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 pending, C10 production blocked. See [task](task-reports/R24.md), [tests and failures](test-reports/R24.md) and [exact candidate](test-reports/R24-manifest.csv). This supersedes prior pending local candidate status only.


## UIR.13 | 23 Dec 2026 | DONE-DEV · G5 Owner Review pending

Owner-authorized .01–.02 and .04–.10 completed locally. .03 cancelled, notification area preserved. Restored register, Expense and Add record, English non-navigation UI, scoped expandable labels, Home selection and seconds clock. Card reports and safe ledger deduction presentation implemented. Original opening and liabilities remain visible whenever needed. 250/250 automated tests, isolated Chrome, replica tests and PWA build passed after corrections. [Task](task-reports/UIR.13.md) and [tests](test-reports/UIR.13.md). V4 unchanged at 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 remains pending. C10 release blocker active. No Git writes or deployment.


## UIR.13.11–15 | 23 Dec 2026 | G5 review · narrow layout exception open

Owner directive “UIR.13.11–15 — Final Owner Approved Corrections” authorizes implementation and isolated testing. [Universal lock V1.1](design-locks/UNIVERSAL-LANGUAGE-FINANCIAL-DISPLAY-LOCK-V1.1.md) supersedes earlier conflicting language and display rules. .11–13 implemented, .14 three loan rows and authoritative interest implemented with a 320px large-value constraint, .15 checks executed. All headings, subheadings, buttons and navigation names are English. Hindi mode uses Hindi content in receipts and expandable interiors. Non-navigation UI remains English. No ledger changes. 250 automated tests passed, Chrome and PWA build ran successfully. The large interest example wraps on 320px in both modes. G5 acceptance pending before new R24 verification. V4 remains 29/55 developed, 0/55 formally verified and 26 remaining. C10 release blocker active. [Task](task-reports/UIR.13.11-15.md) · [Tests](test-reports/UIR.13.11-15.md).


## UIR.13.16 | 23 Dec 2026 | DONE-DEV · G5 pending

Owner directive “UIR.13.16 — Final Owner Financial Display Corrections” A–D. IST five-day window and six Member Details rows with inline count, pre-expense subtotal and signed expense implemented. Active and inactive allocations matched the ledger. No accounting, collection or payout rule changes. 260/260 automated tests, isolated Chrome and PWA passed after test reruns. Prior 320px extreme-loan wrap remains open. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C10 production hold remains. [Task](task-reports/UIR.13.16.md) and [tests](test-reports/UIR.13.16.md).


## F13 / P04 - GTC Architecture V1.1 | 2026-12-24

Marker: F13-GTC-V1.1-OWNER-APPROVED

Owner approved Option C: Unified GTC Architecture V1.1.

Canonical architecture:
[Design Lock](design-locks/GTC-ARCHITECTURE-V1.1.md)

Apply this architecture revision to the existing GTC.01-09
schedule. Preserve all task IDs, states and project gates.

Single Render Service is the initial target where safe and
compatible. Preserve isolated runtime expansion, separate
test databases and production isolation.

The historical estimate requires re-estimation at GTC.01.
V2/V3 remain separately approved future versions.

Documentation approval only. Implementation and deployment
remain pending. No task progress credit.


## UIR.13 V2.1 | 26 Dec 2026 | G5 partial, release held
Direct owner scope A–G. Local date slots, upcoming lifecycle and dashboard, automatic authenticated selection, report activity and UI fixes. 267/267 unit tests, PWA, isolated Chrome/replica including multi-tab, quota, receipt, expense and correction checks passed after fixes. No live SCC binding, creation unavailable outside synthetic tests. Verified multi-membership contract missing. Dependency severity unknown. C10, G5 and R24 remain open. V4 unchanged 29/55 developed, 0/55 VERIFIED, 26 remaining. [Scope and exact files](task-reports/UIR13-V21.md) · [Runs, failures and Terminal sequence](test-reports/UIR13-V21.md).


## UIR.13 V2.1 remaining A–F | Temporary Testing Quota V1.0 | 26 Dec 2026
G2 direct owner scope. DONE-DEV in disposable test runtime, G5 pending. Explicit synthetic Admin allowlist only, five committees, 15 memberships per committee, 75 aggregate, zero charge. Inactive rows and matured committees retain capacity. No production activation, paid services, mobile matching or automatic migration. Shared login by authenticated invitation and explicit acceptance, local financial identities, independent selection, scoped revocation. First link rotates password and revokes sessions. Shared Admin resets blocked. Real SCC stays scheduled for C08. 270/270 automated checks, PWA, quota, membership, Chrome, replica, message, correction, receipt and geometry runs passed after fixes. V4 unchanged 29/55 developed, 0/55 formally VERIFIED, 26 remaining. C10, dependency review and R24 release holds remain. [Task and exact files](task-reports/UIR13-V21-AB.md) · [Evidence and failures](test-reports/UIR13-V21-AB.md).

## UIR.13 V2.2 | 26 Dec 2026 | DONE-DEV • G5 pending

Owner approved 01–18 on preview/messaging-ui, JPEG and video confirmed in F:\Committee-Recovery. Supersedes ordinary 60-second background and 300-second inactivity PIN prompts. Real lock signals, restart, revocation, explicit lock, enrollment, offline safeguards and session limits remain. Header and animated dashboard share scroll and theme. Original Login plus separate recovery. Profile identity only, committee actions in Settings. Retain scoped query cache through app switches. Next Installment shows the projected window without paid status. Scoped XLSX and paginated PDF exports. See design-locks/UIR13-V22.md and task-reports/UIR13-V22.md.
- [x] Local implementation and targeted verification 01–17. Native 270/270, PWA build and isolated reruns passed. See test-reports/UIR13-V22.md for all attempts, files, timing and limits.
- [ ] G5 owner review. Physical Android, native status icons, OS lock, installed app, Excel desktop, hosted cold start and real provider acceptance outstanding. V4 29/55 developed, 0/55 verified, 26 remaining. No additional schedule credit. SCC, dependency and C10 holds remain. No main or production authorization.

## UIR.13 V2.2.1 | 26 Dec 2026 | G5 pending
Owner corrections 01–08 DONE-DEV. Native displacement drives parallel header, art, theme and continuous Bell color. JPG primary references, continuous fade, confined motion, automatic/manual slides. Login prose removed. Daily finals share the heading token and installment rows share Member Balance dividers. No financial or authentication changes. See design-locks, test-reports and task-reports/UIR13-V22.md. Native 270/270, PWA, gesture, credential and 120 installment captures PASS. Android physical acceptance pending. V4 29/55 developed, 0/55 verified, 26 remaining. No main or production access. C10, dependency and SCC holds continue.

## UIR.13 V2.2.3 | 27 December 2026 | G5 pending

Owner scoped 01-12 and pinned package approval. V1.6.1, DTRP, UIR13-V22 design lock and test report apply. Admin and Member native document scroll, half-speed ad, white transition starting halfway, bell and clock, full upper surface. Verified browser matrix, 272 tests + 6 gateway tests, PWA and Android sync passed. Failed timeline, inset alignment and outdated gateway fixtures corrected. Android assembleDebug 9009, missing JDK 21 and SDK 36. Physical acceptance, native API, system icons and hosted revision pending. No whole-task credit. V4 developed 29/55, verified 0/55, remaining 26. C10, SCC, dependency and main holds continue. See task-reports/UIR13-V22.md and test-reports/UIR13-V22.md.

### V2.2.3-12 | Superseding delivery receipt | 27 Dec 2026 09:12 IST
Owner separately approved scoped git add, commit and review push. Automatic review issue resolved. 70 audited paths, git diff --cached --check 0, commit and git push origin HEAD:refs/heads/preview/messaging-ui exit 0. HEAD, origin tracking and live remote d1f9a624eb8af48df904e6232583dc818c55866f. Main unchanged b4b79b9c9d20835e3c55c686a7e15ac76ba5a0e2. No production action. Render / and /api/health 200 after push, deployed SHA and authenticated behavior unknown. About 19 min from initial recovery. Physical review and APK pending. See F:\Committee-Recovery\UIR223-2727\refs-after.txt and commands.txt. Remaining time unknown.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: V2.2.3-08/09/11/12 provision JDK 21 and SDK 36, verify hosted revision and test debug APK
EXECUTOR: POWERSHELL
REASON: Toolchain and existing Gradle checks, followed by owner device review
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for software installation or substantial download only
CHATGPT INSTRUCTION: Use an already provisioned host or seek installation approval. Follow task-reports/UIR13-V22.md, do not relaunch Codex for routine checks. Keep main HOLD.
## V2.2.3 08-12 | 27 Dec 2026 | Android follow-up
Direct owner request to audit all 70 files and continue native debug delivery. SHA d1f9a624eb8af48df904e6232583dc818c55866f already present on preview/messaging-ui locally and remotely. git diff-tree, Compare-Object, Get-FileHash 70/70 match delivery, git diff --check clean, git grep sensitive patterns no matches, no caches or unrelated staged files. Main b4b79b9c9d20835e3c55c686a7e15ac76ba5a0e2 unchanged. No duplicate Git operation. No tracked edits. Public / and /api/health HTTP 200 without deployed SHA evidence. node --test client/tests/nativeBridge.test.js server/tests/dashboardPanel.test.js 3/3, zero skips. Gradle wrapper matches published 8.14.3 SHA256. See F:\Committee-Recovery\UIR223-2727\android-followup\files.txt, refs.txt, before.txt (77 verified copies) and state.txt. Specs and native architecture unchanged. V4 29/55 developed, 0/55 verified, 26 remaining. No APK. Prior 9009, JDK 21 and SDK 36 absent. Initial JDK installation rejected by automatic approval review. Separate software permission and Google SDK license acceptance requested. No emulator or machine PATH changes. C10 and production holds remain.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: V2.2.3-08/09/11/12 Android debug build and device tests
EXECUTOR: POWERSHELL
REASON: Known toolchain and existing Gradle tasks
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for installation and SDK license
CHATGPT INSTRUCTION: Confirm outstanding approvals before downloads. Follow UIR13-V22 task report using isolated user folders. No new Codex task for routine checks.
## UIR.13 V2.2.4 | 27 Dec 2026 | G5
- [x] 01-07 development, tests, review push and debug APK. Direct owner G2 targeted 01-08. V1.6.1, DTRP, V22 design lock, owner phone findings. P01 29/55 developed, 0/55 verified, 26 remaining. C10, main and production HOLD.
- [ ] 08 WAITING FOR OWNER MOBILE VERIFICATION. Confirm Render revision first. HTTP 200 at / and /api/health lacks SHA. Local and remote preview/messaging-ui 8e4fadcbffc8657c8b9d562b5cc75f4ada53f9c9. No ADB interface. No phone root cause or acceptance claimed.
- See task-reports/UIR13-V224.md and test-reports/UIR13-V224.md. Recovery F:\Committee-Recovery\UIR224-1352. 274 + 6 tests, PWA, review and offline debug builds pass. Browser restart helper shadowing failed once then corrected, resume and profile reruns passed.
## UIR.14 V1.5 | 28 Dec 2026 | G2 direct | in progress
Owner directive and acceptance matrix in design-locks/UIR14-V15.md. Overlay only, 16 modules x five proposed checks (A contract, B implementation, C integration, D automated regression, E acceptance evidence). P01 29/55 developed, 0/55 formally verified, 26 remaining. C10 release hold. V224 owner reports login, smooth scroll, icon contrast and opacity PASS. APK divider remains open.
## UIR.14 V1.5 | 28 Dec 2026 | Local review candidate
Direct owner G2 plus later clarifications. Overlay 16 planned modules, 80 proposed checks, no added C01–C18 task credit. V4 P01 remains developed 29/55, formally verified 0/55, development remaining 26. Previous V224 four owner checks accepted separately. Active members only for both counts, name-change voting preserved, OTP fully deferred. C10, production and main HOLD.
Local features and limitations in task-reports/UIR14.md. Tests in test-reports/UIR14.md. 279 selected unit tests, 6 review access, isolated real Chrome and synthetic replica suites passed after documented corrections. Physical checks pending. SCC support delivery, real email, real push, legal/domain and deployment revision not verified. Final Android v2 signature, application ID, server URL, build fingerprint and delivery checksum verified. Local delivery F:\Committee-Recovery\UIR14-20261228-2208\delivery\Committee-UIR14-review-debug.apk
SHA256 C28438BB90E4E63A28F97A9168D0D5711D261CC9BAF93DC3366A17FCAC62BEBA
Review Git write blocked by automatic approval review at staging pending separate approval. No staged changes. HEAD and last live preview SHA 8e4fadcbffc8657c8b9d562b5cc75f4ada53f9c9. G5 not granted.
## UIR.14 V1.6 | 29 December 2026 | 5 scoped corrections
V1.5 review baseline confirmed locally at 83e4c54b73e452dc7b8a1e81104f9f65ca3776dc on preview/messaging-ui. Supersedes the older pending V1.5 Git note. Owner direct G2 V1.6, new Git authorization required. No changes to main or production.
C01 full mobile profile with initials and regular name. C02 Android-only text fitting and equal gaps. C03 global header only on Home. C04 Add Member opens irrespective of quota availability, no change to eligibility, grants or quota. C05 only the member-row status is English-only. No OTP work. See design-locks/UIR14-V16.md, task-reports/UIR14-V16.md and test-reports/UIR14-V16.md.
279/279 selected tests, gateway 6/6, before/after Chrome matrices, role and membership integration, PWA build passed. One CSS-only regression failed before harness correction and passed on re-entry. Android physical review separate. V4 P01 29/55 developed, 0/55 formally verified, 26 remaining. No new official count, no owner acceptance. Existing C10, external email, background push and SCC holds retained.

## UIR.14 V1.7 | 29 December 2026
UIR.14 V1.7 | G2 owner directive | Android Home native bridge and symmetric text spacing only. P01 29/55 developed, 0/55 verified, 26 remaining. G5 pending. 279 + 6 passed. Browser identical 16/16. Physical runtime and deployed SHA pending. C10 HOLD. See task-reports/UIR14-V17.md and F:\Committee-Recovery\UIR14-V17-20261229-1103/FINAL.md. Next CHATGPT coordinates owner Git approval and PowerShell review release.

## UIR.14 V1.7 Fast App | 30 Dec 2026 | G5 partial
Separate from the Dec 29 clock correction. Local overlay .01 Connection, .02 Progress, .03 Lock, .04 Navigation, .05 Secondary and Help, .06 encrypted pages, .07 scoped change reconciliation. Local implementation and selected tests only. Physical acceptance, Add Member owner review, deployed identity, native secure storage and full synchronization coverage remain open. No new V4 task credit. P01 29/55 developed, 0/55 verified, 26 remaining. C10, Main and Production HOLD. See task-reports/UIR14-V17-FAST.md and test-reports/UIR14-V17-FAST.md.

## UIR.14 V1.8 corrections | 31 Dec 2026 | engineering handoff
Separate local overlay for C01–C10 corrections under Owner V1.8 V1.0 and Hybrid V3.0. Physical V1.7 review accepted 8 of 15 checks. C01 network, C02 compact unlock, C03 real restricted shell, C04 startup, C05 read-only data, C06 prefetch, C07 Settings groups, C08 full-screen Help, C09 invitation removal and C10 receipt grouping integrated locally. Targeted evidence only. Terminal validation and APK, native storage assurance, complete event replay and physical acceptance pending. P01 29/55 developed, 0/55 verified, 26 remaining. No official task credit. Existing C10 release blocker, Main and Production HOLD. See task-reports/UIR14-V18.md and test-reports/UIR14-V18.md.

## UIR.14 V1.8 | C10.03 Atomic verification correction | 31 Dec 2026
Direct targeted owner instruction, V1.8 offline decision preserved. Only server/tests/atomicWorker.mjs changed in executable code. The fresh worker previously used an enrollment-only login for deposits. It now enrolls via the real auth/pin endpoint and uses the issued session. No production or client changes. Original terminal-20261231-131328 failure preserved. Corrected isolated --atomic and --ua exit 0. Interruption 73 and replay 0 unchanged. Native assertion absent on rerun. No release credit. P01 29/55 developed, 0/55 verified, 26 remaining, C10 HOLD.
