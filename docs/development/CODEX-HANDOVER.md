# UIR.01–UIR.09 | Committee UI Preview V1.0
Direct G2 for this preview group dated 22 December 2026. AGENTS.md V1.6.1, decisions, CFD V1.3 and receipt lock, UUI.01–09, UUI-CFD.01–11, DASH-NOTIFY and gesture amendment, MUI.02–11, C06 and C11–13, C10 checklist. C08.01 provider work suspended at scoped G5. Stop at final pre-push review.

## UIR.01–09 | UI Preview V1.0 | Owner directive 22 Dec, review 23 Dec 2026
Local milestone overlay. V4 P01 remains 29/55 developed, 0/55 whole tasks formally verified, 26 remaining. No new task credit. C08.01 G5 pending, C08.02 hard cap only accepted, C10 release BLOCKED.
- [x] UIR.01 inventory, dependency and design audit, verified external backup.
- [x] UIR.02 shared UI and role navigation. UIR.03 four Admin / six Member categories and shared financial calculation regression.
- [x] UIR.04 History, receipts and reports. UIR.05 dashboard notices and gesture-only promotion area. UIR.06 messaging recovery and interactions.
- [x] UIR.07 scoped switching, shared language selector and translated application copy. UIR.08 isolated Chrome matrix, local evidence gallery and regression checks.
- [ ] UIR.09 final pre-push HOLD. Local manifest and plan prepared. Live remote comparison BLOCKED. Owner visual, language and exact Git review pending. No Git writes or release.
- [Milestone](task-reports/UIR-V1-20261222.md) · [Tests](test-reports/UIR-V1-20261222/TESTS.md) · [Gallery](test-reports/UIR-V1-20261222/index.html) · [Preview hold](test-reports/UIR-V1-20261222/PREVIEW.md)

## Local development and verification
- UIR.01 preserved dirty baseline. Existing React/Vite, router guards, shared UI Card and financial table, DashboardSurface, tokens, payment calculation, language preference, scope-aware query keys and financial recovery reused. No new calculations. Prior screenshots and HTML prototypes remain unchanged.
- UIR.02 direct History in four-link Admin navigation. Member Home/History with guarded Admin actions removed from drawer. Existing Download, messaging and authorized drawer functions retained. Shared bilingual labels, touch targets, safe-area layout, focus handling, modal title and Escape, reduced motion. This is scoped harmonization, not migration of every product.
- UIR.03 four Admin categories including Daily Collection, six Member categories including Next Installment. Retain independent toggle, header amounts and panel. No extra balance card. Preserve prior earnings, provisional vs final reconciliation, historical equal expense shares and loan offsets. No mid-term payout or invented exit value. The confirmed personal amount and maturity settlement remain different concepts. Deposit, embedded installment and receipts share FinancialCalculation with original cream area and amount columns.
- UIR.04 History uses receipt query selection for browser Back and refresh with validated accounting month in the receipt URL. Existing month/date filters, original and corrected receipts, profit, expense and review links, member-scoped financial detail and monthly loan events retained. Per-page date filters remain transient on full reload. No unscoped receipt fetch. Old and new principal and issue-month exemption unchanged.
- UIR.05 existing Universal UI campaign ranking, two approved themes, keyboard and pointer behavior, gesture-only artwork, correction confirmation, vote, history links and read state checked. Only synthetic SCC publication tests. P05 management not expanded.
- UIR.06 fixed Member reassignment recovery at selection/auth boundary. Recheck server list after lock, revalidate session on a new sole Member assignment and reconfirm selection/socket. No loosening of cache, socket, role or outbox checks. Browser runs cover full-screen chat, header, keyboard emulation, scroll, long press, Info, edit/delete, status, reconnect, no stale events and idle. A Member cannot select a different Member's committee.
- UIR.07 drawer language preference on both roles, original Member preference and Admin Settings retained. Language persistence across navigation and reload. Static interface terms are localized without translating names, amounts, submitted text or publication artwork. English identifiers, some technical status/error strings, native browser validation, date formatting and mixed inline copy remain subject to Owner language review. No claim of exhaustive locale coverage.
- UIR.08 role/mode matrix and 320,360,390,768,1280 CSS widths on dashboard and messaging. Separate calculation runs at all five widths. Other screens spot checked at representative sizes. Gallery is synthetic, includes additional gesture/approval and calculation captures. Physical devices and real cross-device acceptance pending separately.
- UIR.09 manifest and plan only. Automatic approval review rejected live Git remote escalation. No live remote verification, Git writes or deployment. Owner review and separate action grants remain necessary.

## Evidence and next gate
See test-reports/UIR-V1-20261222 for index.html, TESTS.md, PREVIEW.md and exact preview-files.txt with preview-sha256.txt. Prior C08.01-ENTITLEMENT-V1-20261222 report, provider guide and C10-RELEASE-CHECKLIST.md remain authoritative. Preserve free Demo 0 planning, paid-only real committee rules and all existing limits. No live payment or subscription provider. Official V4 remains 29/55 developed, 0/55 formally verified, 26 remaining.

Start 22 Dec 23:33:21 IST. Final offline gallery check 23 Dec 00:10:43 IST, 37m22s through verification excluding final documentation. 39 runtime invocations including 10 initial failures, 29 successful invocations, all affected scenarios subsequently passed. Workspace Node 172/172, isolated candidate Node 147/147, focused runtime reruns and fresh PWA build PASS. The sets overlap. All initial failures remain in the test ledger. Pre-push HOLD, no live remote parity or publication. Local gallery 116 captures.

### Files changed by this milestone
- client/src/App.jsx
- client/src/components/BulletinContent.jsx, CorrectionReview.jsx, DashboardPanel.jsx, Language.jsx, Layout.jsx, MessageInfo.jsx, PasswordField.jsx, PaymentStatus.jsx, ResourceCapacity.jsx, UI.jsx
- client/src/context/CommitteeContext.jsx
- client/src/pages/Deposit.jsx, FinancialReport.jsx, History.jsx, Home.jsx, Login.jsx, MemberFinance.jsx, Members.jsx, Messages.jsx, More.jsx
- client/src/universal-ui/surface.css and terms.js
- server/tests/accountBrowser.mjs, CFD13.test.js, delivery.mjs, m29Devices.mjs, previewReview.mjs
- docs/development/DECISIONS.md, TASK-REGISTRY.md, ROADMAP.md, STATUS.md, TESTS.md, CHANGELOG.md, CODEX-HANDOVER.md, task-reports/UIR-V1-20261222.md, test-reports/UIR-V1-20261222/{TESTS.md,PREVIEW.md,preview-files.txt,preview-sha256.txt,excluded-local.txt,index.html,images/*.png}. Local-only documentation and screenshots excluded from push candidate.
- The larger candidate also needs pre-existing uncommitted runtime dependencies. No server controller, model or financial policy changed by UIR.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.09 Owner visual and exact pre-push review
EXECUTOR: CHATGPT
REASON: Compare local gallery, tested file list, known limits and proposed Git actions with the Owner.
CODEX REQUIRED: NO for review
AUTHORIZATION: EXISTING SCOPE for review. SEPARATE REQUIRED for live remote check, exact Git writes and push.
CHATGPT INSTRUCTION: Review screenshots and manifest in Hindi. Obtain destination and credential-use authorization before live branch comparison. Keep the pre-push hold, C08.01 G5 and C10 release block. Do not schedule publication, deployment or a routine Codex task.

## UIR.12 | 23 Dec 2026 | Recovery complete, DONE-DEV pending G5
Owner direct resume under V1.6.1. Daily latest green in middle, total black at right. Member shared quote with zero rows, IST date and green collapsed payment. 4 Admin and 6 Member cards. No new financial rules. Build and isolated Chrome passed. Initial regression 160/168, rerun 172/172. V4 29/55 developed, 0 verified, 26 remaining. C10 release hold. React Query final integration unverified. Physical and cross-device review deferred. See task-reports/UIR.12.md and test-reports/UIR.12/index.html.
Changed client/src/components/DailyCollection.jsx, dailyCollection.css, finance.css, FinancialCalculation.jsx, client/src/pages/Home.jsx, server/tests/CFD13.test.js and new client/uir12-zero.mjs. Existing shared quote rows retained. IST dueAt, explicit fine, collapsed green payable, latest green and total black. Interpreted middle/right as earlier and latest centered together and daily total aligned with outer metrics. Previous all-center assertion updated. No ledger, Query, storage scope or auth changes.
Final checkpoint 08:19 IST, roughly 9 min recovery. All runs complete. See test-reports/UIR.12/TESTS.md for commands, failures and comparison limits. No Git operations beyond inspection, no release or production access. G5 approval required for visual acceptance. Remaining time unknown.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.12 G5 Owner Review
EXECUTOR: CHATGPT
REASON: Visual acceptance only
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE for review only
CHATGPT INSTRUCTION: Show 390px Admin daily, Member collapsed and unpaid detail pairs in Hindi. Confirm visual acceptance. No separate Codex run or Git actions.

## UIR.12 | Permanent Universal Financial Calculation Design Lock | 23 Dec 2026
G2 owner directive for full-bleed #FFF0DB. DONE-DEV, G5 pending. Shared wrapper uses parent tokens, no unrelated padding changes. Build and both isolated CFD13 runs passed, 120/120 cream cases with exact 0px left and right, 10/10 absent when empty. V4 remains 29/55 developed, 0 verified, 26 remaining. C10 active. React Query final integration unverified. See task-reports/UIR.12-lock.md and test-reports/UIR.12-lock/edges.csv.
AGENTS.md, DECISIONS.md, CFD-RECEIPT-DESIGN-LOCK-V1.0.md govern client/src/components/finance.css and server/tests/CFD13.test.js. Full file list in task report.
Final checkpoint 08:38 IST. About 6 minutes. No failures. Both isolated runs exit 0, 26 cases per width across both modes. 80 embedded (including 60 variable padding), 20 deposit and 20 receipts, plus 10 empty cases. Color, square corners, margins, padding, common columns, overflow and offline reconnect passed. Evidence includes geometry.json, edges.csv and 60 detail screenshots. Physical and cross-device acceptance deferred to post-deployment Owner review. No production clearance. Remaining time unknown.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.12 G5 Owner Review
EXECUTOR: CHATGPT
REASON: Owner visual acceptance
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE for review only
CHATGPT INSTRUCTION: Review Next Installment, Deposit and both receipt screenshots in Hindi with the Owner. Keep the permanent lock and C10. Do not launch another Codex task for review.

## UIR.12 | Universal Financial Calculation & Print Standard V1.1 | 23 Dec 2026
Direct Owner G2 mandatory presentation correction. DONE-DEV, G5 Owner visual and language review pending. Permanent AGENTS, DECISIONS and receipt lock apply to all nested amounts. Shared component for Daily, Committee Details, Committee Balance, reports, loan summaries, Next Installment, payments and receipts. Unchanged ledger, receipts, React Query and isolation. 172/172, builds and three final isolated runs passed. 552 measured nested groups including 54 browser print carries. Initial print overlap fixed. No built-in PDF export claim. See task-reports/UIR.12-V1.1.md and test-reports/UIR.12-V1.1/index.html. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 and C10 hold remain. No release, Git or remote authorization.
Changes covered in task inventory. client/src/components/{FinancialCalculation.jsx,DailyCollection.jsx,dailyCollection.css,finance.css}, client/src/pages/{Home.jsx,FinancialReport.jsx}, server/tests/{CFD13.test.js,previewReview.mjs,calculationReview.mjs}. Preserve shared NestedCalculation, source-defined subtotals and zero-gap tokens. Initial short connector and print header overlap corrected. Documentation and evidence paths listed in task report.
Final checkpoint 09:10 IST, approximately 16 minutes, remaining Owner review time unknown. Fresh final owner capture matched previously saved corrected PNG byte for byte. Evidence at test-reports/UIR.12-V1.1/TESTS.md, checks.json, scope.csv and manifest.csv. 132 current screen captures and 35 browser PDFs (68 pages). Existing UIR.09 manifest is historical. This scope manifest is not a release tree. No standalone UIR Final Review Release phase list found beyond the current G5 gate. React Query final integration requires separate evidence. Physical mobile and cross-device acceptance remain separate post-deployment Owner checks. No automatic continuation to a new task.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.12 G5 Owner Review
EXECUTOR: CHATGPT
REASON: Visual and language acceptance of local calculations and print evidence.
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE for review only
CHATGPT INSTRUCTION: Show the Hindi + English ₹21,990 pair and A4 samples to the Owner. Review local inventory and limitations. Do not launch Codex for routine review. Obtain missing master phase text if more phases exist. Keep Git, push, deployment and C10 holds.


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

Changes under AGENTS V1.6.1, DECISIONS and UIR-REVIEW-RELEASE
- client/vite.config.js, server/server.js, server/review.js, server/reviewGateway.js, server/tests/reviewAccess.mjs
- docs/development/{CODEX-HANDOVER,ROADMAP,TASK-REGISTRY,STATUS,UIR-REVIEW-RELEASE,TESTS,CHANGELOG}.md, task-reports/R24.md, test-reports/R24.md and test-reports/R24-manifest.csv in that directory.
- Keep single-instance cookie gate, separate app authentication, isolated committee_preview and hard expiry. No Git or Render mutations. Actual hosting mapping, cost and reviewer approval unknown.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: R24 G5 Owner Release Review for restricted synthetic preview
EXECUTOR: CHATGPT
REASON: Review evidence and hosting boundaries with owner
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for Git writes and Render changes
CHATGPT INSTRUCTION: Review manifest and isolated no-cost service mapping with auto-deploy off. Obtain exact branch and Git action approval before publication. Keep deployment separate. No new Codex task for routine review.


## UIR.13 | 23 Dec 2026 | DONE-DEV · G5 Owner Review pending

Owner-authorized .01–.02 and .04–.10 completed locally. .03 cancelled, notification area preserved. Restored register, Expense and Add record, English non-navigation UI, scoped expandable labels, Home selection and seconds clock. Card reports and safe ledger deduction presentation implemented. Original opening and liabilities remain visible whenever needed. 250/250 automated tests, isolated Chrome, replica tests and PWA build passed after corrections. [Task](task-reports/UIR.13.md) and [tests](test-reports/UIR.13.md). V4 unchanged at 29/55 developed, 0/55 formally verified, 26 remaining. C08.01 G5 remains pending. C10 release blocker active. No Git writes or deployment.

Started 21:05 IST, local acceptance and gallery review completed 21:27 IST (about 22 minutes). Owner review duration unknown.
G2 direct UIR.13 Owner Review Corrections, AGENTS V1.6.1, DECISIONS, UIR.12 V1.1 and design locks. See task report for exact files, authorization, limitations and per-task architecture. Scoped React Query, disposable Chrome profiles and synthetic local replica. API fallback, selector, encoding, messaging mock flag and visual differences corrected. Historical and current build comparison in F:\Committee-Recovery\UIR.13-Audit\Review-2105\index.html. Keep legacy and unreconciled balances explicit. Physical mobile and cross-device review deferred. Approval required YES for G5 acceptance. Previous R24 manifest predates changes.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 G5 Owner Review, then R24 candidate reassessment
EXECUTOR: CHATGPT
REASON: Compare local screenshots and acceptance evidence with owner decisions
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE for review, SEPARATE REQUIRED for release
CHATGPT INSTRUCTION: Review index.html, the financial fallback and both reports. Record owner acceptance. Do not launch Codex for routine review. Reassess R24 before any separately authorized release.


## UIR.13.11–15 | 23 Dec 2026 | G5 review · narrow layout exception open

Owner directive “UIR.13.11–15 — Final Owner Approved Corrections” authorizes implementation and isolated testing. [Universal lock V1.1](design-locks/UNIVERSAL-LANGUAGE-FINANCIAL-DISPLAY-LOCK-V1.1.md) supersedes earlier conflicting language and display rules. .11–13 implemented, .14 three loan rows and authoritative interest implemented with a 320px large-value constraint, .15 checks executed. All headings, subheadings, buttons and navigation names are English. Hindi mode uses Hindi content in receipts and expandable interiors. Non-navigation UI remains English. No ledger changes. 250 automated tests passed, Chrome and PWA build ran successfully. The large interest example wraps on 320px in both modes. G5 acceptance pending before new R24 verification. V4 remains 29/55 developed, 0/55 formally verified and 26 remaining. C10 release blocker active. [Task](task-reports/UIR.13.11-15.md) · [Tests](test-reports/UIR.13.11-15.md).

G2 via V1.6.1 direct instruction, DECISIONS and V1.1 lock. See task report for exact files, shared scope, immutable accounting and acceptance exceptions. See tests for the first baseline failure, repair, large case, test runs and screenshots. Owner approval needed YES for G5 and any changed layout rule. No release authorization. Evidence F:\Committee-Recovery\UIR.13-Audit\Final-Language-Lock-V1.1\index.html

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13.11–15 G5 Owner Review, followed by new R24 release candidate verification
EXECUTOR: CHATGPT
REASON: Review the measured 320px constraint with the owner before changing any display rule.
CODEX REQUIRED: NO for G5
AUTHORIZATION: EXISTING SCOPE for review, SEPARATE REQUIRED for changed design or release
CHATGPT INSTRUCTION: Show the two 320px large examples and ask for a layout decision. Preserve C10, require a new R24 candidate check after G5 and keep Git and deployment separate.


## UIR.13.16 | 23 Dec 2026 | DONE-DEV · G5 pending

Owner directive “UIR.13.16 — Final Owner Financial Display Corrections” A–D. IST five-day window and six Member Details rows with inline count, pre-expense subtotal and signed expense implemented. Active and inactive allocations matched the ledger. No accounting, collection or payout rule changes. 260/260 automated tests, isolated Chrome and PWA passed after test reruns. Prior 320px extreme-loan wrap remains open. V4 unchanged 29/55 developed, 0/55 formally verified, 26 remaining. C10 production hold remains. [Task](task-reports/UIR.13.16.md) and [tests](test-reports/UIR.13.16.md).

G2 authorization V1.6.1, DECISIONS, V1.1 lock UIR.13.16 amendment. Exact files and architecture in task report. Preserve server subtotal reconciliation and IST date projection. Chrome timeouts recovered on serial runs and by foregrounding the tab. Physical review and G5 pending. Approval required YES for G5. No Git or deployment. Evidence F:\Committee-Recovery\UIR.13-Audit\UIR.13.16\index.html

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13.16 G5 Owner Review, then new R24 release candidate verification
EXECUTOR: CHATGPT
REASON: Owner review of payment dates and ledger display evidence
CODEX REQUIRED: NO for G5
AUTHORIZATION: EXISTING SCOPE for review, SEPARATE REQUIRED for R24 execution and release
CHATGPT INSTRUCTION: Show the UIR.13.16 gallery and earlier 320px large interest constraint. Record review before preparing the new R24 verification. Do not launch Codex for routine review.


## UIR.13 V2.1 | 26 Dec 2026 | G5 partial, release held
Direct owner scope A–G. Local date slots, upcoming lifecycle and dashboard, automatic authenticated selection, report activity and UI fixes. 267/267 unit tests, PWA, isolated Chrome/replica including multi-tab, quota, receipt, expense and correction checks passed after fixes. No live SCC binding, creation unavailable outside synthetic tests. Verified multi-membership contract missing. Dependency severity unknown. C10, G5 and R24 remain open. V4 unchanged 29/55 developed, 0/55 VERIFIED, 26 remaining. [Scope and exact files](task-reports/UIR13-V21.md) · [Runs, failures and Terminal sequence](test-reports/UIR13-V21.md).

G2 V1.6.1 owner directive UIR.13 V2.1 A–G. Follow DECISIONS subscription rules, UIR13 V2.0, V2.1 dates, universal V1.1. Existing User.committee only. No mobile linking. Require verified local transaction provider before allowing real creation. Preserve independent sessions and immutable allocations. No Git writes or release. Approval YES for trust mapping and membership architecture, no repeated routine approvals. Remaining time unknown.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 V2.1 A/B — SCC quota binding and verified Member identity contract
EXECUTOR: CHATGPT
REASON: Owner decisions needed on trusted identity and subscription authority
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: Resolve mapping, transaction consistency and membership proof with Owner. Use PowerShell for routine reruns, no separate Codex task for those.


## UIR.13 V2.1 remaining A–F | Temporary Testing Quota V1.0 | 26 Dec 2026
G2 direct owner scope. DONE-DEV in disposable test runtime, G5 pending. Explicit synthetic Admin allowlist only, five committees, 15 memberships per committee, 75 aggregate, zero charge. Inactive rows and matured committees retain capacity. No production activation, paid services, mobile matching or automatic migration. Shared login by authenticated invitation and explicit acceptance, local financial identities, independent selection, scoped revocation. First link rotates password and revokes sessions. Shared Admin resets blocked. Real SCC stays scheduled for C08. 270/270 automated checks, PWA, quota, membership, Chrome, replica, message, correction, receipt and geometry runs passed after fixes. V4 unchanged 29/55 developed, 0/55 formally VERIFIED, 26 remaining. C10, dependency review and R24 release holds remain. [Task and exact files](task-reports/UIR13-V21-AB.md) · [Evidence and failures](test-reports/UIR13-V21-AB.md).

V1.6.1 G2 remaining implementation directive, DECISIONS, C06 ownership, C08 entitlement, CFD V1.3, UIR13 V2.0 plus V2.1 dates. Existing login User owns original membership. Non-login User.accountRef binds each accepted membership. Test-only provider implements resolve(scope,session) and requires the disposable replica. Do not register it in production. Approval YES for new recovery policy, production migration or real SCC activation. Routine verification within existing scope via powershell.exe -NoProfile -File .\docs\development\test-reports\UIR13-V21-verify.ps1. About 16 minutes elapsed. Remaining estimate unknown.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 V2.1 G5 Owner Review and shared-account recovery policy
EXECUTOR: CHATGPT
REASON: Review security boundaries and decide who may recover a shared login
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: Review local evidence. Keep Admin resets disabled for shared accounts. Use PowerShell for routine verification without a separate Codex task.

16:06:29 IST | UA V1.1 | G2 remaining UA V1.1 owner directive 26 Dec. Inspected authController login/session, middleware/auth verifySessionToken, Session/User schemas, client AuthContext/api/SocketContext/MessageContext token guards, UIR13-V21-AB and policy. Reuse JWT bcrypt mongoose session and committee adapters. 199 checkpoint hashes verified | CODEX core mail, recovery, PIN and session then membership, approvals, UI, tests. Inspect outboxes and electorate. CHATGPT historical membership ambiguity. POWERSHELL regression/build | No tests yet. 270 historical. No Voter ID matches. No live provider | CODEX-HANDOVER, UA-PROGRESS, UA-RECOVERY, task-reports and test-reports UA-V11 | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:08:29 IST | UA V1.1 | Device core implemented: session generation, rotation, access 15m, idle 90d absolute 365d, PIN atomic failure count and lock | CODEX email tickets and committee signup then identity and UI. POWERSHELL run replica later | node --check authController and device, pinOK/usable smoke exit 0. Integration untested | server/universal-auth/{core,device}.js, models/index, controllers/authController, middleware/auth, routes/index | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:09:44 IST | UA V1.1 | Email, owner password, activation handlers wired. Inspected User/Session, authController, memberCapacity, appController and m29Replica. Adapter defaults unavailable. Real SMTP not authorized | CODEX remove credential routes, ID search and approvals. Then client lock, tests. CHATGPT inactive rules | node --check accountSecurity.js and mail.js exit 0. Mock replica pending | server/universal-auth/mail.js controllers/accountSecurity.js routes/index.js | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:11:07 IST | UA V1.1 | Committee handlers deny credential and direct identity edits. ID + one-time code, activation via quota reservation, identity snapshots, per-roster tally, consent, stale guard and explicit apply wired. Inactive affected association fails closed. | CODEX synthetic mail/session/identity tests then browser UX. Update stale fixture contracts, keep historical tests | syntax identity/appController and zero threshold smoke pass. Runtime not yet run | server/controllers/{appController,identity,memberships}, routes/index | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:12:24 IST | UA V1.1 | Added synthetic mailbox and disposable UA fixture, changed CDP cookie injection | CODEX diagnose UA replica then UI. Old membership fixture still requires activation updates | Before long test: node server/tests/m29Replica.mjs $mongo "$o/candidate" CFD13 --ua | server/tests/{mockEmail.js,uaReview.mjs,m29Replica.mjs,m29Devices.mjs} | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:13:09 IST | UA V1.1 | UA1 exit 1 after PIN and mail pass. Fixture reused changed email, duplicate correctly blocked. Corrected synthetic email. Server derives per-account outbox key after login only. | CODEX rerun UA2 then UI unlock + protected storage | ua1.log preserved. No live email. Browser pending | server/tests/uaReview.mjs, server/universal-auth/device.js | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:14:36 IST | UA V1.1 | UA2 replica PASS rotation/replay/PIN/email/identity. Vault and outboxes integrated, API and socket credentials moved to memory. Partial patch error inspected and corrected. | CODEX AuthContext and UI, migration of legacy tests. POWERSHELL candidate build after UI | ua2.log exit 0. Vault browser and offline pending | client/src/universal-auth/vault.js services/{api,financialQueue} utils/messageOutbox context/{SocketContext,MessageContext} | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:17:01 IST | UA V1.1 | UI forms, memory credentials, serialized renewal, unlock and pending storage integration, existing/new member paths, identity UI. Removed reset and password controls. Photo in Profile. | POWERSHELL candidate build + unit; CODEX browser and updated fixture contracts | ua2 API pass, first PWA and full automated run pending | client/src/universal-auth/Security.jsx, context/AuthContext, components/{IdentityRequests,MembershipRequests,Layout}, pages/{Login,More,Members}, server/controllers/authController | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

16:20:34 IST | UA V1.1 | First build and unit run, client test backup verified | Adapt IDB tests and run browser | build 0, unit 268/270 RT05 OB01/05 failed | client/tests, candidate, unit.log | Backup %TEMP%\UA-1605 | Local only. Pending real mail, G5, C10. Continue with Get-Content docs/development/UA-PROGRESS.md -Tail 12 and inspect named files.

## UIR.13 V2.2 | 26 Dec 2026 | DONE-DEV • G5 pending

Owner approved 01–18 on preview/messaging-ui, JPEG and video confirmed in F:\Committee-Recovery. Supersedes ordinary 60-second background and 300-second inactivity PIN prompts. Real lock signals, restart, revocation, explicit lock, enrollment, offline safeguards and session limits remain. Header and animated dashboard share scroll and theme. Original Login plus separate recovery. Profile identity only, committee actions in Settings. Retain scoped query cache through app switches. Next Installment shows the projected window without paid status. Scoped XLSX and paginated PDF exports. See design-locks/UIR13-V22.md and task-reports/UIR13-V22.md.
- [x] Local implementation and targeted verification 01–17. Native 270/270, PWA build and isolated reruns passed. See test-reports/UIR13-V22.md for all attempts, files, timing and limits.
- [ ] G5 owner review. Physical Android, native status icons, OS lock, installed app, Excel desktop, hosted cold start and real provider acceptance outstanding. V4 29/55 developed, 0/55 verified, 26 remaining. No additional schedule credit. SCC, dependency and C10 holds remain. No main or production authorization.

UIR.13 V2.2.18 • 26 Dec 2026 22:14:56 IST • DONE-DEV / G5
Scoped 25-file commit 34f6dc2bb1a725e45e28c25008a78525678afe9d matched git ls-remote origin refs/heads/preview/messaging-ui after non-force push. Main untouched. No hosted deployment verified. git diff --cached --check and manifest/secret patterns passed. 21:41:08–22:14:56 IST = 33m48s through delivery. Local evidence docs/development/test-reports/UIR13-V22.md. Preserve owner untracked work. Rerun from documented commands only if needed. Confirm with git rev-parse HEAD and git ls-remote origin refs/heads/preview/messaging-ui.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 V2.2 G5 owner review
EXECUTOR: CHATGPT
REASON: Review evidence and owner runtime acceptance
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE
CHATGPT INSTRUCTION: Review task-reports/UIR13-V22.md checklist with Owner, separate Android and desktop Excel evidence. Do not infer release authority.

## UIR.13 V2.2.1 | 26 Dec 2026 | G5 pending
Owner corrections 01–08 DONE-DEV. Native displacement drives parallel header, art, theme and continuous Bell color. JPG primary references, continuous fade, confined motion, automatic/manual slides. Login prose removed. Daily finals share the heading token and installment rows share Member Balance dividers. No financial or authentication changes. See design-locks, test-reports and task-reports/UIR13-V22.md. Native 270/270, PWA, gesture, credential and 120 installment captures PASS. Android physical acceptance pending. V4 29/55 developed, 0/55 verified, 26 remaining. No main or production access. C10, dependency and SCC holds continue.

UIR.13 V2.2.1 • 26 Dec 2026 23:29:53–23:43:50 IST • 13m57s through push verification. 01–08 DONE-DEV. Scoped diff and secret pattern checks passed. 11-file commit 8835d7a39e9a12b5d7cc168ec47fe73a83616529 matched git ls-remote origin refs/heads/preview/messaging-ui. Main untouched, hosted deployment unverified. Recovery via git show --stat 8835d7a and docs/development/test-reports/UIR13-V22.md. No further Git writes authorized.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 V2.2.1 G5 Owner Review
EXECUTOR: CHATGPT
REASON: Review physical Android behavior and owner acceptance
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE
CHATGPT INSTRUCTION: Use task-reports/UIR13-V22.md and verify hosted revision before owner review. Keep all release holds.

## UIR.13 V2.2.3 | 27 December 2026 | G5 pending

Owner scoped 01-12 and pinned package approval. V1.6.1, DTRP, UIR13-V22 design lock and test report apply. Admin and Member native document scroll, half-speed ad, white transition starting halfway, bell and clock, full upper surface. Verified browser matrix, 272 tests + 6 gateway tests, PWA and Android sync passed. Failed timeline, inset alignment and outdated gateway fixtures corrected. Android assembleDebug 9009, missing JDK 21 and SDK 36. Physical acceptance, native API, system icons and hosted revision pending. No whole-task credit. V4 developed 29/55, verified 0/55, remaining 26. C10, SCC, dependency and main holds continue. See task-reports/UIR13-V22.md and test-reports/UIR13-V22.md.

### V2.2.3 recovery and routing

Recovery F:\Committee-Recovery\UIR223-2727. See commands.txt, files.txt (70 exact preview paths), verified.txt, final/ and profile/. Local-only updates in docs/development to STATUS, TASK-REGISTRY, DECISIONS, ROADMAP, TESTS, CHANGELOG and CODEX-HANDOVER. Gate HTTP 200 before delivery proves reachability only. Prior auto-review rejected git add pending separate Git confirmation. Use git status -sb, git rev-parse HEAD and git ls-remote origin refs/heads/preview/messaging-ui before any continuation. Initial remote dd2bbdbfcf61f02f6d208dcf3a3178acae16413b. No user dirty content staged. Site code receives native bridge privileges on the configured review origin. Verify HTTPS review host before Android use. Native integration instructions and pinned versions in task-reports/UIR13-V22.md. No production actions.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: V2.2.3-12 scoped review Git delivery, then 08-11 Android verification
EXECUTOR: POWERSHELL
REASON: Deterministic scoped delivery and prerequisite check
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for Git as requested by auto-review and any SDK installation
CHATGPT INSTRUCTION: Confirm authorization, verify hashes and HEAD, use only approved 70 paths and preview/messaging-ui. Do not launch Codex for routine Git or tool checks. G5 stays open.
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
Document scroll timeline at 0.5x, rAF fallback, cached H excluding header, pure white plane and mobile-time share P, original bell and avatar. Universal Native Bridge registers Android ReviewStatusBar, AndroidX checks flag after lifecycle changes. P >= .38 dark icons, below .30 white. Physical phone cause unconfirmed. 288/288 positions exact on repeat, first profile one drop. 13:50 to 14:07 IST about 17 minutes. APK signer matches previous local build. APK F:\Committee-Recovery\UIR224-1352\delivery\Committee-Review-V2.2.4-debug.apk SHA256 9A274B97B83356849B39BB00F25FA2421D362E015B468F27B911AE5EF718453C.
11 committed files
client/android/app/src/main/java/com/committee/management/review/MainActivity.java
client/android/app/src/main/java/com/committee/management/review/ReviewStatusBar.java
client/src/components/Layout.jsx
client/src/components/dashboardPanel.css
client/src/universal-ui/DashboardSurface.jsx
client/src/universal-ui/nativeBridge.js
client/tests/nativeBridge.test.js
docs/development/task-reports/UIR13-V224.md
docs/development/test-reports/UIR13-V224.md
server/tests/m29Devices.mjs
server/tests/v22Review.mjs
Local records only docs/development/{STATUS,ROADMAP,TASK-REGISTRY,TESTS,DECISIONS,CHANGELOG,CODEX-HANDOVER}.md. Generated ignored dist-native, Android assets and debug build refreshed.
Git diff --check, scoped secret pattern scan, git add with explicit files.txt, git diff --cached --check, git commit with explicit paths, git push origin HEAD:refs/heads/preview/messaging-ui, git ls-remote all passed. LF/CRLF warnings only. See scoped.diff, refs.txt, apk-verified.txt, render.txt, state.txt.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: V2.2.4-08 Render revision and physical Android G5
EXECUTOR: CHATGPT
REASON: Owner must see real status icons, scroll and header on both dashboards
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE for review, owner acceptance required. Release separate.
CHATGPT INSTRUCTION: Compare Render deploy SHA with preview, guide owner through UIR13-V224 mobile checklist and record results. No new Codex task for routine review. Keep main HOLD.
## UIR.14 V1.5 | Controlling owner amendment 28 December 2026
UIR.14-OTP-FUTURE is entirely deferred. This supersedes every OTP reference in the original directive including UIR.14.04 and .16. No generation, storage, delivery, verification, in-app or SMS OTP and no OTP infrastructure in this phase. Preserve the 50% eligible active-member threshold and the existing explicit Admin final Apply workflow wherever required. Email verification links, password and MPIN, both recovery flows, operational notifications and Home approval actions remain in scope. Future OTP requires a new scope. No completion credit.
UIR.14.07 owner clarification: count currently active members only in both numerator and denominator. Posted monetary amounts are unaffected by later deactivation.
## UIR.14 V1.5 | 28 Dec 2026 | Local review candidate
Direct owner G2 plus later clarifications. Overlay 16 planned modules, 80 proposed checks, no added C01–C18 task credit. V4 P01 remains developed 29/55, formally verified 0/55, development remaining 26. Previous V224 four owner checks accepted separately. Active members only for both counts, name-change voting preserved, OTP fully deferred. C10, production and main HOLD.
Local features and limitations in task-reports/UIR14.md. Tests in test-reports/UIR14.md. 279 selected unit tests, 6 review access, isolated real Chrome and synthetic replica suites passed after documented corrections. Physical checks pending. SCC support delivery, real email, real push, legal/domain and deployment revision not verified. Final Android v2 signature, application ID, server URL, build fingerprint and delivery checksum verified. Local delivery F:\Committee-Recovery\UIR14-20261228-2208\delivery\Committee-UIR14-review-debug.apk
SHA256 C28438BB90E4E63A28F97A9168D0D5711D261CC9BAF93DC3366A17FCAC62BEBA
Review Git write blocked by automatic approval review at staging pending separate approval. No staged changes. HEAD and last live preview SHA 8e4fadcbffc8657c8b9d562b5cc75f4ada53f9c9. G5 not granted.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14.16 review Git and Render revision gate
EXECUTOR: POWERSHELL
REASON: Scoped manifest, tests and APK already prepared. Read-only verification first.
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for Git writes after automatic approval rejection.
CHATGPT INSTRUCTION: Read design-locks/UIR14-V15.md, DECISIONS, handover and both UIR14 reports. No separate Codex task for routine commands. Check git status -sb, git rev-parse HEAD and git ls-remote origin refs/heads/preview/messaging-ui. Confirm 44 manifest hashes. Only following authorization, stage only the manifest, scan staged diff and commit and push only preview/messaging-ui. Confirm SHA before Render check. If automatic deployment is unavailable open Render Dashboard, select committee-review, check branch preview/messaging-ui, use Manual Deploy then Deploy latest commit only for the checked SHA, confirm successful Events SHA. Do not adjust credentials or access expiry. Physical G5 separately after SHA verification.
## UIR.14 V1.6 | 29 December 2026 | 5 scoped corrections
V1.5 review baseline confirmed locally at 83e4c54b73e452dc7b8a1e81104f9f65ca3776dc on preview/messaging-ui. Supersedes the older pending V1.5 Git note. Owner direct G2 V1.6, new Git authorization required. No changes to main or production.
C01 full mobile profile with initials and regular name. C02 Android-only text fitting and equal gaps. C03 global header only on Home. C04 Add Member opens irrespective of quota availability, no change to eligibility, grants or quota. C05 only the member-row status is English-only. No OTP work. See design-locks/UIR14-V16.md, task-reports/UIR14-V16.md and test-reports/UIR14-V16.md.
279/279 selected tests, gateway 6/6, before/after Chrome matrices, role and membership integration, PWA build passed. One CSS-only regression failed before harness correction and passed on re-entry. Android physical review separate. V4 P01 29/55 developed, 0/55 formally verified, 26 remaining. No new official count, no owner acceptance. Existing C10, external email, background push and SCC holds retained.
# UIR.14 V1.6 | 29 Dec 2026 | Local review candidate
Measured 00:28:44 IST through 00:43:40 IST, 14 min 56 sec including build and signature verification. Separate file copy, handover and owner review time excluded.
Owner G2 for corrections C01–C05, 5/5 implemented, G5 pending. P01 29/55 developed, 0/55 verified, 26 remaining. C10 and production hold. No OTP, migration, credential or quota policy changes.
- C01 Profile width and reference proportions, existing initials. Mobile max-width removed. Full viewport and identity checked on 16 combinations.
- C02 Android adapter or WebView UA triggers actual text fitting. Old grid and percentage padding did not reserve divider space reliably. Date and time each 4px from divider in both languages for both roles at 320, 360, 390 and 412. Physical WebView and font scaling pending.
- C03 Layout previously showed global header throughout. Home only, hidden behind Profile. Separate report routes, full-screen Messages and zero offset on non-Home main verified.
- C04 Missing quota disabled the entry before click. Existing form now opens, unavailable capacity prevents submission, repeat guard added. Valid and missing quota, duplicate link, paid capacity, activation and privacy checks passed using synthetic identities.
- C05 Local translation override only. Existing Active/Inactive colors, font size, weight and padding matched in both modes.
279 selected tests, 6 gateway, browser regression and isolated suites PASS. PWA and native Vite builds, Capacitor copy, offline Gradle (51s), signature, URL, compiled revision and signer compatibility PASS. Old dataset-only emulation failed, then corrected to Android UA before mount. PnP denied in sandbox, authorized check found zero ADB devices. Android install/update, status icons, back and cross-device G5 pending. Unverified external email, background push, SCC remain separate.
APK F:\Committee-Recovery\UIR14-V16-20261229-0029\delivery\Committee-UIR14-V16-review-debug.apk
SHA256 40C5394A8F66E34412887E8FA4FDCFDE4531A1C422520359641390488ECB89FB
Recovery F:\Committee-Recovery\UIR14-V16-20261229-0029
UIR14-V16.md in docs/development/task-reports and test-reports. Evidence gallery evidence/review.html, full logs and compare.txt. Verified baseline backup C:\Users\Surya\AppData\Local\Temp\UIR14-V16-20261229-0029\backup. SHA256 release-manifest.txt covers 7 files only. 10 local records outside Git (design-locks/UIR14-V16.md, task-reports/UIR14-V16.md, test-reports/UIR14-V16.md, STATUS, ROADMAP, CHANGELOG, DECISIONS, TESTS, TASK-REGISTRY and CODEX-HANDOVER). Existing ignored native generated assets and APK rebuilt. Baseline unchanged 83e4c54b73e452dc7b8a1e81104f9f65ca3776dc, no index changes, commit, push or deployment. Proposed paths:
client/src/components/Layout.jsx
client/src/pages/Home.jsx
client/src/pages/Members.jsx
client/src/universal-ui/surface.css
server/tests/membershipReview.mjs
server/tests/v16Review.mjs
server/tests/v22Review.mjs
## NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.6 review Git gate then Render SHA verification and physical G5
EXECUTOR: POWERSHELL
REASON: Deterministic manifest validation and authorized review delivery only.
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED for git add, commit and push to preview/messaging-ui for only the 7 listed paths.
CHATGPT INSTRUCTION: No separate Codex task. Obtain one explicit scoped Git approval first. Before any Git writes run the read-only checks below. On approval confirm unchanged scope, audit staged diff, commit only listed paths, push only preview/messaging-ui, then compare local, remote and Render Events SHA. Never infer release from HTTP 200. Check phone only after the review server serves the matching SHA. Main and production remain HOLD.
Read-only PowerShell continuation (one check block, no remaining implementation cells)
Set-Location F:\committee-management
git status -sb -uno
git rev-parse HEAD
git diff --cached --name-only
$root='F:\Committee-Recovery\UIR14-V16-20261229-0029'
Get-Content "$root/release-manifest.txt" | ForEach-Object { $sha,$path=$_ -split ' ',2; if((Get-FileHash -LiteralPath $path).Hash -ne $sha){throw $path} }
Get-FileHash "$root/delivery/Committee-UIR14-V16-review-debug.apk"

## UIR.14 V1.7 | 29 December 2026
# UIR.14 V1.7 | 29 December 2026 | G5 pending
Owner direct G2 Android Home date, divider and time only. preview/messaging-ui b1d98d0eb2ce9596b59532707f56eefe68548bda. AGENTS V1.6.1, DTRP, CHRP, V4, owner V1.7 request and V1.6 design lock. Preserve all other UI, services, status bar, accessibility, financial and release gates. No new credit. Developed 29/55, verified 0/55, remaining 26. C10 release blocker. No staging, commit, push or deploy.
Recovery F:\Committee-Recovery\UIR14-V17-20261229-1103 | verified external source, reports and generated asset backups before respective edits. Owner untracked files excluded.
## Diagnosis and correction
Owner supplied upper Render and lower Android comparison. Lower year touches clock. No device CSS viewport, WebView version, cached asset identity, glyph font, text zoom or scale can be inferred reliably from raster dimensions. MainActivity registers plugins without a zoom override. Local native adapter is optional on hosted builds. In oldSim.log the V1.6 hosted bundle chose web despite a simulated native Android Capacitor bridge without the wv marker. With marker the earlier Android path did fit in Chrome. This proves a detection gap only. Installed app root cause unconfirmed. No forced zoom or arbitrary percentage cuts.
Common MobileClock now checks injected Capacitor isNativePlatform and getPlatform. Native-only 52.4/47.6 grid retains divider, end/start alignment and tabular digits. Replace fixed 4px by 32 header units (approximately browser clock inset at mobile widths). Fit full text against inner width less insets, border and 1px reserve, tracking requested size across iterations to avoid compounding computed zoom. Observe line size and font loads. Same family, weights 500/700, line heights and original browser fitting. No separate header. Date may shrink for long localized labels. Native font fallback and scaling still need validation.
## Evidence
Chrome isolated loopback replica and synthetic sessions. Admin/Member x bilingual/English x 320/360/390/412 DPR 2. September 30 2026 long date. Fixed clock for browser comparisons. Simulated bridge switches AM/PM on live one-second interval. Text ranges measure advances, not raster ink. See visible/comparison.html, visible/measurements.csv and role JSON. Initial ad-open screenshots unsuitable, repeated visible captures after scroll. oldSim detection failure preserved. First PnP query denied, privileged present-device check found no ADB interface. No emulator in SDK. Public GET timed out. No authenticated remote call. Native WebView, font scale variations, actual install, offline behavior, cache, deployed revision and owner acceptance pending. Configured review URL takes precedence over bundled assets when connected. No guarantee of new hosted UI from APK alone.
Retry HTTP 200 without identifiable public index bundle. No release inferred. Initial npm build excluded from tests. Both compared Vite production outputs built with envFile false, relative isolated URLs, PWA on. Separate native build REVIEW_BUILD=1, Capacitor copy and offline Gradle assembleDebug exit 0 (chunk-size and flatDir warnings). apksigner verify --print-certs and aapt compared V1.6 and V1.7 successfully. Same certificate, com.committee.management.review and versionCode 1, update metadata compatible. apk.txt includes review origin and verified embedded build ID from build-manifest.txt. files.txt is final proposed 5-file manifest, differs only in v17Review test scroll and capture timing after native build. No application changes since APK build.
APK F:\Committee-Recovery\UIR14-V17-20261229-1103\delivery\Committee-UIR14-V17-review-debug.apk
SHA256 2D46B2EECBC6EB225F56B38A4E4C9D52E2B3ACE3EF35D89CF26615C3B3556A6B
## Exact changes
Source and tests only for proposed review commit
client/src/components/Layout.jsx
client/src/universal-ui/surface.css
server/tests/v16Review.mjs
server/tests/v17Review.mjs
server/tests/v22Review.mjs
Local docs only under docs/development: design-locks/UIR14-V17.md, task-reports/UIR14-V17.md, test-reports/UIR14-V17.md, CODEX-HANDOVER.md, TASK-REGISTRY.md. Generated ignored native build outputs excluded. See commands.txt for reproduction, continue.ps1 for read-only checks, CHECKPOINT.md and logs for timeline. Initial Windows wildcard search and absent default MongoDB path resolved using V1.6 reproduction file. git diff --check and node --check server/tests/v17Review.mjs clean, Windows line ending warnings only.
## Tests and observations
Before and post runs each 279/279 existing selected client/server tests and 6/6 review gateway, exit 0, zero skipped. Do not sum repeat runs. Broad C-numbered and CFD suites not selected for this header task. V17 visible runs all exit 0. 64 measurements, 16/16 byte-identical browser PNG pairs. No time overlap or clipping. Long English browser text ranges intrude into divider by 0.4375/0.125/0.40625px at 320/360/412 respectively on both roles, 6 unchanged flags before and after, outside Android correction. No browser design edits. Chrome + WebView UA before and simulated bridge after each clear 16/16. At 360px bilingual DPR 2 date 12.9997 to 12.8309px, clock 16.3329 unchanged, gaps 4/4 to 10.65625/10.65625px. Browser remains 12.9997 and 16.3329px, 8.265625/14.25px. Sim gaps 9.46875, 10.65625, 11.546875, 12.203125px on each side in order of viewport width. No Android runtime numbers.
First regression, browser and v16 commands returned 0 but PowerShell scalar splatting omitted specialized options, repeating plain --v22. Count only one ordinary browser regression. Explicit array reruns bridgeRegression and legacy16 used for specialized checks. Both passed, including real-date UA and simulated bridge, mobile touch, navigation and V1.6 long labels.

regression exit 0
browser exit 0
unit exit 0
gateway exit 0
v16 exit 0
bridgeRegression exit 0
legacy16 exit 0
before exit 0
after exit 0
uaBefore exit 0
sim exit 0

Measured 11:01:47 IST to 12/29/2026 11:16:57, elapsed 00:15:10. Owner review time unknown.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.7 review branch release and Android acceptance
EXECUTOR: POWERSHELL
REASON: Verified manifest and review deployment checks
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: No separate Codex task. Obtain explicit five-file Git approval, verify preview/messaging-ui and hashes, review staged diff before commit, push only approved preview, confirm Render Events SHA and phone build identity, then owner checks. Main and production HOLD.

## UIR.14 V1.7 Fast App | 30 Dec 2026 | G5 partial
Separate from the Dec 29 clock correction. Local overlay .01 Connection, .02 Progress, .03 Lock, .04 Navigation, .05 Secondary and Help, .06 encrypted pages, .07 scoped change reconciliation. Local implementation and selected tests only. Physical acceptance, Add Member owner review, deployed identity, native secure storage and full synchronization coverage remain open. No new V4 task credit. P01 29/55 developed, 0/55 verified, 26 remaining. C10, Main and Production HOLD. See task-reports/UIR14-V17-FAST.md and test-reports/UIR14-V17-FAST.md.

G2 owner pasted FINAL MASTER EXECUTION PROMPT, seven tasks on preview/messaging-ui c506ebd7c804224e8e00c80a36fe2326823886ce. AGENTS V1.6.1, DTRP, DECISIONS and FAST design lock. Preserve verified session and committee before encrypted reads. Server computes authorized projections. See FAST task report for full file list and FAST test report for failures. 91 client, 194 server and 6 gateway passed. Browser PWA and signed review debug built. APK uses remote review URL. Approval YES for release only. No staging, live changes or signing changes.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.7 G5 review of offline, sync and Android limitations
EXECUTOR: CHATGPT
REASON: Owner acceptance and deployment decision
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: Review FAST reports and exact manifest. No separate Codex task for routine verification. Obtain separate permission before Git writes or preview deployment. Confirm hosted SHA before Android acceptance.

## UIR.14 V1.8 corrections | 31 Dec 2026 | engineering handoff
Separate local overlay for C01–C10 corrections under Owner V1.8 V1.0 and Hybrid V3.0. Physical V1.7 review accepted 8 of 15 checks. C01 network, C02 compact unlock, C03 real restricted shell, C04 startup, C05 read-only data, C06 prefetch, C07 Settings groups, C08 full-screen Help, C09 invitation removal and C10 receipt grouping integrated locally. Targeted evidence only. Terminal validation and APK, native storage assurance, complete event replay and physical acceptance pending. P01 29/55 developed, 0/55 verified, 26 remaining. No official task credit. Existing C10 release blocker, Main and Production HOLD. See task-reports/UIR14-V18.md and test-reports/UIR14-V18.md.

Baseline f075b632e0fc8c032d2d4a5af659dbccd383def5 on preview/messaging-ui. Direct owner FINAL CORRECTION MASTER EXECUTION PROMPT V1.0 plus offline reply recorded in DECISIONS. AGENTS V1.6.1 and V1.8 Terminal split. Shared Frame, scoped projection snapshots after authorization, native network callback. Frontend on remote review URL still depends on hosting. Failed stale assertion and measured checks in test report. Complete manifest, recovery and next command in F:\Committee-Recovery\UIR14-V18-20261231-1244. Approval NO for Terminal verification, YES for Git or deployment. Next benefit is an installable review candidate after successful gates.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.8 Stage 2 local validation and review APK
EXECUTOR: POWERSHELL
REASON: Deterministic final tests, comparison, build and checksum
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE
CHATGPT INSTRUCTION: Run only the supplied Terminal cell. No separate Codex task for routine operations. On a confirmed failure use the failed step and local logs for scoped correction. Git writes and deployment require separate approval.

## UIR.14 V1.8 | C10.03 Atomic verification correction | 31 Dec 2026
Direct targeted owner instruction, V1.8 offline decision preserved. Only server/tests/atomicWorker.mjs changed in executable code. The fresh worker previously used an enrollment-only login for deposits. It now enrolls via the real auth/pin endpoint and uses the issued session. No production or client changes. Original terminal-20261231-131328 failure preserved. Corrected isolated --atomic and --ua exit 0. Interruption 73 and replay 0 unchanged. Native assertion absent on rerun. No release credit. P01 29/55 developed, 0/55 verified, 26 remaining, C10 HOLD.

Evidence F:\Committee-Recovery\UIR14-V18-20261231-1244\atomic-fix-1319\REPORT.md. Other workspace edits in this correction are this handover and TASK-REGISTRY.md. Preserve previous evidence and use the corrected manifest. Terminal resumes at membership. APK, physical and hosted acceptance pending.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.8 remaining checks and review APK
EXECUTOR: POWERSHELL
REASON: Verified reusable stages and corrected isolated fixture
CODEX REQUIRED: NO
AUTHORIZATION: EXISTING SCOPE
CHATGPT INSTRUCTION: Use Resume-V18-Atomic.ps1 once. No separate Codex task for routine verification. No Git or deployment approval.
