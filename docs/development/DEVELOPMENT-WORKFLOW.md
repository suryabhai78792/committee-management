## Permanent owner amendment | V1.5 + CHRP v1.0 | 18 Dec 2026 | WF-M29

This amendment controls routine execution and reporting over older instructions and templates below. Keep the approved specification, G2 scope, safety gates and G5 Owner Review. A scoped approval covers test planning and selection, mock and demonstrably isolated runtime tests, ordinary bug fixes and integration corrections, dedicated local test process startup and shutdown, verified external backups before edits, regression tests, builds, evidence, documentation and schedule updates. Decide and execute these without repeated owner decisions. Preserve failed attempts and owner changes.

Ask separately only for material additions, changed business rules, wider scope, risky operations, production changes or data access, package installation, costs and actions outside authorization including Git writes, publishing or deployment. Never bypass platform or sandbox approvals. Keep existing services, credentials and real data isolated. Stop on missing contracts or material blockers for affected work, finish independent safe checks and stop at G5. Never infer permission for another task.

During work communicate only essential progress and immediate material blockers. Give one compact Hindi handover with English technical terms, targeting 100–150 words even when blocked. Use these Markdown fields in this order.

- **TASK:** ID, outcome and gate
- **PROJECT:** Developed / Verified / Remaining
- **MODULE:** Current module progress
- **DONE:** Completed user-facing capabilities and applicable delivery status
- **TEST:** Passed / Failed / Build, distinguish historical evidence
- **PENDING:** Material gaps, skips, unrun gates and blockers
- **TIME:** Measured actual / estimated remaining or Unknown
- **NEXT:** Task and user-facing benefit
- **EVIDENCE:** Local report paths

Keep the full C01–C18 table in docs/development/TASK-REGISTRY.md, with separate development and verification counts. Keep commands, files, timing, all failures, fixes, test results and technical evidence in local task and test reports. Preserve historical reports. Earlier presentation formats apply only as history.


## V1.5 + CHRP v1.0 • 18 Dec 2026

Use [CHRP v1.0](REPORTING-STANDARD.md) for exactly one compact final handover. This overrides earlier presentation instructions only. Preserve V1.5 approval gates, evidence, testing and local reports.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Apply [V1.5 scorecard](REPORTING-STANDARD.md) and [registry](TASK-REGISTRY.md) after each approved task, even if blocked or failed. Keep complete evidence local. V1.5 supersedes older presentation order only. Reuse focused G0 reads, keep the actual gate and stop for review.

## V1.4 — Permanent concise reporting • 18 Dec 2026
Follow [REPORTING-STANDARD](REPORTING-STANDARD.md) and update [TASK-REGISTRY](TASK-REGISTRY.md) after every approved task. This supersedes older chat formatting only. Keep V1.3 single scoped approval. Record blocked and failed outcomes at their actual gate. Stop at review. Use STATUS for current work.

# V1.3 — Method 3 • Smart Spec-Driven Development with Single-Approval Scoped Execution
Permanent default from 18 Dec 2026. This section overrides conflicting earlier workflow instructions. Preserve earlier schedules, blueprints, decisions, evidence and all compatible safeguards. Use the existing G0 audit and focused reads.
ChatGPT defines plans, business logic, architecture, calculations, specifications and acceptance criteria. An owner's explicit implementation prompt is G2 only for its exact task, revision and scope. Questions, drafts and historical prompts grant nothing.
One approval covers relevant inspection, verified external backup, coding, integration, executable tests, authorized checks and build, ordinary in-scope fixes and reruns, and documentation. Proceed without repeated ordinary approvals. Preserve failures in evidence. Automatically update schedules, status, test evidence and task reports. Report measured elapsed time when available, remaining effort and separate development and verification counts. Stop for owner review after the approved task.
Stop for material blockers, missing contracts or separate approval for changed business rules, wider scope, packages, migrations, destructive actions, service starts/restarts, database access, Git commit, push or deployment. Respect tool and environment permissions. Never trade security, financial correctness or testing for speed.

# Spec-Driven AI Development — v1.2
Effective 18 December 2026. Workflow policy, not approval of any implementation.
Read with AGENTS.md, DECISIONS.md and TESTING-PROGRESS-POLICY.md. Retain all schedules. The current repository determines actual implementation; documentation describes intended behavior and historical evidence.

## Roles and gates
| Gate | Responsible | Input → output | Stop condition |
|---|---|---|---|
| G0 Inventory | Codex, read-only | actual repo, relevant docs, diff, scripts → sanitized inventory and discrepancies | no edits, no tests with side effects |
| G1 Specification | ChatGPT + owner | requirements + actual contract evidence → draft logic, examples, scope, acceptance tests, risks | unanswered business decisions remain open |
| G2 Approval | Owner | exact task ID, spec revision, paths, tests, permissions → explicit implementation approval | draft is never approval |
| G3 Implementation | Codex | approved spec → minimal code integration and executable tests | contract mismatch, needed scope expansion, destructive/paid/runtime permission request |
| G4 Verification | Codex | targeted tests + regressions + build as authorized → evidence and report | failures or missing required gates reported, never hidden |
| G5 Review | ChatGPT + owner | sanitized diff, test report and examples → accept, reject, or request correction | approval to implement is not approval to release |
| G6 Commit/release | Owner/Codex only when separately authorized | reviewed diff → explicit selected Git commit; independently approved push/deploy | wait for next task approval |

### ChatGPT: planner, not source-of-truth for unseen code
1. Explain one task in Hindi with technical terms; describe user-facing behavior and why it is needed.
2. Work from current TASK REPORT / relevant source excerpts, not assumptions or entire chat history. Specify inputs, outputs, models/API/events, authorization, state transitions, errors, retry, persistence, time/rounding rules where relevant; give examples and negative/boundary cases.
3. Separate owner-confirmed rules from proposed implementation details, unanswered questions and excluded work. Do not silently invent business/calculation logic. Provide a short copy-ready Codex prompt referencing spec ID/revision.
4. Present acceptance checks and test expectations before owner approval. If source differs, Codex reports the discrepancy; return targeted questions to ChatGPT and owner, revise spec and reapprove.
5. Review returned report; distinguish source evidence, static/mock, integration and browser evidence. No fabricated pass.

### Codex: scoped executor and integration tester
1. Start once with read-only inventory; later tasks read AGENTS, current STATUS, DECISIONS, approved spec, module docs/test policy and only pertinent code/dependencies. Do not reread every historical blueprint on every subtask.
2. Confirm explicit owner approval by ID and revision; list files to edit, planned tests, existing changes, backup scope, dependencies, acceptance criteria. If approval already covers these and nothing changed, proceed within that approval; otherwise stop.
3. Back up targeted files (outside repo or owner-approved equivalent) and verify; never rollback other user modifications. Work in UTF-8 and existing code patterns. Use smallest safe change; preserve unrelated code and existing tests.
4. Write/extend executable test files for each approved new/changed module. Use existing runner, deterministic synthetic fixtures, no production data. Map test IDs to paths and commands. A new tool/dependency needs separate approval.
5. Execute authorized checks, report exact results; if a failure occurs diagnose read-only, stop for review before unrelated fixes or expanding scope. Never alter expected business logic to make tests pass.
6. Update relevant docs, schedule, test register, sanitized evidence and task report when authorized (routine task approval should explicitly include these docs). No auto-start of next task.
7. State actual changed file paths, diff stats, test files, exact next action, limitations and estimates, in Hindi with English terms. Do not include entire files if a short diff/evidence suffices.

## Approval matrix
- Initial audit: read-only; no source/docs writes, package install, build/test execution, service or DB connection; inspect env variable names/examples only. Never read/print secret values.
- Approved implementation: only named scope/files (+ agreed test/doc files), approved local non-destructive checks, verified backup. No unrelated refactor.
- Additional separate approvals: new packages or upgrades, data migration/seed/cleanup, DB connection or isolated server/browser integration run, production changes, service start/stop/restart, file deletion, network/external uploads, paid resources, git commit, push, deployment. Production data never used for test fixtures.
- User review explicitly accepts results; commit approval names exact files/commit message. Do not stage unrelated changes. Do not push on commit authorization.
- Future scope changes: add numbered tasks/dependencies/acceptance tests/estimate with owner approval, preserve previous decisions and statuses. Superseded decisions marked with reason; historical references are not executable instructions.

## Progress rules
Use TESTING-PROGRESS-POLICY.md. Maintain task ID and leaf counts (implementation and verification separate), blockers and remaining estimate in hours/minutes. Keep progress denominator consistent and record changes. Unknown evidence = provisional, not done. Track actual elapsed time only if measured; LOC, number of tests and token consumption do not equal project completion.
Every approved task produces task-reports/<TASK-ID>-<date>-<sequence>.md and, when tests executed, test-reports/<TASK-ID>-<date>-<sequence>.md. Use templates; never overwrite a prior report. Keep historical source unchanged except append annotated updates. If docs-only permission is granted, no source edits.

## Current work
Read-only audit → revise and approve Draft M2.2/M2.3 → scoped implementation → targeted verification and review. No M2.4+ or full reconnect recovery or financial module work in this task. No persistent presence recovery. Client Admin and Super Admin connection indicators remain scheduled, not silently added to this task.
