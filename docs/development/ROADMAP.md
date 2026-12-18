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
