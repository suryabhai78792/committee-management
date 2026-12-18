## WF-M29 permanent amendment | 18 Dec 2026

AGENTS.md and docs/development/REPORTING-STANDARD.md control over earlier text below. Automatically execute approved routine work, respect platform approvals and G5. Use the nine-field 100–150 word handover. Keep the full scorecard and all run details locally.

## V1.5 + CHRP v1.0 • 18 Dec 2026

Use the [CHRP standard](../REPORTING-STANDARD.md) summary first, followed locally by the technical appendix. Earlier summary formats are historical.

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

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Use this summary in Hindi with English terms. Copy the current C01–C18 table from [registry](../TASK-REGISTRY.md). Retain the detailed local appendix below. Earlier summary order is historical.

1. **Project** — active, developed, remaining, blocked, hold, cancelled, verified, development % and verification % separately.
2. **Schedule** — C01–C18 rows in registry order. Columns Module | Active | Developed | Remaining | Verified | Dev % | Verification % | Remaining min. Show hold and cancelled outside active. Group identical rows only with explicit IDs and per-module values.
3. **Task** — current module, stable task ID, name, gate and state.
4. **Existing** — relevant user-visible functions.
5. **New** — what users can do, separating source, local evidence and runtime.
6. **Limitations** — known problems, blockers and gaps or no known issue within tested scope.
7. **Tests** — pass, fail, skip, unrun, build, pending runtime checks and evidence link.
8. **Time** — measured elapsed minutes with bounds, estimated minutes left for task, module and project.
9. **Next** — exact ID, user benefit, estimate, approval boundary. Stop.

## V1.4 — Permanent concise reporting • 18 Dec 2026
Use this nine-section summary even for blocked or failed tasks. See [standard](../REPORTING-STANDARD.md). Keep the original technical appendix below locally.

1. **TASK RESULT** — ID, name, complete/partial/blocked/failed and actual gate.
2. **MASTER DEVELOPMENT SCHEDULE** — compact C01–C18 states, current module/task, active, developed, remaining, blocked, hold, cancelled, overall development % and verification % separately, effort left in hours/minutes.
3. **CURRENT MODULE PROGRESS** — stable active total, developed, remaining, verified.
4. **EXISTING FEATURES** — relevant baseline capabilities.
5. **NEW FEATURES IMPLEMENTED** — plain user benefit, source changes, local proof and runtime proof separately.
6. **PROBLEMS AND LIMITATIONS** — failures, blockers, pending gates or explicitly no known issue found within scope. Never promise bug-free software.
7. **TEST RESULTS** — passed, failed, skipped, unrun, build, pending runtime checks and detailed evidence path. Label historical results.
8. **NEXT TASK** — exact ID, remaining work, intended benefit, effort and approval needed. Stop.
9. **TIME** — measured elapsed, updated module and project effort left. Write Unknown for unavailable values.

## Local evidence appendix

# Task report — <ID>
Date / spec revision / owner approval:
Scope / dependencies / implementation status / verification status:
Actual branch & pre-existing changes (sanitized):
Backup location and verification (or N/A):
Plan vs actual change / reasons:
Changed files and purpose (including test and docs):
Git diff summary (untracked files included, no secret content):
Business rules and example results:
Test evidence path:

| Test ID | File/command | Environment & type | Expected | Actual | Exit code | Pass/fail/skip | Duration |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

Unrun tests and reason / approval needed:
Known limitations, risks, blockers, decisions needed:
Progress (active leaf tasks only, exclude HOLD/CANCELLED; separate implementation/verification):
| Scope | Active | DONE-DEV | VERIFIED | IN-PROGRESS | TODO/NEXT/PARTIAL/UNKNOWN | BLOCKED | HOLD | CANCELLED |
|---|---|---|---|---|---|---|---|---|
| Module | | | | | | | | |
| Overall (provisional if audit incomplete) | | | | | | | | |

Development % = (DONE-DEV + VERIFIED)/active; verification % = VERIFIED/active. N/A when denominator zero; no parent-child double counts. PARTIAL not done; historical aggregate rows are not extra tasks. Show old/new denominator if scope changes. Estimates remaining hours/minutes / actual duration if measured:
Roadmap/status/test register/changelog updated or approval outstanding:
Exact next task/scope + proposed tests:
Review question for owner / no further work until approval:
