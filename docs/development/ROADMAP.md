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

# Master implementation schedule
Each checkbox is an acceptance item, not permission to execute. Estimates remaining effort only; re-estimate after inventory. Do not double-count M2 and cache/messaging dependencies. Preserve task IDs. DONE-DEV means reported implementation, not production certification.

## C01 Setup and basic app — DONE-DEV / audit
- [ ] Inventory client/server scripts, lockfiles, env names, Atlas isolated environments, seed safeguards, git ignore, no secret exposure.
- [ ] Verify basic Admin/Member login, routes, member blank-page fix, router flags, local/cloud API base URL, error/loading states.
- [ ] Verify committee name, member CRUD (add/edit/delete/active/properties), deposits/history, settings/activity/download routes. Preserve existing features. No real deletion until data retention policy.

## C02 Secure auth/session — PARTIAL (2–5h)
- [ ] Verify JWT HS256 id/sid/role, active user, Session expiry/revocation, bcrypt, rate limit, role guards and tenant checks on every endpoint.
- [ ] Verify device UUID/name, separate sessions, multi-device login, session list and revoke single/all authorized sessions; remote logout event and HTTP enforcement, expiry timer, socket per-packet revalidation.
- [ ] Verify AuthContext restoration, stale request protection, cross-tab token changes, 401 matching token, cache clear, offline logout limitations, no redirect before verified session. Handle rejected socket auth by verified HTTP check; distinguish temporary network from invalid session.
- [ ] Test password reset/registration policy (central later), input validation, rate limits, no credentials in logs. No public Super Admin registration.

## C03 Simplified presence — DONE-DEV, live tests pending
- [x] S1 dependency inventory; S2.1 new visit option; S2.2 process timestamp integration; S2.3 simplified startup; S3 permanent failure isolation; S4 obsolete recovery removal; S5 calculation and regression checks (reported).
- [ ] Verify presenceVisit, presenceMonthly, presenceCalculations, presenceOperation, presenceTransaction, presenceWriteManager, presenceEngine, presenceConnection, presenceLifecycle, sessionDisconnect and server startup wiring. Preserve current policy in DECISIONS.
- [ ] Verify latest/current visit model and monthly model scoped by admin/software/month, unique indexes, legacy version handling. Audit old unique admin index and missing softwareId, old history and scheduler files; no destructive cleanup without explicit migration plan.
- [ ] Test live multi-device, visibility, reconnect <=120s, graceful/abrupt disconnect, session revoke, DB outage/retry, duplicate operation, month split, crash lazy replacement, unaffected admin continues. Check no DB heartbeat writes and no startup recovery scan.
- [ ] CANCELLED: persistent recovery checkpoint/generation, startup scanner/gate, independent scanner, persistent failure records, repair dashboard, exact crash time, advanced recovery audit. Do not resurrect.

## C04 Messaging compatibility and event foundation — CURRENT (see MESSAGING)
- [x] M1.1 source verification; M1.2 backend group controller; M1.3 frontend compatibility/build; M2.1 shared SocketProvider build.
- [ ] M1.4 runtime compatibility; M2.2–M2.9 as detailed in MESSAGING. Current remaining 2h57m–5h43m historical estimate, revise after audit.

## C05 Backend integration gate — TODO
- [ ] Verify controller/schema/routes/socket contract, error handler, DB connection readiness, session/role isolation, index existence, transaction support; test in isolated DB with synthetic users.
- [ ] Run all relevant unit/API/socket/browser regressions; test no old private leak, no duplicate receipt, no startup scan. Report readiness; obtain separate approval before restart/push.

## C06 Multiple committees — TODO (8–12h)
- [ ] Define Admin owns many committees, Member scoped to one (future change explicit); create/list/rename/select endpoints and indexes; migrate existing single committee references without loss.
- [ ] Settings create button near rename; capacity display; server authorization for every domain route, helper, aggregation, socket room, file, notification, export. No implicit findOne admin when selected committee required. No auto-create on read.
- [ ] Validate committee ownership, membership, active status, ID tampering, cross-tenant tests. Preserve old IDs and data. Test admin with 3 committees and two separate admins.

## C07 Committee switcher — TODO (4–7h)
- [ ] Explicit selected committee persisted safely per user; authorized list; default selection; invalid/deleted selection handling.
- [ ] Switch atomically UI/cache keys/socket rooms; cancel old requests, reject late events, clear prior view; no data bleed. Preserve pending messages/finance in original scope. Test rapid switches, multi-tab and reload.

## C08 Entitlements & Resource Quota — TODO (6–11h)
- [ ] Define subscription per resource, local provider interface now, SCC adapter later; plans/usage/limits/add-ons screens. Example 3/3 committees, 6/15 members; show capacity before create/add.
- [ ] Server checks plan expiry, features, capacity, atomic conditional counter+create transaction, unique request ID, concurrency. Pending purchase no grant; downgrade no deletion. Decide inactive/archive/reuse/expiry policy before implementation.
- [ ] Manual purchase verification, approval idempotency, audit, no browser-trusted prices or quotas; test concurrent last-slot creation, renew/expire, downgrade, denied cross-tenant access.

## C09 Load management & login concurrency — TODO (8–12h)
- [ ] Benchmark bcrypt/CPU/RAM/DB pool; bounded concurrent login slots with continuous queue, timeout/max length, rate limits, overload response, no automatic login retry; protect existing sessions.
- [ ] Bound expensive queries, pagination, indexes, pool, timeouts, payload sizes, retry/backpressure and metrics; no fixed slot count without benchmark. Test 100/500/1000 synthetic users in approved environment, report latency/error/CPU/memory, avoid production load.

## C10 Financial transaction safety — TODO high priority (12–18h)
- [ ] Audit existing Deposit/Loan/Interest/Transaction models, all create/edit/delete/repay paths, numeric precision and validation; decide integer minor units or Decimal128 migration, rounding and effective dates. Define balance formulas and reconcile existing totals.
- [ ] Scope all member IDs to selected committee, including addInterest; prevent overpayment, negative/invalid amounts, unauthorized edits. Member own history vs committee aggregate separate; member sees committee balance without others' private details.
- [ ] Immediate ACID transaction for deposit/loan/repay/interest/adjustment/edit/delete (audit/reversal policy); unique scoped operation ID, request hash/body conflict, result stored atomically, retry same ID, ambiguous commit status lookup. No batch delay for money.
- [ ] Client IndexedDB pending requests scoped user/committee, no secrets, pending/confirmed/failed UI, automatic safe retry, confirmed balance only; postcommit events and missed event reconciliation. Storage loss before server receipt not recoverable.
- [ ] Test concurrent duplicates, partial write rollback, DB outage, ambiguous commit, retry, edit/delete/reversal, month/year, interest rate history/effective dates, cross-tenant, audit integrity, exact balance reconciliation. No live financial data tests.

## C11 General cache & event synchronization — PARTIAL (6–12h excluding M2)
- [ ] Inventory all API calls Home/Layout/Members/Deposit/History/More; query keys user/role/committee/period; preload required data on verified login/app start, cache memory, avoid repeated tab calls, no periodic full sync.
- [ ] Mutations update only changed records/aggregates via postcommit events; targeted invalidation only when necessary; incremental catchup, race/dedup/version, missed events, reconnect, logout clear. Avoid staleTime causing stale financial display. Test 2 rapid deposits/members within 2min, two devices, cache eviction, scope switch.

## C12 UI & language — TODO/PARTIAL (UI 4h30m–7h30m; language 2h–3h15m)
- [ ] Portable src/ui/{components,layouts,themes,tokens,icons,styles,index.js}; reusable forms/buttons/tables/dialogs/menu/error/loading, accessible keyboard/touch/long press; no business/API deps. Preserve visual requirements and role nav.
- [ ] src/i18n/{core,providers,hooks,formatters,locales/en,locales/hi,index.js}; common/authentication/subscription/errors/committee namespaces, product config default Hindi/support English, preference/fallback, date/time/number/INR, backend errors/PDF translation; load only needed namespaces. Actual translations, no duplicate engines.
- [ ] UI-C01 Client Admin mobile/desktop real socket indicator (15–25m); green ready/amber connecting/red disconnected, accessible label, no fake DB health. Member indicator optional decision. Test reconnect/hidden/expired session.

## C13 Mobile/desktop layout — PARTIAL (3–5h)
- [ ] Two modes only; mobile toggle desktop view, desktop default, responsive tables/navigation. Mobile header profile left, Hindi weekday/date/month/year, divider bold HH:MM:SS AM/PM, bell right, committee title; desktop blue title left, real status/calendar/date/clock/bell/profile right. One shared 1s clock, no API per second.
- [ ] Admin Home/Deposit/Member; Member Home/History; bell unread99+ opens messages; settings/history/download/activity role checks. Test narrow/wide, keyboard, touch, overflow, mode persistence.

## C14 PDF/download — TODO (3–5h)
- [ ] Audit existing CSV; server PDF generation (pdfkit proposed), admin all authorized records/member own, date filters, exact totals, Hindi font support, safe filenames, access control, pagination/large export. Test generated file contents and unauthorized export.

## C15 PWA and distribution — PARTIAL (1–2h core)
- [ ] Verify manifest standalone/portrait/scope, identical 192/512 icons, service worker static assets only, no private API caching, update/offline behavior, logout and stale bundle. Install mobile and desktop test. Optional Play Store TWA/Capacitor and desktop Tauri/Electron separate future decision; reuse React code, not rewrite by default.

## C16 Audit/security — PARTIAL (audit3–5h; final security6–12h)
- [ ] Actor/action/resource/time audit, redact secrets, scoped access, retention; financial changes and subscription approvals, session events. Validate CORS/helmet/sanitize, JWT, XSS, CSRF as applicable, injection, rate limit, file upload, tenant isolation, dependency audit; no force upgrade. Backup/restore test, migration dry-run, rollback plan, threat model.

## C17 Attachments — HOLD (6–12h after approval)
- [ ] Cloudflare R2 billing/setup approval; private bucket, signed URLs, scoped access, Sharp image processing, multer limits/MIME validation, AWS S3 SDK, cleanup/retention. Profile photo old/new messages; Admin changes member, member cannot change own, Admin own now future SCC lock. Payment screenshot thumbnail/full zoom; no public URLs. Test unauthorized access, oversized/invalid uploads. Do not create paid resources now.

## C18 Final integration/release — TODO (3–5h deployment plus tests)
- [ ] Full regression, security/load/DB/socket/browser/PWA, migration/backup/rollback, env config and deployment health, Render hosting sleep caveat. Review git diff, no secrets, version/tag/release notes, staging then production only with approval. Document known limitations and support/runbook. No push/restart/deploy without owner approval.

## Future programs
F1–F12 and UDS/UBS/base detailed in FUTURE.md. Indicators SCC-C01/02/03 mandatory. Old estimates Committee96–149h, SCC78–120h, integration24–36h, tests24–36h, base/UI48–90h, total270–430h historical only, overlapping; do not sum with current estimates or present as exact remaining time. Re-estimate bottom-up after audit.


## v1.2 execution overlay (all original C01–C18/F1–F12 retained)
Each implementation leaf task must have a stable ID, approved spec revision, acceptance tests, dependencies, scope, effort estimate and task report; do not count this process overlay as new product scope. For C04 M2.2/M2.3 see specifications/M2.2-M2.3-v0.1.md (DRAFT, audit → owner approval → implement/test → review). Do not start next task until approval. UI-C01 and SCC-C01/02/03 remain in their original schedules. All future additions use same gates; no implicit approval of historical or deferred scope.


## G0 findings reconciled at G1 • 18 Dec 2026

These references annotate existing work without adding leaf tasks or changing schedules. C04 remains 4/13 reported development complete with full acceptance pending. [v0.2 draft](specifications/M2.2-M2.3-v0.2.md) awaits G2.

| Existing module | Findings and disposition |
|---|---|
| C01 / T01 | AUD-16 resolved by inspection. Axios ^1.7.9 permits locked and installed 1.21.1. No upgrade requested. |
| C03 / T03 | AUD-12 cover active discard-on-permanent-failure separately from historical manual recovery tests. AUD-13 review standalone unique admin index against software scope before migration. Preserve simplified presence and cancelled recovery scope. |
| C04 M2.2/M2.3 / T04 | AUD-01 remove polling. AUD-02 remove post-send GET. AUD-03 add shared listener. AUD-04 bind session from AuthContext because ready omits it. AUD-05 retain authorized scope during temporary disconnect. AUD-06 preserve RAM ID behavior, defer durable pending UI. |
| C06/C07 / T05 | AUD-08 replace implicit single-committee selection and read-time creation under future approved tenant design. |
| C10 / T08 | **High-priority release blocker.** AUD-09 atomic writes and reconciliation. AUD-10 separate committee total from personal aggregates. AUD-14 review member/deposit hard deletion with C01/C16 retention and reversal policy. |
| C11 / T09 | AUD-07 general page cache migration remains outside C04. |
| C02/C13 / T02,T10 | AUD-11 reconcile missing monthlyInstallment in public user with Member Home under a separate approved contract. |
| C05/C18 / T01–T13 | AUD-15 add missing executable coverage within owning tasks and require integration evidence before release. |


## V1.3 • 18 Dec 2026 • C04 M2.2/M2.3 v0.2

- [x] C04 M2.2 and M2.3 DONE-DEV under v0.2. AUD-01 through AUD-06 addressed locally. C04 6/13 developed, full verification pending. Keep M1.4 and M2.4–M2.9 open. C10 remains a high-priority release blocker.

[Task report](task-reports/M2.2-M2.3-2026-12-18-01.md) • [Local evidence](test-reports/M2.2-M2.3-2026-12-18-01.md). Allow 01h 00m–02h 30m for separate runtime verification after approval.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

- [x] M2.4 durable pending outbox development. Depends on M2.1–M2.3. OB01–05 local, runtime outstanding. C04 M2.4 v1.0 DONE-DEV, G5 Owner Review. M1 3/4 and M2 4/9 give 7/13 developed, 6 remaining, 0 confirmed VERIFIED. Local 26 client + 34 presence passes, frontend build passed. R1–R3 runtime groups pending. Next M2.5 automatic retry requires separate approval. [Spec](specifications/M2.4-v1.0.md) · [Task](task-reports/M2.4-2026-12-18-01.md) · [Evidence](test-reports/M2.4-2026-12-18-01.md)

## V1.5 • M2.5 • 18 Dec 2026

- [x] M2.5 automatic retry development after M2.4. RT01–05 local, runtime open. C04 M2.5 v1.0 DONE-DEV at G5 Owner Review. M1 3/4 + M2 5/9 = 8/13 (61.54%), 5 remaining, 0 fully verified. M1.4, M2.6–M2.9 remain open. Next M2.6 five message status indicators requires separate approval. Local 40 client + 34 presence passed, frontend build PASS, R1–R3 pending. [Spec](specifications/M2.5-v1.0.md) · [Task](task-reports/M2.5-2026-12-18-01.md) · [Evidence](test-reports/M2.5-2026-12-18-01.md)

Permanent owner decision • Pending identity is (userId, committeeId, clientMessageId). Retain original records on switch/logout. Stop dispatch on account change, logout, revocation or lost authorization. Resume only under validated account and committee authority. M2.5 permits only the current server-authorized single committee. C06/C07 must implement and verify background processing across all authorized committees of the same account without revisiting a page. Switching must never delete, redirect or permanently pause queued work. Route each POST to its original committee under the future explicit backend contract. Test two committees, switch mid-send, access loss and restoration. These are acceptance criteria of existing C06/C07 leaves.

H = historical ROADMAP work ranges unless marked P. Current estimates for historical items remain uncertain. C04 P uses MESSAGING remaining status/receipts 45–90 plus incremental 30–60 = 75–150 min implementation. Historical integration 30–60 min may overlap M1.4 and other runtime checks. Combined planning range 105–210 min (1h45–3h30) excludes unpriced checks. The older 60–150 min M2.2/M2.3 runtime allowance is separate historical context, not added. Current M2.5 runtime cost Unknown.

Provisional active work subtotal for C02, C04 implementation and C06–C15 is 3645–6135 min (60h45–102h15). C12 combines UI and language without recounting UI-C01. Including C16 audit/security and C18 deployment gives 4365–7455 min (72h45–124h15) of listed work. These mixed historical budgets may include local tests or overlap existing work. No separate runtime added. C01, C03 acceptance, C05, remaining runtime and new cross-committee verification lack complete prices. Full active project implementation and runtime totals Unknown. C17 and future programs excluded.

## V1.5 + CHRP v1.0 • 18 Dec 2026

- [x] M2.6 five indicators, source development. ST01–03 local, runtime open. C04 M2.6 v1.0 DONE-DEV, G5 Owner Review. M1.1–3 and M2.1–6 developed, M1.4 and M2.7–9 pending. C04 9/13 developed (69.23%), 4 remaining, 0 fully verified. Next M2.7 receipts and unread requires separate approval. [Spec](specifications/M2.6-v1.0.md) · [Task](task-reports/M2.6-2026-12-18-01.md) · [Tests](test-reports/M2.6-2026-12-18-01.md)

C04 M2.7 minutes Unknown. Historical 45–90 covered status and receipts together, so it cannot be assigned to receipts alone. Remaining priced pieces M2.8 30–60 and integration 30–60 give 60–120 min historical subtotal. C04 full remaining and separate runtime Unknown. Prior project work subtotal less the inseparable 45–90 allowance gives 3600–6045 min implementation and 4320–7365 min including audit/security and deployment. These historical planning subtotals omit unpriced work, including runtime, and do not measure time saved. Full project remaining Unknown.

## V1.5 + CHRP v1.0 • M2.7 • 18 Dec 2026

- [x] M2.7 development, RC01–06 local. C04 M2.7 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–7 developed, M1.4 and M2.8–9 pending. 10/13 (76.92%), 3 remaining, 0 fully verified. Next M2.8 incremental missed-event synchronization needs separate approval. [Spec](specifications/M2.7-v1.0.md) · [Task](task-reports/M2.7-2026-12-18-01.md) · [Tests](test-reports/M2.7-2026-12-18-01.md)

Historical work minutes unless marked Unknown. M2.8 30–60 plus M2.9 integration 30–60, C04 priced subtotal 60–120. No separate M1.4 or M2.7 runtime estimate. Prior priced project subtotals remain 3600–6045 implementation and 4320–7365 including audit/security and release. C17 excluded. Full current totals Unknown.

## V1.5 + CHRP v1.0 • M2.8 • 18 Dec 2026

- [x] M2.8 incremental message and receipt recovery development after M2.7, SY01–07 local only. C04 M2.8 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–8 developed, M1.4 and M2.9 pending. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 integration and M1.4 closure requires separate approval. [Spec](specifications/M2.8-v1.0.md) · [Task](task-reports/M2.8-2026-12-18-01.md) · [Evidence](test-reports/M2.8-2026-12-18-01.md)

Historical ranges in minutes. Remove completed M2.8 allowance of 30–60 once. M2.9 integration 30–60 remains the only priced C04 work. Do not add M1.4 again. Implementation subtotal 3570–5985, including C16 audit and C18 release 4290–7305. Runtime separate, C17 excluded. M2.8 runtime and complete C04/project totals Unknown.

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

- [x] MED.01 V4 documentation registration. [Master stages](ECOSYSTEM-REFERENCE.md). Next C05.01 review, prioritize C10. UUI foundation then F13 before final acceptance. No implementation approval.


## P01 core priority | Execution r2.0 | 19 Dec 2026

Stage 1 working order supersedes prior C11 priority only. C05.01 -> C05.02 -> C06.01 -> C06.02 -> C06.03 -> C07.01 -> C07.02 -> C11.01 -> C11.02. React Query, preloading and event sync remain scheduled. C10 remains an active release blocker. Master stages unchanged. See [decision](DECISIONS.md).


## P01 V1.6 | 19 Dec 2026 | Group G2 pending
C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0 DRAFT. One group authorization required. Independent Device Switching decision recorded, implementation and tests pending. C10 active. Developed 20/55, verified 0/55, remaining 35. C05 0/2, C06 0/3, C07 0/2, C11 0/2. Documentation checks only. See F:\committee-management\docs\development\task-reports\P01-G2-v1.0.md and F:\committee-management\docs\development\test-reports\P01-G2-v1.0.md.


## P01 V1.6 | 19 Dec 2026 17:58:57 IST | G5 Owner Review
Single conditional G2 granted for C05.01, C05.02, C06.01, C06.02, C06.03, C07.01, C07.02, C11.01, C11.02 v1.0. Supersedes pending G2 and DRAFT labels. All nine DONE-DEV. C05 2/2, C06 3/3, C07 2/2, C11 2/2. Developed 29/55 (52.73%), remaining 26, formally verified 0/55. Independent Device Switching PASS on three isolated Chrome profiles. Nine task runners, 56/56 regression tests, account and messaging runtime, review Vite build PASS after corrections. Physical acceptance and deployed Member login open. C10 active. No production clearance. Stop at group G5. Start 17:38:35 IST. Remaining project effort unknown.
Reports F:\committee-management\docs\development\task-reports\P01-G5-v1.0.md and F:\committee-management\docs\development\test-reports\P01-execution-v1.0.md.
- [x] C05.01 v1.0 DONE-DEV (G5 review)
- [x] C05.02 v1.0 DONE-DEV (G5 review)
- [x] C06.01 v1.0 DONE-DEV (G5 review)
- [x] C06.02 v1.0 DONE-DEV (G5 review)
- [x] C06.03 v1.0 DONE-DEV (G5 review)
- [x] C07.01 v1.0 DONE-DEV (G5 review)
- [x] C07.02 v1.0 DONE-DEV (G5 review)
- [x] C11.01 v1.0 DONE-DEV (G5 review)
- [x] C11.02 v1.0 DONE-DEV (G5 review)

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

- [x] UIR.13 local development and testing
- [ ] UIR.13 G5 owner acceptance


## UIR.13.11–15 | 23 Dec 2026 | G5 review · narrow layout exception open

Owner directive “UIR.13.11–15 — Final Owner Approved Corrections” authorizes implementation and isolated testing. [Universal lock V1.1](design-locks/UNIVERSAL-LANGUAGE-FINANCIAL-DISPLAY-LOCK-V1.1.md) supersedes earlier conflicting language and display rules. .11–13 implemented, .14 three loan rows and authoritative interest implemented with a 320px large-value constraint, .15 checks executed. All headings, subheadings, buttons and navigation names are English. Hindi mode uses Hindi content in receipts and expandable interiors. Non-navigation UI remains English. No ledger changes. 250 automated tests passed, Chrome and PWA build ran successfully. The large interest example wraps on 320px in both modes. G5 acceptance pending before new R24 verification. V4 remains 29/55 developed, 0/55 formally verified and 26 remaining. C10 release blocker active. [Task](task-reports/UIR.13.11-15.md) · [Tests](test-reports/UIR.13.11-15.md).

- [x] UIR.13.11–13 and .15 local checks
- [ ] UIR.13.14 large interest row at 320px and G5 acceptance
- [ ] New R24 candidate verification after G5


## UIR.13.16 | 23 Dec 2026 | DONE-DEV · G5 pending

Owner directive “UIR.13.16 — Final Owner Financial Display Corrections” A–D. IST five-day window and six Member Details rows with inline count, pre-expense subtotal and signed expense implemented. Active and inactive allocations matched the ledger. No accounting, collection or payout rule changes. 260/260 automated tests, isolated Chrome and PWA passed after test reruns. Prior 320px extreme-loan wrap remains open. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C10 production hold remains. [Task](task-reports/UIR.13.16.md) and [tests](test-reports/UIR.13.16.md).

- [x] UIR.13.16 local implementation and testing
- [ ] G5 Owner Review and subsequent new R24 verification


## UIR.13 V2.1 | 26 Dec 2026 | G5 partial, release held
Direct owner scope A–G. Local date slots, upcoming lifecycle and dashboard, automatic authenticated selection, report activity and UI fixes. 267/267 unit tests, PWA, isolated Chrome/replica including multi-tab, quota, receipt, expense and correction checks passed after fixes. No live SCC binding, creation unavailable outside synthetic tests. Verified multi-membership contract missing. Dependency severity unknown. C10, G5 and R24 remain open. V4 unchanged 29/55 developed, 0/55 VERIFIED, 26 remaining. [Scope and exact files](task-reports/UIR13-V21.md) · [Runs, failures and Terminal sequence](test-reports/UIR13-V21.md).
- [ ] UIR.13 V2.1 A/B trusted mapping, G5 owner review, dependency review and separate R24.


## UIR.13 V2.1 remaining A–F | Temporary Testing Quota V1.0 | 26 Dec 2026
G2 direct owner scope. DONE-DEV in disposable test runtime, G5 pending. Explicit synthetic Admin allowlist only, five committees, 15 memberships per committee, 75 aggregate, zero charge. Inactive rows and matured committees retain capacity. No production activation, paid services, mobile matching or automatic migration. Shared login by authenticated invitation and explicit acceptance, local financial identities, independent selection, scoped revocation. First link rotates password and revokes sessions. Shared Admin resets blocked. Real SCC stays scheduled for C08. 270/270 automated checks, PWA, quota, membership, Chrome, replica, message, correction, receipt and geometry runs passed after fixes. V4 unchanged 29/55 developed, 0/55 formally VERIFIED, 26 remaining. C10, dependency review and R24 release holds remain. [Task and exact files](task-reports/UIR13-V21-AB.md) · [Evidence and failures](test-reports/UIR13-V21-AB.md).
- [ ] G5 review and shared recovery decision. Preserve C08 SCC integration, dependency and release gates.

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
