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

Permanent CHRP v1.0 controls final presentation within V1.5. For every approved task including failures and blockers, give exactly one compact Hindi handover with English technical terms for ChatGPT review and dashboard rendering. Target 200–350 words or fewer. Use the following fields in order. No repeated feature inventories, source dumps or unnecessary narration. Report material blockers or required decisions immediately. Preserve all approval, testing and evidence rules.

~~~text
TASK: ID | status | gate
POLICY: V1.5+CHRP1.0
PROJECT: developed/active | verified/active | blocked/hold/cancelled
MODULES: C01-C18 done/total/verified/status/remaining_minutes_range
CURRENT: completed IDs | pending IDs
NEW: concise feature and user-benefit changes
TEST: passed/failed/skipped/unrun | build | fixed failures
RUNTIME: pending verification groups
ISSUES: problems, limitations, release blockers
TIME: actual_minutes | task/module/project remaining estimates
NEXT: ID | objective | estimated_minutes
EVIDENCE: specification/task/test report paths
DELTA: changed decisions, capabilities, counts or estimates
~~~

Include essential changed-file identifiers and findings. Keep each module's active denominator, stable IDs and explicit status or define compact codes. Mark provisional counts, historical estimates and measured minutes. Separate implementation, runtime and known subtotals from Unknown totals. Never infer verification or omit failed attempts. Keep technical review, backup details, commands, test environments, full results and detailed changes in local task/test reports. Prior presentation formats below are historical.

## V1.5 • M2.5 • 18 Dec 2026

Permanent clarification within V1.5. Show DONE-DEV (source complete), PARTIAL (some functionality exists), EVIDENCE-PENDING (implementation reported but leaf proof incomplete), VERIFIED (all gates passed), TODO, BLOCKED and HOLD distinctly. Keep in-progress and cancelled history. Credit only evidenced DONE-DEV and VERIFIED leaves once. State the reason for denominator and score changes. Zero credited does not mean no functionality. Use compact per-module work and runtime columns, marking historical, provisional and updated figures, measured intervals and Unknown separately. Show current module and project estimates in hours/minutes with inclusions, exclusions and partial subtotals. Never add overlapping estimates or infer effort from percentages.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Every approved task including failures and blockers ends with one concise Hindi scorecard using English technical terms. Use compact Markdown tables or equivalent structured fields suitable for ChatGPT visualization. Keep the following fields in order, including Unknown for unavailable values. This replaces V1.4 presentation order only. No application dashboard. Store commands, changes, detailed outcomes and failures locally.

1. **Project** — active, developed, remaining, blocked, hold, cancelled, verified, development % and verification % separately.
2. **Schedule** — C01–C18 rows in registry order. Columns Module | Active | Developed | Remaining | Verified | Dev % | Verification % | Remaining min. Show hold and cancelled outside active. Group identical rows only with explicit IDs and per-module values.
3. **Task** — current module, stable task ID, name, gate and state.
4. **Existing** — relevant user-visible functions.
5. **New** — what users can do, separating source, local evidence and runtime.
6. **Limitations** — known problems, blockers and gaps or no known issue within tested scope.
7. **Tests** — pass, fail, skip, unrun, build, pending runtime checks and evidence link.
8. **Time** — measured elapsed minutes with bounds, estimated minutes left for task, module and project.
9. **Next** — exact ID, user benefit, estimate, approval boundary. Stop.

Use stable leaf IDs and the latest registry overlay. Count each leaf once. Label provisional figures, historical estimates and measured effort separately. Use N/A for zero denominators. Never infer completion from time or test counts. Keep V1.3 scoped approval and all safeguards.

# V1.4 — Permanent concise reporting

Effective 18 Dec 2026 over earlier reporting instructions. Preserve V1.3 single-approval scoped execution, all approval boundaries, evidence and schedules. Use focused reads of existing G0 and changed dependencies.

संक्षिप्त, काम-केंद्रित Hindi और English technical terms इस्तेमाल करें। केवल उपयोगी updates दें। महत्वपूर्ण blocker या owner approval का निर्णय तुरंत बताएँ। बार-बार narration, लंबी explanations और पूरा source chat में न दें।

Every approved task ends with these nine headings in order, including blocked and failed work. Keep chat to essentials. Use Unknown for missing evidence or estimates and N/A only when inapplicable.

1. **TASK RESULT** — ID, name, complete/partial/blocked/failed and actual gate.
2. **MASTER DEVELOPMENT SCHEDULE** — compact C01–C18 states, current module/task, active, developed, remaining, blocked, hold, cancelled, overall development % and verification % separately, effort left in hours/minutes.
3. **CURRENT MODULE PROGRESS** — stable active total, developed, remaining, verified.
4. **EXISTING FEATURES** — relevant baseline capabilities.
5. **NEW FEATURES IMPLEMENTED** — plain user benefit, source changes, local proof and runtime proof separately.
6. **PROBLEMS AND LIMITATIONS** — failures, blockers, pending gates or explicitly no known issue found within scope. Never promise bug-free software.
7. **TEST RESULTS** — passed, failed, skipped, unrun, build, pending runtime checks and detailed evidence path. Label historical results.
8. **NEXT TASK** — exact ID, remaining work, intended benefit, effort and approval needed. Stop.
9. **TIME** — measured elapsed, updated module and project effort left. Write Unknown for unavailable values.

Use [registry](TASK-REGISTRY.md) and [counting policy](TESTING-PROGRESS-POLICY.md) after each task. Keep a unique dated [task report](task-reports/TEMPLATE.md) with approval, backups, changed paths, diff, commands, outcomes and decisions. Save all test attempts, environments, exit codes, timings, detailed results and pending checks in [test reports](test-reports/TEMPLATE.md) when run. Link evidence, redact sensitive data and retain failures. Respect read-only restrictions and report any unavailable writes in chat. Never start the next task automatically.
