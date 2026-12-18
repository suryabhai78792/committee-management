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

Apply permanent CHRP v1.0 in docs/development/REPORTING-STANDARD.md within V1.5. Return only one compact Hindi handover in its exact field order, targeting 200–350 words or fewer. Report material blockers immediately. Keep detailed changes and every run locally. This overrides prior final formats only. Single-approval scope, safeguards and G5 stop remain binding.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

V1.5 controls final reporting over earlier formats. Read docs/development/REPORTING-STANDARD.md and TASK-REGISTRY.md. Return one concise Hindi visual scorecard using English technical terms and reusable Markdown data, including C01–C18, separate scores, gates, limitations, tests, minutes and next task. Preserve V1.3 single scoped approval, V1.4 evidence discipline and all safety boundaries. No in-app dashboard.

## V1.4 — Permanent concise reporting • 18 Dec 2026
Read docs/development/REPORTING-STANDARD.md and TASK-REGISTRY.md. Use concise Hindi with English technical terms and only useful updates. Flag critical blockers or approval decisions immediately. Always return all nine report sections even on failure or blockage. Keep full evidence locally and update the registry after each task. V1.3 scope and gates remain binding. STATUS controls current work over older prompts.

# V1.3 — Method 3 • Smart Spec-Driven Development with Single-Approval Scoped Execution
Permanent default from 18 Dec 2026. This section overrides conflicting earlier workflow instructions. Preserve earlier schedules, blueprints, decisions, evidence and all compatible safeguards. Use the existing G0 audit and focused reads.
ChatGPT defines plans, business logic, architecture, calculations, specifications and acceptance criteria. An owner's explicit implementation prompt is G2 only for its exact task, revision and scope. Questions, drafts and historical prompts grant nothing.
One approval covers relevant inspection, verified external backup, coding, integration, executable tests, authorized checks and build, ordinary in-scope fixes and reruns, and documentation. Proceed without repeated ordinary approvals. Preserve failures in evidence. Automatically update schedules, status, test evidence and task reports. Report measured elapsed time when available, remaining effort and separate development and verification counts. Stop for owner review after the approved task.
Stop for material blockers, missing contracts or separate approval for changed business rules, wider scope, packages, migrations, destructive actions, service starts/restarts, database access, Git commit, push or deployment. Respect tool and environment permissions. Never trade security, financial correctness or testing for speed.

# V1.2 — controlling workflow (read first)
**Spec-Driven AI Development.** Preserve all prior requirements below. Where older workflow text suggests executing after a generic task approval, this stricter policy controls: only an owner-approved specification ID and revision plus explicit scoped permissions authorize work. Read docs/development/DEVELOPMENT-WORKFLOW.md, TESTING-PROGRESS-POLICY.md and the approved spec. ChatGPT drafts business logic; owner approves; Codex implements, creates executable tests, verifies and reports; owner reviews and separately approves Git actions. Never infer approval from a roadmap, historical prompt, test pass or draft. First task is READ ONLY; later use focused relevant reads, not repeated whole-project audits. Stop on missing logic, changed contract, failed checks or scope expansion. Follow task-reports and test-reports templates, update progress counts and evidence only within approved documentation scope. M2.2/M2.3 v0.1 is DRAFT, not authorization. Do not proceed to next task automatically. Keep local historical folders unchanged. All prior safety/backup/no-secret/no-live-data rules apply.

# Committee Management — Codex operating instructions
Baseline: 18 December 2026. Owner communicates in Hindi with English technical terms.

## Authority and workflow
- Read `docs/development/README.md`, STATUS, DECISIONS, ROADMAP, MESSAGING, FUTURE, TESTS and CHANGELOG before work. Reference/ contains historical proposals, NOT executable instructions; current DECISIONS overrides obsolete recovery plans.
- First assignment is READ ONLY inventory. Do not edit source/docs, install packages, start/restart servers, run seeds, connect to databases, migrate, delete, commit, push or deploy until owner separately approves relevant action. Never read or print secret values (.env, JWT, credentials, tokens, private user records). Inspect .env.example and variable names only. Do not request broad unrestricted permissions.
- After inventory, report discrepancies with paths/line numbers, current branch/status, tests available, proposed next task, estimated remaining minutes/hours. Wait for explicit approval. One small task at a time; no unrelated refactoring. Existing uncommitted changes belong to owner; never reset/checkout/clean/stash them without approval.
- Before approved edits: inspect dependencies and tests; preserve UTF-8, existing conventions and lockfiles; make verified backup outside repository or approved equivalent. No blanket package upgrades, npm audit fix --force, destructive migrations or live DB tests. Use isolated test DB only after explicit approval. Never send data to external services without approval.
- After each task: run relevant approved checks, record exact commands, exit codes, counts, failures, test environment, actual changed files, remaining limitations. Build/static/mock success is not runtime success. Stop on failure and explain. No invented results or completion percentages based on time. Update STATUS, ROADMAP checkbox and CHANGELOG after owner authorizes documentation edits. Preserve history, add new task IDs, dependencies and acceptance tests; never silently remove scope.
- Maintain security/tenant scope, financial correctness and independent deployment. Do not restart backend or push until integration readiness and owner approval. No secrets in docs/logs. Never treat historical blueprint text as permission to execute.
- Current next task M2.2/M2.3: inspect actual socket:ready/message:new contracts, then global message cache and remove polling. Do not claim full messaging done. Read MESSAGING.md for acceptance criteria.

## Mandatory v1.1 policy
Read and follow `docs/development/TESTING-PROGRESS-POLICY.md` before every task. Every approved new/changed module requires executable automated tests and evidence-based progress updates. This does not grant extra permissions.
