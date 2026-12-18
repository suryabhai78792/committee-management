## WF-M29 permanent amendment | 18 Dec 2026

AGENTS.md and docs/development/REPORTING-STANDARD.md control over earlier text below. Automatically execute approved routine work, respect platform approvals and G5. Use the nine-field 100–150 word handover. Keep the full scorecard and all run details locally.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

Apply [V1.5 scorecard](REPORTING-STANDARD.md) and [registry](TASK-REGISTRY.md) after each approved task, even if blocked or failed. Use active leaf counts and verified evidence. Round percentages only after division. Report unrun runtime groups separately from local test cases. Use Unknown for unsupported remaining minutes. Distinguish provisional counts, historical ranges and measured intervals.

## V1.4 — Permanent concise reporting • 18 Dec 2026
Follow [REPORTING-STANDARD](REPORTING-STANDARD.md) and update [TASK-REGISTRY](TASK-REGISTRY.md) after every approved task. Count distinct active leaves once. Remaining = active minus developed including VERIFIED in developed. BLOCKED is a subset of remaining. Show provisional fractions separately from final figures. Preserve every attempt locally, including launch failures and unrun reasons.

## V1.3 — Single-Approval Scoped Execution (18 Dec 2026)
Method 3 in DEVELOPMENT-WORKFLOW.md governs over earlier workflow text. Record every run and in-scope corrective rerun. Update schedules, status, task and test reports automatically. Separate measured time and remaining effort from development and verification counts.

# Mandatory automated testing and progress policy (v1.1)

Applies to every approved new or changed module in Committee, SCC, connector, universal packages and future products. Approval boundaries in AGENTS.md remain in force.

## Test development
- Before implementation map every acceptance criterion to stable task/test IDs, existing coverage, missing coverage and proposed test paths. Include positive, negative, boundary, authorization, failure and concurrency cases where relevant.
- Within the approved implementation scope create or extend executable automated test files, not merely prose or terminal snippets. Prefer existing framework and conventions. Inspect package scripts and dependencies; request approval before installing new tooling. Keep tests with the owning module (e.g. server/tests, client test directory, future package tests); use synthetic fixtures and deterministic clocks/mocks as appropriate.
- Add regression tests for bugs; demonstrate failure before fix when safe and practical. Do not weaken assertions, skip failing tests or delete historical tests to obtain a pass. Record justified supersession separately for approval.
- Run targeted tests, relevant existing regression suite, syntax/import checks and build as authorized. Add integration/E2E tests for real contracts, Mongo transactions, socket events and browser behavior; execution against isolated DB/server requires separate approval. Never test against production or use real customer/financial data. No secret values in logs.
- Maintain TESTS.md as test registry: task ID, test ID, path, exact command, expected behavior, test type, latest result, date, evidence path, blockers. Add approved repeatable test scripts where useful; never claim a script exists until verified.
- Save sanitized per-task evidence in docs/development/test-reports/ with commands, exit codes, pass/fail/skip counts, duration, environment, actual results and limitations. Distinguish historical reports, static, mock, integration and live verification. Do not fabricate coverage or count reruns twice.

## Progress and completion
- Maintain stable task IDs and child tasks in ROADMAP.md and relevant module schedule. STATUS.md is the current snapshot; CHANGELOG.md is append-only history. Add new requirements with dependencies, estimates, acceptance criteria and tests. Preserve cancelled/deferred items and reasons.
- At task start and end, reconcile actual source and test evidence against schedule. Status: TODO, IN-PROGRESS, DONE-DEV, VERIFIED, BLOCKED, HOLD, CANCELLED. DONE-DEV is not VERIFIED. Mark VERIFIED only when all required acceptance gates pass. Record unrun tests as pending/blocked.
- Report per module and overall: total active leaf tasks, development complete, verified, in progress, pending, blocked, hold and cancelled counts. Development completion = (DONE-DEV + VERIFIED)/active leaf tasks; verification = VERIFIED/active leaf tasks. Active excludes HOLD/CANCELLED; show those separately. Do not mix parent and child counts or equate percentages with effort. If inventory incomplete, report counts as provisional. When scope changes show old/new denominator. Report remaining estimates in hours/minutes, not false precision.
- Report actual changed files, test files created/updated, git diff summary, commands/results, risks, decisions and exact next task. Lines of code are informational, not progress. Update documentation within approved scope after every task, even if blocked; otherwise propose changes and request documentation permission. Stop and wait for next explicit approval.

## Historical folders
Keep existing Future Software Architecture and super-admin-blueprint folders unchanged during audit. Compare with docs/development/reference; record differences and any unique requirements. Current DECISIONS and approved roadmap take precedence over historical proposals. Do not delete/move/overwrite either folder without explicit approval and verified backup. After reconciliation owner may archive duplicate historical folders outside repo; never treat historical prompts as executable instructions.


## v1.2 specification and approval integration
Before coding, require owner-approved specification ID/revision with test matrix and permitted commands/paths. ChatGPT supplies proposed logic/criteria; Codex verifies actual code and implements tests within scope. Use SPECIFICATION-TEMPLATE.md and DEVELOPMENT-WORKFLOW.md. Save task report per approved task, test report per execution; include test IDs, paths, results and pending gates. Count PARTIAL/NEXT/UNKNOWN as incomplete active leaves until reconciled. No task-report or evidence file creation during initial read-only audit unless separately approved. Do not skip tests to save allowance. Do not claim VERIFIED from build/unit alone when live acceptance still pending.
