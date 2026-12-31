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

## 18 Dec 2026 | C04 M2.9 v1.0 | Attempt 02 | G5 Owner Review

- [ ] M2.9 PARTIAL–BLOCKED at G4. Real isolated MongoDB 7.0.37 replica set, production PWA, live API, Socket.IO and Chrome checks passed. 139 unique checks, 0 final failures, 0 skips. IN05/09 actual second device and mobile remain open. Offline auth retry, socket reauthorization and stale committee delivery guards added. M1.4 conditional approval remains gated and no work credited. No Git or deployment actions.
- Current overlay replaces previous MongoDB blocker and estimate. Provisional project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 hardware 30–60 min after setup, M1.4 review 15–30 min conditional. Setup and total project unknown. Full registry rows and prior evidence retained.
- [Task](task-reports/M2.9-2026-12-18-02.md) · [Tests and commands](test-reports/M2.9-2026-12-18-02.md) · [Spec](specifications/M2.9-v1.0.md)

## 18 Dec 2026 | C04 Messaging DONE-DEV | G5 Owner Review

- [x] M2.9 v1.0 IN01–10 completed under owner PWA amendment. Real Chrome profiles, tabs, responsive and touch emulation, isolated replica set. [Task](task-reports/M2.9-2026-12-18-03.md) · [Runs](test-reports/M2.9-2026-12-18-03.md)
- [x] M1.4 v1.0 MC01–04 compatibility completed. Offline-revoked session now returns to login after HTTP confirmation on reconnect. [Spec](specifications/M1.4-v1.0.md) · [Task](task-reports/M1.4-2026-12-18-01.md) · [Runs](test-reports/M1.4-2026-12-18-01.md)
- C04 M1.1–4 + M2.1–9 = 13/13 developed (100%), 0 remaining, 0 verified. Project provisional 18 → 20/55 (36.36%), 35 remaining, 0 verified (0%), 0 development blocked, 1 hold, 1 cancelled bundle. Current 36 focused + 8 browser/integration scenarios passed, 0 final failures/skips. Production/PWA build PASS. Previous 139 reused without adding to current runs.
- [ ] Post-deployment owner acceptance remains separate. Physical mobile and cross-device testing not performed. C10 release blocker remains. No production clearance, Git write or deployment. Owner review precedes separate Git decisions. C05 backend integration remains unopened.
- [Read-only Dashboard audit](task-reports/TANSTACK-DASHBOARD-2026-12-18-01.md). Earlier status, checkboxes and estimates below are historical for C04.

## AUTH-01–03 v1.0 | 18 Dec 2026 | G5 Owner Review

- [x] Local Member/Admin login verification, distinct safe error feedback and accessible password visibility. Deployed Member failure unresolved. Offline reproduced the same fallback.
- [x] Admin Members menu reset and Edit share scoped validation, bcrypt, transactional session revocation and post-commit disconnect. Member login and reset require transaction support. 106/0/0 current checks and production/PWA build PASS.
- [ ] If deployed failure persists, owner review should record only HTTP status, request timing, service reachability and app version. Never share credentials, headers, request bodies, storage or unredacted network exports.
- Evidence toward C01.02, C02.01–04 and C09.01 only. No new active or completed leaves. Project provisional 20/55 developed (36.36%), 35 remaining, 0 verified. C04 remains 13/13 DONE-DEV. No deployment, Git write or TanStack changes.
- [Spec](specifications/AUTH-01-03-v1.0.md) · [Task](task-reports/AUTH-01-03-2026-12-18-01.md) · [Evidence](test-reports/AUTH-01-03-2026-12-18-01.md)


## MED.01 | 19 Dec 2026 | G5 Owner Review

[V4 registration](ECOSYSTEM-REFERENCE.md) completed for documentation only. G5 Owner Review. P01 20/55 developed, 35 remaining, 0 verified. C10 remains ACTIVE. Messaging exception unchanged. Next C05.01 review pending approval.


## P01 core priority | Execution r2.0 | 19 Dec 2026

Registered MED.01 approval and P01 priority. [C05.01 gate](task-reports/C05.01-readiness-r2-2026-12-19.md). Documentation only.


## P01 V1.6 | 19 Dec 2026 | Group G2 pending
C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0 DRAFT. One group authorization required. Independent Device Switching decision recorded, implementation and tests pending. C10 active. Developed 20/55, verified 0/55, remaining 35. C05 0/2, C06 0/3, C07 0/2, C11 0/2. Documentation checks only. See F:\committee-management\docs\development\task-reports\P01-G2-v1.0.md and F:\committee-management\docs\development\test-reports\P01-G2-v1.0.md.


## P01 V1.6 | 19 Dec 2026 17:58:57 IST | G5 Owner Review
Single conditional G2 granted for C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0. Supersedes pending G2 and DRAFT labels. All nine DONE-DEV. C05 2/2, C06 3/3, C07 2/2, C11 2/2. Developed 29/55 (52.73%), remaining 26, formally verified 0/55. Independent Device Switching PASS on three isolated Chrome profiles. Nine task runners, 56/56 regression tests, account and messaging runtime, review Vite build PASS after corrections. Physical acceptance and deployed Member login open. C10 active. No production clearance. Stop at group G5. Start 17:38:35 IST. Remaining project effort unknown.
Reports F:\committee-management\docs\development\task-reports\P01-G5-v1.0.md and F:\committee-management\docs\development\test-reports\P01-execution-v1.0.md.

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

## R22.06 – R24 | 23 Dec 2026 | Local PASS, release HOLD
Owner MASTER TASK authorized temporary review preparation only. R22.05G Atlas and synthetic account evidence owner-supplied. R22.06 restricted gateway, R23 single-origin Render plan and R24 local candidate prepared. 6 access and 9 regression checks passed, review build and two-tab Chrome passed after corrections. No hosted verification. V4 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 pending, C10 production blocked. See [task](task-reports/R24.md), [tests and failures](test-reports/R24.md) and [exact candidate](test-reports/R24-manifest.csv). This supersedes prior pending local candidate status only.


## UIR.13 | 23 Dec 2026 | DONE-DEV · G5 Owner Review pending

Owner-authorized .01–.02 and .04–.10 completed locally. .03 cancelled, notification area preserved. Restored register, Expense and Add record, English non-navigation UI, scoped expandable labels, Home selection and seconds clock. Card reports and safe ledger deduction presentation implemented. Original opening and liabilities remain visible whenever needed. 250/250 automated tests, isolated Chrome, replica tests and PWA build passed after corrections. [Task](task-reports/UIR.13.md) and [tests](test-reports/UIR.13.md). V4 unchanged at 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 remains pending. C10 release blocker active. No Git writes or deployment.


## UIR.13.11–15 | 23 Dec 2026 | G5 review · narrow layout exception open

Owner directive “UIR.13.11–15 — Final Owner Approved Corrections” authorizes implementation and isolated testing. [Universal lock V1.1](design-locks/UNIVERSAL-LANGUAGE-FINANCIAL-DISPLAY-LOCK-V1.1.md) supersedes earlier conflicting language and display rules. .11–13 implemented, .14 three loan rows and authoritative interest implemented with a 320px large-value constraint, .15 checks executed. All headings, subheadings, buttons and navigation names are English. Hindi mode uses Hindi content in receipts and expandable interiors. Non-navigation UI remains English. No ledger changes. 250 automated tests passed, Chrome and PWA build ran successfully. The large interest example wraps on 320px in both modes. G5 acceptance pending before new R24 verification. V4 remains 29/55 developed, 0/55 formally verified and 26 remaining. C10 release blocker active. [Task](task-reports/UIR.13.11-15.md) · [Tests](test-reports/UIR.13.11-15.md).


## UIR.13.16 | 23 Dec 2026 | DONE-DEV · G5 pending

Owner directive “UIR.13.16 — Final Owner Financial Display Corrections” A–D. IST five-day window and six Member Details rows with inline count, pre-expense subtotal and signed expense implemented. Active and inactive allocations matched the ledger. No accounting, collection or payout rule changes. 260/260 automated tests, isolated Chrome and PWA passed after test reruns. Prior 320px extreme-loan wrap remains open. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C10 production hold remains. [Task](task-reports/UIR.13.16.md) and [tests](test-reports/UIR.13.16.md).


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
## UIR.13 V2.2.4 | 27 Dec 2026 | G5
- [x] 01-07 development, tests, review push and debug APK. Direct owner G2 targeted 01-08. V1.6.1, DTRP, V22 design lock, owner phone findings. P01 29/55 developed, 0/55 verified, 26 remaining. C10, main and production HOLD.
- [ ] 08 WAITING FOR OWNER MOBILE VERIFICATION. Confirm Render revision first. HTTP 200 at / and /api/health lacks SHA. Local and remote preview/messaging-ui 8e4fadcbffc8657c8b9d562b5cc75f4ada53f9c9. No ADB interface. No phone root cause or acceptance claimed.
- See task-reports/UIR13-V224.md and test-reports/UIR13-V224.md. Recovery F:\Committee-Recovery\UIR224-1352. 274 + 6 tests, PWA, review and offline debug builds pass. Browser restart helper shadowing failed once then corrected, resume and profile reruns passed.
## UIR.14 V1.5 | 28 Dec 2026 | Local review candidate
Direct owner G2 plus later clarifications. Overlay 16 planned modules, 80 proposed checks, no added C01–C18 task credit. V4 P01 remains developed 29/55, formally verified 0/55, development remaining 26. Previous V224 four owner checks accepted separately. Active members only for both counts, name-change voting preserved, OTP fully deferred. C10, production and main HOLD.
Local features and limitations in task-reports/UIR14.md. Tests in test-reports/UIR14.md. 279 selected unit tests, 6 review access, isolated real Chrome and synthetic replica suites passed after documented corrections. Physical checks pending. SCC support delivery, real email, real push, legal/domain and deployment revision not verified. Final Android v2 signature, application ID, server URL, build fingerprint and delivery checksum verified. Local delivery F:\Committee-Recovery\UIR14-20261228-2208\delivery\Committee-UIR14-review-debug.apk
SHA256 C28438BB90E4E63A28F97A9168D0D5711D261CC9BAF93DC3366A17FCAC62BEBA
Review Git write blocked by automatic approval review at staging pending separate approval. No staged changes. HEAD and last live preview SHA 8e4fadcbffc8657c8b9d562b5cc75f4ada53f9c9. G5 not granted.
## UIR.14 V1.6 | 29 December 2026 | 5 scoped corrections
V1.5 review baseline confirmed locally at 83e4c54b73e452dc7b8a1e81104f9f65ca3776dc on preview/messaging-ui. Supersedes the older pending V1.5 Git note. Owner direct G2 V1.6, new Git authorization required. No changes to main or production.
C01 full mobile profile with initials and regular name. C02 Android-only text fitting and equal gaps. C03 global header only on Home. C04 Add Member opens irrespective of quota availability, no change to eligibility, grants or quota. C05 only the member-row status is English-only. No OTP work. See design-locks/UIR14-V16.md, task-reports/UIR14-V16.md and test-reports/UIR14-V16.md.
279/279 selected tests, gateway 6/6, before/after Chrome matrices, role and membership integration, PWA build passed. One CSS-only regression failed before harness correction and passed on re-entry. Android physical review separate. V4 P01 29/55 developed, 0/55 formally verified, 26 remaining. No new official count, no owner acceptance. Existing C10, external email, background push and SCC holds retained.

## UIR.14 V1.7 Fast App | 30 Dec 2026 | G5 partial
Separate from the Dec 29 clock correction. Local overlay .01 Connection, .02 Progress, .03 Lock, .04 Navigation, .05 Secondary and Help, .06 encrypted pages, .07 scoped change reconciliation. Local implementation and selected tests only. Physical acceptance, Add Member owner review, deployed identity, native secure storage and full synchronization coverage remain open. No new V4 task credit. P01 29/55 developed, 0/55 verified, 26 remaining. C10, Main and Production HOLD. See task-reports/UIR14-V17-FAST.md and test-reports/UIR14-V17-FAST.md.

## UIR.14 V1.8 corrections | 31 Dec 2026 | engineering handoff
Separate local overlay for C01–C10 corrections under Owner V1.8 V1.0 and Hybrid V3.0. Physical V1.7 review accepted 8 of 15 checks. C01 network, C02 compact unlock, C03 real restricted shell, C04 startup, C05 read-only data, C06 prefetch, C07 Settings groups, C08 full-screen Help, C09 invitation removal and C10 receipt grouping integrated locally. Targeted evidence only. Terminal validation and APK, native storage assurance, complete event replay and physical acceptance pending. P01 29/55 developed, 0/55 verified, 26 remaining. No official task credit. Existing C10 release blocker, Main and Production HOLD. See task-reports/UIR14-V18.md and test-reports/UIR14-V18.md.
