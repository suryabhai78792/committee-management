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
