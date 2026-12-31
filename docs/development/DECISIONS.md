## Permanent PWA acceptance amendment | Owner decision 18 Dec 2026

For React/Vite PWA development, use automated tests, real browsers with isolated profiles and multiple tabs, responsive viewport and touch emulation and isolated runtime integration. Physical devices, ADB, USB debugging and Android SDK tools are not ordinary development gates. A feature that depends on specific hardware still needs its relevant checks. Record physical mobile and cross-device acceptance separately for post-deployment owner review. DONE-DEV, production readiness and VERIFIED remain distinct. Retain historical results and all safety and approval boundaries. This supersedes earlier incompatible testing requirements.

## V1.5 • M2.5 • 18 Dec 2026

Permanent owner decision • Pending identity is (userId, committeeId, clientMessageId). Retain original records on switch/logout. Stop dispatch on account change, logout, revocation or lost authorization. Resume only under validated account and committee authority. M2.5 permits only the current server-authorized single committee. C06/C07 must implement and verify background processing across all authorized committees of the same account without revisiting a page. Switching must never delete, redirect or permanently pause queued work. Route each POST to its original committee under the future explicit backend contract. Test two committees, switch mid-send, access loss and restoration. These are acceptance criteria of existing C06/C07 leaves.

## V1.3 — Single-Approval Scoped Execution (18 Dec 2026)
Method 3 in DEVELOPMENT-WORKFLOW.md governs over earlier workflow text. Owner adopted this permanent default across tasks. Explicit scoped implementation approval binds one exact revision and includes ordinary fixes and reporting.

# Current architecture decisions (override historical references)
- Windows 10, VS Code, F:\committee-management; React/Vite/JavaScript/Tailwind/React Router/Lucide/Axios/TanStack Query; Node/Express/JavaScript/Mongoose/MongoDB Atlas/JWT/bcrypt/Socket.IO. No rewrite to React Native required for existing PWA. Separate product domain DBs; SCC identity for paying admins only, ordinary members local.
- Admin Home/Deposit/Members; Member Home/History, shared Home conditional role, member sees own data AND committee balance; server enforces roles. Settings/Activity admin-only; downloads scoped. Mobile-first and desktop modes, desktop toggle on mobile.
- Presence simplified by explicit owner decision: approximate usage, not financial-grade tracking. One backend instance initially. 5s ping/5s timeout, RAM heartbeat, visible tab/device only, any visible admin device online. Last device offline freezes at graceful now or last confirmed heartbeat; <=120s reconnect same logical visit including gap, >120s new; session revocation final device ends visit. Latest visit + monthly totals atomic, IST month split, count in starting month; no midnight scheduler or periodic DB heartbeat writes. Example Dec31 22:00–Jan1 02:00 gives 2h each month, visit counts1/0. Crash may lose incomplete visit; no startup scan; stale persisted online row lazily replaced on next connection using lastSeenAt||lastOnlineAt compared to process start. RAM actual status authoritative; do not erase committed monthly totals. Permanent write failures discard affected admin pending RAM events, other admins continue; approximate loss accepted. No guarantee of recovery from malformed persisted data. FIFO per admin, max5 batch, temporary retry5/10/20/40/60s, one timer, pause DB offline, transaction marker. No Redis/disk/checkpoint/independent scanner/repair dashboard/advanced recovery audit. Old history retained pending explicit migration decision. Old recovery files removed with backup; do not restore obsolete roadmap.
- Finance is different: immediate ACID, exact balances, durable idempotency, pending/confirmed/failed, audit, no silent loss. Do not reuse approximate presence failure policy.
- Group chat only, committee scoped, old private records excluded not deleted. Five statuses pending clock, sent single gray, delivered double gray all snapshot recipients, read double green all, failed red alert only definitive reject. Automatic retry same ID, no manual second send for transient errors. No polling/full refresh on event. IndexedDB pending only proposed implementation, scope/retention/security to validate. React Query memory cache, preload core data, incremental catchup, no repeated API on tab click.
- Client Admin and Super Admin both own real connection indicators (green authorized ready, amber connecting, red disconnected). SCC additionally client presence; if SCC disconnected mark stale/unknown not all offline. Mobile and desktop UI-C01; SCC-C01/02/03. Member indicator optional not finalized. Socket readiness not proof of DB health.
- Subscription per committee/school/business resource, not per user. Multiple device login and remote logout. No mandatory extra OrgID: productId+resourceType+resourceId. Manual payment initially, no paid OTP/gateway initially. SCC Super Admin only V1. Independent products, connector SDK, no direct cross-DB credentials. No indefinite outage bypass; grace policy undecided.
- R2 private profile/payment attachments deferred. No production secrets in source. UI/language reusable packages, versioned release not remote arbitrary executable code. Future packaging PWA desktop/mobile, optional TWA/Capacitor for Play Store, optional Electron/Tauri after approval; no current implementation commitment.


## v1.2 workflow decision — 18 Dec 2026
Use spec-driven development: ChatGPT drafts plan/business logic, owner approves exact specification revision, Codex executes scoped changes/tests, owner reviews before any Git commit or next task. No substantive product/business logic change from this documentation update. No draft authorizes implementation. Preserve previous schedules and historical references, use focused context after initial audit, add executable tests and evidence per task. See DEVELOPMENT-WORKFLOW.md. Reconnect interim policy in M2.2/M2.3 is an open decision, not an approved change.


## P01 core priority | Execution r2.0 | 19 Dec 2026

MED.01 G5 approved by owner. See F:\software-development\DECISION-REGISTER.md and [working order](ROADMAP.md). C10 ACTIVE. Execution r2.0 authorizes C05 and C06.01 within approved specs and existing gates. No later implementation.



## V1.6 - Single-Approval Module Execution
Owner approved: 19 December 2026
Reference: V1.6-MODULE-EXECUTION-20261219

This permanent amendment supersedes conflicting
per-task approval and review requirements.

1. One explicit owner approval may authorize an
   entire defined module or sequential task group.

2. Record the approved task IDs, specification
   revisions, scope, permissions and exclusions.

3. Execute approved tasks sequentially without
   repeated routine owner approvals.

4. Automatically perform necessary inspection,
   implementation, isolated testing, ordinary
   bug fixes, verified external backups,
   regression checks, builds and documentation.

5. Maintain individual task evidence, acceptance
   criteria, timing and development status.

6. G2 applies once to the authorized task group.
   G5 owner review occurs at group completion.
   Internal task acceptance checks remain required.

7. Prepare specifications and resolve routine
   technical details without unnecessary questions.
   Do not invent unresolved material business rules.

8. Stop affected work for material blockers,
   missing mandatory contracts or unsafe changes.
   Continue independent authorized work when safe.

9. Separate approval remains required for material
   scope changes, financial rule changes, risky
   migrations, destructive actions, production
   access, package installation, paid resources,
   Git writes, publishing and deployment.

10. Preserve platform permissions, security,
    financial integrity and all compatible V1.5
    and CHRP 1.0 safeguards.

11. Apply this policy across all seven ecosystem
    projects. Preserve the V4 master schedule,
    official task IDs and historical evidence.

12. Current P01 execution priority:
    C05.01 -> C05.02 ->
    C06.01 -> C06.02 -> C06.03 ->
    C07.01 -> C07.02 ->
    C11.01 -> C11.02.

13. Independent Device Switching is owner-approved.
    Each device maintains independent authorized
    committee context.

14. C10 financial integrity release blocker
    remains active. Preserve hard dependencies.

15. This amendment records the approved workflow
    and priority. It does not mark unfinished
    specifications as approved or tasks as done.

16. Prepare complete task-group specifications
    before implementation. Obtain one scoped
    group authorization, not repeated task approvals.

17. Provide one compact final group report.
    Communicate only essential progress and
    material blockers during execution.




## V1.6.1 - Direct Owner Authorization

Reference: V1.6.1-DIRECT-AUTHORIZATION-20261219
Owner decision: 19 December 2026

An explicit owner directive to perform a defined
task or task group constitutes G2 authorization
for that defined scope.

No special approval phrase or repeated routine
authorization is required.

Prepare compatible technical specifications
automatically and record the original owner
directive as authorization evidence.

Execute authorized tasks continuously through
implementation, testing, ordinary corrections,
documentation and final group review.

Do not infer approval of unresolved material
business rules or scope expansion.

Preserve security, financial integrity,
mandatory dependencies and platform permissions.

Separate approval remains required for material
scope expansion, financial rule changes, risky
migrations, destructive actions, production access,
package installation, costs, Git writes
and deployment.

Current P01 authorized task group:

C05.01 -> C05.02 ->
C06.01 -> C06.02 -> C06.03 ->
C07.01 -> C07.02 ->
C11.01 -> C11.02.

Use the prepared nine v1.0 specifications
where consistent with confirmed requirements.

Independent Device Switching is mandatory.
C10 financial integrity release blocker remains.

This amendment supersedes conflicting routine
approval requirements in earlier policies.




## DTRP V1.0 - Development Task Routing Protocol

Reference: DTRP-V1.0-20261219
Owner decision: 19 December 2026
Parent policy: V1.6.1

### 1. Permanent purpose

Select the simplest safe execution method for
each development task.

Avoid unnecessary Codex usage for routine work.
Do not sacrifice security, correctness or testing
to reduce usage.

Apply across all seven ecosystem projects.

### 2. CHATGPT responsibilities

Use ChatGPT primarily for:

- Architecture and planning.
- Business logic and calculations.
- Technical specifications.
- Acceptance criteria.
- Prompt preparation.
- Report and evidence review.
- Task classification.
- Preparing safe PowerShell commands.

### 3. POWERSHELL responsibilities

Prefer PowerShell for:

- Reading known files.
- Directory and source inventory.
- Verified external backups.
- Policy and documentation registration.
- Simple schedule and status updates.
- Deterministic, low-risk file changes.
- Syntax checks.
- Existing test commands.
- Routine verification.
- Collecting sanitized evidence.

Use verified backups before applicable edits.
Never expose credentials or secret values.

Do not use PowerShell for blind complex
source-code replacements or unsafe operations.

### 4. CODEX responsibilities

Prefer Codex for:

- Substantive application implementation.
- Complex multi-file changes.
- Frontend/backend integration.
- Complex debugging.
- New executable automated tests.
- Complex regression analysis.
- Architecture-aware refactoring.

Routine documentation and testing may remain
inside an already authorized Codex task.

Do not launch a separate Codex task solely for
small work that PowerShell can safely perform.

### 5. Mandatory routing decision

Before preparing the next execution prompt:

- Identify the actual next task.
- Classify its complexity and risk.
- Select CHATGPT, POWERSHELL or CODEX.
- Explain the selection briefly.
- Preserve existing authorization boundaries.

Use the least complex safe method.

Do not request repeated routine approvals.

### 6. Mandatory final report footer

Every final Codex task or group report,
including blocked and failed reports,
must end with this compact footer:

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: <actual task ID and description>
EXECUTOR: CHATGPT / POWERSHELL / CODEX
REASON: <brief routing justification>
CODEX REQUIRED: YES / NO
AUTHORIZATION: EXISTING SCOPE / SEPARATE REQUIRED
CHATGPT INSTRUCTION: <specific next action>

When PowerShell is sufficient, explicitly
instruct ChatGPT not to launch a separate
Codex task for that routine operation.

When Codex is required, explain why substantive
implementation or complex integration needs it.

### 7. New chat continuity

Include the latest DTRP routing footer in
handover records and final development reports.

ChatGPT should use the supplied footer and
current project evidence when preparing the
next command or prompt.

Do not rely exclusively on conversation memory.

Reclassify only when actual task conditions
or safety requirements have changed.

### 8. Reporting and safety

Preserve V1.6.1 and compatible CHRP 1.0 rules.

The routing footer is mandatory even when
a task is blocked or fails.

Preserve existing task IDs, master schedule,
historical evidence and release blockers.

Routing does not grant new permissions.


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

---

## C10-CORRECTION-OWNER-POLICY-2026-12-22

Status: OWNER APPROVED
Scope: Committee Financial Corrections

1. Corrections are permitted ONLY in the current
   calendar month (IST).

2. Corrections to previous or closed months are
   strictly prohibited.

3. Every correction requires approval from at
   least 50% of eligible active Committee Members.
   Round the required count upward.

4. This rule applies to ALL categories:
   - Installment
   - Interest
   - Fine
   - Loan Principal Repayment
   - Expense

5. Only Admin submits correction requests.

6. After required Member approval, Admin must
   explicitly apply the correction.

7. The affected Member may participate in voting.

8. Original receipts and immutable audit history
   must remain preserved.

9. These decisions are settled.
   Do not request owner approval for them again.

10. Manual Review resolution policy is NOT YET
    decided. Explain and review separately.

11. No historical correction, automatic Admin
    bypass, Git deployment, or production mutation
    is authorized by this record.

Implementation note:
Existing principal-only correction code must be
aligned with this approved multi-category policy
in a separately authorized Codex task.

---

---

## C10-CORRECTION-DYNAMIC-ACTIVE-2026-12-22

Status: OWNER APPROVED - FINAL AMENDMENT

This amendment supersedes conflicting correction
rules in earlier specifications.

1. No MANUAL_REVIEW workflow for corrections.

2. If a Member becomes inactive during a
   pending correction request, exclude that
   Member from the current eligible electorate.

3. Recalculate the approval threshold using
   currently active eligible Committee Members.

4. Required approvals = CEILING(activeCount / 2).

5. Count only approvals from currently active
   eligible Members.

6. Deactivation must not automatically move
   a correction request to MANUAL_REVIEW.

7. Only Admin may submit a correction request.

8. After sufficient Member approval, Admin
   must explicitly apply the correction.

9. Admin cannot bypass Member approval.

10. No automatic approval with zero eligible
    active Members.

11. Corrections are permitted only within the
    current IST month. Previous or closed
    months cannot be corrected.

12. Applies to installment, interest, fine,
    principal repayment and expense.

13. Preserve original financial records,
    audit events and correction history.

14. Existing frozen-electorate and automatic
    correction-posting implementations must
    be revised in a separately authorized
    Codex implementation task.

15. No production deployment, migration,
    Git commit or push authorized.

---

---
## OWNER-HANDOVER-DECISION-2026-12-22

STATUS: OWNER APPROVED

1. Previously instructed functions may be implemented
   without repeated routine implementation approval.
2. Ask only for genuinely new material functionality,
   unresolved business rules, risky/production actions,
   Git commit/push/deploy or mandatory project gates.
3. Every Codex final chat report is at most 20 lines.
4. Full technical evidence stays in project files.
5. Every completed task updates CODEX-HANDOVER.md.
6. Handover includes coding instructions, approval
   boundaries, next task and ChatGPT instructions.
7. ChatGPT interprets the handover and prepares the
   next prompt using the authoritative project rules.
8. No unsupported assumptions or hidden failures.
9. C10 final correction decisions remain controlling.
---

## C10-EXIT-20261222 | Historical Owner decision recorded 22 December 2026

Source: Owner directive “C10 — HISTORICAL OWNER DECISION AUDIT + CONTINUE”, items 1–2. Historical policy reaffirmed by the Owner, original decision date unspecified.

Leaving before the fixed term ends does not permit immediate withdrawal or payout. Preserve the Member's legitimate balance. It becomes payable only after term completion and applicable settlement. Inactive status alone neither forfeits the balance nor initiates payment. No premature settlement or automatic payout.

Items 3–7 remain governed by docs/client/COMMITTEE-RULES.md §§1 and 11, with a separate new committee after completed term and proper settlement. No change to historical opening records or correction voting.

Unresolved only for future allocation: Does the deactivated Member's paid capital participate in distribution of interest and fines collected after deactivation? No treatment inferred.

## C10.02-PROFIT-20261222 | Owner final decision | 22 December 2026

Direct Owner instruction “C10.02 — FINAL OWNER DECISION + IMPLEMENTATION” resolves the future-allocation question in C10-EXIT-20261222 and supersedes earlier inactive-contributor holds. Inactive and exiting Members retain eligibility for future collected interest and fines. Include their actual cumulative deposited installment capital in the same denominator as active contributors. Status alone changes neither weight nor entitlement. Never divide these pools by headcount.

Apply docs/client/COMMITTEE-RULES.md §§10–11 separately to each pool, preserving earned balances and original records. No change to frozen expense allocations, access rights, correction voting, maturity timing, offsets, pending shortfalls or payout authority. Owner example in INR: 12000, 3000, 6000 deposited against 700 interest and 350 fines yields 600, 150, 300 respectively.

## C10.02-DYNAMIC-20261222 | Owner final amendment | 22 Dec 2026

Direct Owner directive “BEGIN FINAL C10.02 AMENDMENT. CONTINUE C10.03 ONLY AFTER VERIFIED AMENDMENT.” Supersedes conflicting parts of C10.02-PROFIT-20261222 and historical expense rules. Freeze equal shares across all Committee Members at expense posting regardless of activity. Preserve prior rosters, including on corrections.

Protect finalized earnings. Record each collected interest and fine event with its allocation basis. After deactivation use actual cumulative paid installments for inactive Members and projected final installment capital under the term schedule for active Members. Rebuild for subsequent events on every status change including reactivation (examples 12:3:12 then 12:3:5). Projections are provisional. At maturity reconcile against actual final contributions with append-only adjustments. Conserve each pool in exact paise with deterministic remainders. Require atomic posting and idempotent settlement. No rewriting prior receipts or finalized earnings. Existing payout deferral, loan offsets and pending shortfalls continue. Prior 48/48 evidence is historical only.


## OWNER-SUBSCRIPTION-QUOTA-20261222

Status: OWNER APPROVED
Date: 2026-12-22

### Committee Quota

- Absolute maximum: five committees per Admin.
- The fifth committee is allowed.
- The sixth committee is prohibited.
- Effective committee creation limit:
  min(purchasedCommitteeQuota, 5).
- Zero purchased quota allows zero new committees.
- Existing committee count must be checked atomically.
- Concurrent requests must never exceed the limit.

### Member Quota

- Each committee has an independent purchased member quota.
- Member creation must respect that committee's entitlement.
- Backend enforcement is mandatory.
- Frontend must display the available quota.

### Software Control Center

- Super Admin controls subscription entitlements.
- Committee Admin cannot modify purchased limits.
- Committee domain data remains in the Committee database.
- Central integration must use verified entitlements.

### Universal Project Base

- Develop reusable, self-independent modules.
- Separate quota logic from application-specific logic.
- Use application adapters for Committee, School and Business.
- Avoid unnecessary duplication and premature full migration.
- Extract common modules into Universal Project Base later.

### Immediate Implementation

- Implement and test the absolute five-committee limit.
- Keep architecture ready for subscription integration.
- Do not introduce a production subscription bypass.
- Do not delete existing committees or financial records.
- Subscription expiry, downgrade and inactive-member quota
  behavior require separately confirmed policy.
- Preserve C10 release blockers and existing approval gates.



## OWNER-DEMO-COMMITTEE-20261222

Status: OWNER REQUESTED
Date: 2026-12-22

### Demo Committee

- Provide a pre-built Demo Committee at display position 0.
- Demo Committee is separate from real committees.
- Demo does not consume purchased committee quota.
- Maximum five real committees remains unchanged.
- Use synthetic sample data only.
- Include representative data for all supported modules.
- Support Admin and Member demonstration views.

### Proposed Architecture

- Explore Mode: read-only sample data.
- Practice Mode: isolated resettable sample data.
- Prevent access to real financial records.
- Prevent cross-admin demo data leakage.
- Demo operations must not affect subscriptions.
- Demo must not trigger real payments or notifications.
- Separate reusable demo engine from app-specific fixtures.
- Committee number 0 is a display designation,
  not a replacement for database ObjectId.

### Proposed Development Schedule

- DCS.01: Architecture and security policy.
- DCS.02: Pre-built financial sample data.
- DCS.03: Demo committee selection integration.
- DCS.04: Admin and Member explore mode.
- DCS.05: Isolated practice and reset engine.
- DCS.06: Financial and security verification.
- DCS.07: Universal demo engine preparation.

### Execution Order

- Record requirements now.
- Complete committee quota implementation first.
- Complete required core functionality and verification.
- Implement demo before final release.
- Register formal task IDs during schedule reconciliation.
- Preserve all existing release blockers and approval gates.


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


## UIR.01–UIR.09 | Owner UI review priority | 22 December 2026
Direct G2 for the Committee UI Preview Release V1.0 milestone. Temporarily prioritize actual Admin and Member UI, reports and History, advertisement gestures, notification actions, messaging, committee selection and two language modes for local review. Admin bottom links Home, Deposit, Member and History. Member Home and History. Keep four Admin categories and six Member categories, no new Member Balance. Keep Hindi primary with English secondary and English Only. Retain all authorization, immutable finance, correction and product isolation decisions.

Target preview/messaging-ui only. Prepare a tested file manifest and exact plan, then stop before any Git writes. No automatic push, deployment, production data, subscription activation, P05 expansion, new financial policy or denominator change. Preserve C08.02 hard-cap-only acceptance, C08.01 G5 pending, C10 release blocked. Physical acceptance is separate.

## UIR.12 | Permanent Universal Financial Calculation Design Lock | 23 December 2026

Owner directive “Mandatory Edge-to-Edge Nested Calculation Background”. Applies to every current and future nested financial calculation, including Member Next Installment, Deposit and both receipt views in Hindi + English and English Only.

- The #FFF0DB cream region spans the entire inner width of the nearest calculation card or expandable card. Left and right gaps must each equal 0 CSS px, measured from the inside of the border. The cream region has zero margin, zero padding, 100% width and four square 90-degree corners with 0px radius.
- Only the shared calculation wrapper may offset the enclosing card and content padding. Use inherited --card-padding and --card-content-inline where applicable. No hardcoded compensation or role-specific overrides. Preserve normal padding on unrelated content, rounded outer card and common text, middle and right amount columns. Row padding belongs to the text layout.
- Require real browser bounding rectangles at 320, 360, 390, 768 and 1280 CSS px and any new supported widths. Check both edges separately, no overflow, label and amount alignment, variable card insets and no empty arrears panel when absent. Maintain server calculations and authorized committee scope. See server/tests/CFD13.test.js.


## Universal Financial Calculation & Print Standard V1.1 | 23 December 2026
Permanent owner-approved UIR.12 correction. Supersedes conflicting instructions including single right-only carry of a nested subtotal and green Daily Collection background. Keep unrelated business, security and release policies.

Use the shared NestedCalculation presentation in client/src/components/FinancialCalculation.jsx for every nested or additional financial calculation. Its rows carry the individual amounts in the middle column. Draw a solid separator over the middle subtotal. Repeat that same supplied subtotal in the right column and join the amounts with a dashed line on their shared baseline. The middle copy is decorative. Count the value only once in all arithmetic. Never derive authoritative amounts from rendered text or modify historical accounting or receipts. Preserve approved label and amount colors, including green latest deposit and black daily subtotal. Ordinary non-nested amounts remain on the right.

Use #FFF0DB across the full inner width of the parent, with exactly zero left and right gap, zero additional margin or padding and four 90-degree corners with radius 0. Compensate only on the shared wrapper with inherited card layout tokens. Retain row alignment and normal content insets. Apply in both languages on all supported widths, on screen, in print preview and in printed reports, receipts and any future PDF renderer. Use the same contract in any adapter. Do not infer export availability.

Before acceptance, update the surface inventory and verify each applicable role and path, not only deposits and receipts. Require measured geometry on 320, 360, 390, 768 and 1280px and any future widths, equality, arithmetic, colors, lines, baseline, no overflow and actual print output. See server/tests/calculationReview.mjs and docs/development/task-reports/UIR.12-V1.1.md.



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
## UIR.14 V1.5 | Controlling owner amendment 28 December 2026
UIR.14-OTP-FUTURE is entirely deferred. This supersedes every OTP reference in the original directive including UIR.14.04 and .16. No generation, storage, delivery, verification, in-app or SMS OTP and no OTP infrastructure in this phase. Preserve the 50% eligible active-member threshold and the existing explicit Admin final Apply workflow wherever required. Email verification links, password and MPIN, both recovery flows, operational notifications and Home approval actions remain in scope. Future OTP requires a new scope. No completion credit.
UIR.14.07 owner clarification: count currently active members only in both numerator and denominator. Posted monetary amounts are unaffected by later deactivation.
Owner clarification | UIR.14.05 | 28 Dec 2026
Preserve automatic Committee Name Change at 50% of the eligible active voters. Separate Admin Apply remains where already required, including Deposit Correction. No OTP.
## UIR.14 V1.6 | 29 December 2026 | 5 scoped corrections
V1.5 review baseline confirmed locally at 83e4c54b73e452dc7b8a1e81104f9f65ca3776dc on preview/messaging-ui. Supersedes the older pending V1.5 Git note. Owner direct G2 V1.6, new Git authorization required. No changes to main or production.
C01 full mobile profile with initials and regular name. C02 Android-only text fitting and equal gaps. C03 global header only on Home. C04 Add Member opens irrespective of quota availability, no change to eligibility, grants or quota. C05 only the member-row status is English-only. No OTP work. See design-locks/UIR14-V16.md, task-reports/UIR14-V16.md and test-reports/UIR14-V16.md.
279/279 selected tests, gateway 6/6, before/after Chrome matrices, role and membership integration, PWA build passed. One CSS-only regression failed before harness correction and passed on re-entry. Android physical review separate. V4 P01 29/55 developed, 0/55 formally verified, 26 remaining. No new official count, no owner acceptance. Existing C10, external email, background push and SCC holds retained.

## UIR.14 V1.7 Fast App | 30 Dec 2026
Owner confirms physical Android and Render review of Home date, clock, sizing, divider, spacing, consistent rendering, smooth scrolling and smooth ad motion without jitter. Permanent lock in design-locks/UIR14-V17-FAST.md. Seven-task local directive follows the distinct Dec 29 Android correction. Main and production HOLD.

## UIR.14 V1.8 corrections | 31 Dec 2026 | engineering handoff
Separate local overlay for C01–C10 corrections under Owner V1.8 V1.0 and Hybrid V3.0. Physical V1.7 review accepted 8 of 15 checks. C01 network, C02 compact unlock, C03 real restricted shell, C04 startup, C05 read-only data, C06 prefetch, C07 Settings groups, C08 full-screen Help, C09 invitation removal and C10 receipt grouping integrated locally. Targeted evidence only. Terminal validation and APK, native storage assurance, complete event replay and physical acceptance pending. P01 29/55 developed, 0/55 verified, 26 remaining. No official task credit. Existing C10 release blocker, Main and Production HOLD. See task-reports/UIR14-V18.md and test-reports/UIR14-V18.md.

Owner reply “हाँ, active session में offline read-only रखें”. This supersedes automatic locking solely on connectivity loss for already unlocked unexpired sessions. Preserve restart, screen and explicit lock, server M-PIN, expiry, revocation and independent authorized device scopes. No offline financial submission or approval. Keep V1.7 Home clock, ad and blue line, PIN entry, Header designs and contextual help functionality. Replace intermediate Settings groups, remove standalone Members invitation, group receipts. Native default network callbacks require new APK. Remote URL and review access unchanged.
