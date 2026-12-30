# Future architecture and development schedule
All future programs TODO unless stated; no new repositories or paid resources without approval. Historical reference contains detailed original requirements; DECISIONS supersedes old recovery policy. Initial target Bihar villages/small towns, monthly subscriptions, start with three products; Committee first, other product selection not final. School/shop/business examples, no invented commitments.

## F1 Central integration standard / data schema
- [ ] Finalize immutable productId/productCode, deploymentId, global clientId, local admin mapping, productId+resourceType+resourceId (no extra mandatory OrgID), API v1 schema, auth audience, event/version contract, threat model and acceptance tests. Product domain DB separate; SCC owns paying admin identity/hash, access, subscription, sessions; ordinary members local. No direct cross-DB credentials.
- [ ] Define collections products, productConnectors, productVersions, clients, clientProductAccess, clientResources, subscriptionPlans, subscriptions, purchaseRequests, payments, sessions, clientPresence, clientMonthlyUsage, connectorEvents, remoteCommands, auditLogs, productHealth. Unique scoped keys, validation, retention, backup, least privilege, dedup identity policy.
## F2 SCC foundation
- [ ] Independent software-control-center client/server, Super Admin only V1, secure seed, separate role/audience, no public registration, MFA policy proposed. Dashboard total clients/products/online/offline, filter by product, user name/address/mobile, subscription status, last activity, version/platform. Client list and details, monthly usage table S.N/date/name/address/mobile/product/online/offline/duration, right click/long press details accessible. No ordinary member/finance/chat data in central dashboard.
- [ ] SCC-C01 own authorized connection indicator15–25m; SCC-C02 client presence indicators30–60m; SCC-C03 testing15–30m. Distinguish SCC connection, product health, client presence; stale/unknown if central disconnect, never mark all offline. UI-C01 in Committee roadmap.
## F3 Connector SDK + no-code Add Product
- [ ] Product name/code/category/description/logo/version/site URL/environment; backend HTTPS URL, manifest/version/capabilities; unique connector identity, short-lived one-time enrollment, server secret secure storage/rotation/revoke, authenticated handshake, health and compatibility. SSRF prevention allowlist/private IP/redirect checks. Resource types/plans/manual payment mode; review/test/activate draft/verified/active/suspended, audit. No arbitrary executable uploads. Compliant deployed product requires no SCC code edit; noncompliant adapter needed.
- [ ] Versioned HTTPS JSON manifest/health/enroll/token exchange/registration/login/session verify/revoke/plans/subscription/purchase/events/commands fetch+ack. Request IDs, scoped auth, schema validation, replay protection, idempotency, bounded retry, eventId/productId/deploymentId/clientId/resourceId/type/occurredAt/schemaVersion/payload, per-entity ordering. Durable outbox/inbox, ack after commit, reconciliation. Expiring idempotent remote commands. Contract tests across supported versions.
## F4 Central authentication/session
- [ ] Product-specific registration/login screens, central verification for paying admins, local members; duplicate identity mapping, password reset policy, no paid OTP initially. Multiple device sessions, remote single/all logout, expiry, revocation, local cache and connector command enforcement. No plaintext passwords. Central outage bounded verified grace policy requires explicit decision; new central logins fail safely; no indefinite bypass.
## F5 Plans/subscriptions/manual payments
- [ ] Product-scoped versioned plans name/INR price/validity/trial/feature keys/limits/status; fetch eligible plans; server enforce implemented features. Per-resource subscription, purchase ID and price/version snapshot, pending request, verify actual payment receipt independently, approve/reject reason, atomic approval+entitlement+audit+event, duplicate approval safe. Renewal/expiry/downgrade/archive/add-ons and quotas. No card data, paid gateway later only approved; future verified webhooks/reconciliation.
## F6 Presence/usage/health
- [ ] Central receives committed scoped usage/presence events, idempotent monthly totals and reconciliation, no heartbeat DB writes. Current simplified policy applies; don't revive exact crash recovery. Separate product health and user presence; central UI closed does not stop backend, hosting sleep/outage separate. Filter product, total online/offline, latest visit, monthly count/duration, session/device details. Test duplicate/missing/out-of-order events and stale status.
## F7 Committee migration
- [ ] Backup, dry-run isolated DB, preserve local admin IDs/domain references, map global client IDs, migrate compatible password hashes securely or reset, revoke/relogin, verify subscriptions and sessions, reconcile counts, staged cutover/rollback. Never copy member/financial/chat data to SCC. No production migration without explicit approval.
## F8 Central integration testing
- [ ] Multi-product/tenant isolation, enrollment/rotation/replay/SSRF, auth/revoke, quota concurrency, purchase duplicate, outage/grace, event catchup, version compatibility, load and security, backup/restore, UI and indicators. Independent deployability verified.
## F9 Universal Software Base
- [ ] Independent F:\universal-software-base portable repo/template, stable pinned packages, product.config.json, connector.manifest.json, env example, client auth/session/subscription/socket/cache/layout/features, server auth/session/presence/security/transactions/load/subscription/audit/connector modules. Mock local playground only, never production bypass. Install/build/test/deploy docs, no secrets/node_modules/live data. New product only domain logic and config, not copy-paste drift.
## F10 Portability / universal packages
- [ ] UDS and UBS work below, extract tested interfaces from Committee only after stable; package version compatibility, adapter boundaries, migration and regression. No premature folder moves.
## F11 Next products
- [ ] Select remaining initial products with owner; define domain requirements, reuse base, independent DB/deploy, onboarding through compliant SDK, end-to-end test. School/shop/business are candidates, not completed scope.
## F12 Release/version management
- [ ] V1 live while V2 staged; versioned APIs/SDK/packages, compatible schema expand/migrate/contract, backup and dry-run, feature flags, rollback, independent release, health monitoring. No copy live DB into unsafe dev; no destructive migration without approval. SCC release manager approved immutable signed/checksummed artifacts, CI/CD build/test/deploy health/rollback, no arbitrary runtime executable UI. Config tokens/theme/logo/font/language changes within supported contract; new components require build. SemVer and compatibility matrix.

## Universal Design System (UDS) and language
Proposed F:\universal-design-system monorepo, @company/ui and @company/i18n independently versioned; setup1–2h, UI15–24h, language6h30m–12h30m historical estimates.
- [ ] Tokens/colors/typography/spacing/themes/icons; accessible buttons/forms/dialogs/tables/navigation/cards/status/loading/error; responsive layouts, desktop/mobile toggle; props/callbacks only, no business/API deps. Storybook component tests and full playground for product/theme/language/layout, no DB. Package exports, peer deps, CI, visual/accessibility tests, release docs.
- [ ] Shared translation core/provider/hooks/formatters, namespaces common/authentication/subscription/errors/committee/control-center/school/shop/business, lazy needed bundles, default Hindi/English, preferences/fallback, INR/date/time/number, backend/PDF pure core. New language real translations, no duplicate provider/engine. Test missing keys, pluralization, locale switch, RTL if later needed. Central config/version rollout, independent installed assets work without registry; backend availability separate.

## Universal Backend System (UBS)
Proposed F:\universal-backend-system monorepo; historical26–45h overlaps base/connector. Packages authentication, sessions, presence, deadline, retry, transactions, load-management, security, subscriptions, resource-quota, audit, connector, module-health, failure-management. Advanced presence recovery cancelled; generic failure handling only as justified.
- [ ] Define generic interfaces/config/adapters and product-specific models/business rules separation; extract auth/session, simplified presence, bounded retry/deadline, transactions/idempotency, load/security, entitlement/quota, audit, connector/health. No product-specific DB dependency in generic core. Deadline/retry generic vs presence adapter; no duplicated code. Unit/contract/integration tests, versioned releases, compatibility and migration docs. Re-estimate before work; no automatic extraction now.

## Distribution and operations
- [ ] Same React/Vite PWA install on Windows/mobile; optional Play Store TWA/Capacitor AAB, signing/store policies and fees verified at implementation; optional Electron/Tauri desktop wrapper if required. Keep backend online and platform/version reporting via connector; no rewrite solely for installability. No release account actions without approval.
- [ ] Hosting cost, free tier sleep, DB limits, backup/restore, monitoring, support and incident runbooks; no paid service without approval. Manual subscription initially. Separate environments and credentials.


## v1.2 workflow applies to all future programs
Before each F/UDS/UBS/base/product task, ChatGPT and owner approve spec revision; Codex executes only approved scope, creates executable tests, records evidence and reports progress. Historical blueprints are read-only references. Estimates and existing dependencies retained; no automatic execution, package extraction, new project, paid resources, central integration, or deployment.

## UUI v1.0 - Universal UI Schedule

Committee-local Universal UI implementation is tracked
under C12/C13 in ROADMAP.md as UUI.01-09.

Messaging migration is mandatory in UUI.06.
F10/UDS extraction follows stable, tested local UI.
Do not duplicate local implementation effort.
Existing future package approval gates remain unchanged.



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



## MED.01 | 19 Dec 2026 | G5 Owner Review

V4 grouping supersedes conflicting proposals. F1-F8, F12 and FUT-D01/02 map to P05. F9 and UBS map to P03. F10 UI and language map to P02. F11 maps to P06/P07. F13 maps to P04. See [index](ECOSYSTEM-REFERENCE.md).

## DASH-NOTIFY V1.3 | 22 Dec 2026 | G5 partial
- [x] P01 DASH-NOTIFY.05–08, C11/C12 reuse. One dashboard for scoped approvals, review requests, committee notices, SCC content and gesture ads. Local SCC journal, authenticated delivery and compatible Universal UI 1.3.0 tested. 81/81 automated, build and isolated browser checks passed.
- [ ] C10 correction approvers, threshold, reversal, cancellation and posting require owner policy. Physical review, G5 visual acceptance and production infrastructure pending. Previous limitations retained. No deployment.
- P02 F10.01 and P05 F1.02, F2.01, F3.02, F8.01 and F12.01 partial scope only. See universal-ui/ROADMAP.md and scc/ROADMAP.md. P01 V4 unchanged 29/55 developed (52.73%), verified 0/55, remaining 26 (47.27%). No additional credit.
- Evidence in docs/development/task-reports/DASH-NOTIFY-V1.3.md and docs/development/test-reports/DASH-NOTIFY-V1.3.md. Synthetic G5 gallery in docs/development/test-reports/DASH-NOTIFY-V1.3/index.html.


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
## UIR.14 V1.5 | Controlling owner amendment 28 December 2026
UIR.14-OTP-FUTURE is entirely deferred. This supersedes every OTP reference in the original directive including UIR.14.04 and .16. No generation, storage, delivery, verification, in-app or SMS OTP and no OTP infrastructure in this phase. Preserve the 50% eligible active-member threshold and the existing explicit Admin final Apply workflow wherever required. Email verification links, password and MPIN, both recovery flows, operational notifications and Home approval actions remain in scope. Future OTP requires a new scope. No completion credit.
UIR.14.07 owner clarification: count currently active members only in both numerator and denominator. Posted monetary amounts are unaffected by later deactivation.

## UIR.14 V1.7 Fast App | 30 Dec 2026 | G5 partial
Separate from the Dec 29 clock correction. Local overlay .01 Connection, .02 Progress, .03 Lock, .04 Navigation, .05 Secondary and Help, .06 encrypted pages, .07 scoped change reconciliation. Local implementation and selected tests only. Physical acceptance, Add Member owner review, deployed identity, native secure storage and full synchronization coverage remain open. No new V4 task credit. P01 29/55 developed, 0/55 verified, 26 remaining. C10, Main and Production HOLD. See task-reports/UIR14-V17-FAST.md and test-reports/UIR14-V17-FAST.md.
Supply reviewed HTTPS tutorials per role and route. Verify Android protected credential storage options and real device recents, offline gateway handling, storage pressure, native contrast and backend reconciliation at scale. No automatic extension of scope.
