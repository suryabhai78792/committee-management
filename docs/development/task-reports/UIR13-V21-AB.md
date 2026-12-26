# UIR.13 V2.1 remaining A–F | Temporary Testing Quota V1.0 and verified association

26 December 2026, preview/messaging-ui at 9f66feb103b417e3b43d0c449aac268ece292c76. G2 direct owner directive “Owner has approved proceeding with the remaining UIR.13 V2.1 work using a temporary development/testing quota provider instead of waiting for full SCC development.” Remaining implementation prompt §§3–10 covers local design, implementation, isolated integration and documentation. V1.6.1, CHRP, DTRP, C06 scope, C08 contract, owner V2.0 design lock and V2.1 dates apply. This supersedes the two local A/B waits only. Preserve V4 29/55 developed, 0 formally verified, 26 remaining. C10, dependency clearance, G5 and R24 still required.

## Temporary testing policy and SCC replacement
Only disposable test bootstrap imports server/tests/testingQuota.js. Explicit flag, server-supplied synthetic Admin ObjectIds, live loopback connection to fixture with expected random test replica name, and nonproduction runtime required. No request, role, payment, gateway, OTP, browser setting or application environment switch can enable it. Invalid grants yield zero. Normal application lacks a real provider and cannot create resources without one. Tests cost zero. Per authorized owner 5 committees, 15 Member rows per committee, 75 total. Count inactive rows and all historical committees, including matured and upcoming. Existing excess remains untouched. Committee and membership writes serialize on owner then committee, with slot or quota checks and membership changes inside transactions. No deletions or reuse on deactivation.

Future C08 SCC integration must supply verified local resolve({resource,owner,committee?},session) limits for the authenticated Admin and committee, preserving transactional freshness, revocation, deployment binding and fail-closed behavior. No remote request inside a retryable transaction. SCC wire, paid subscriptions, pricing and production mapping are deferred. No development credit for SCC.

## Identity and security decisions
The legacy Member User remains the stable login and original financial identity. Additional memberships are non-login User rows with hidden accountRef, internal random username and no usable credential. Login rejects membership rows. No phone, name, email or credentials are used to merge records. The Member generates a single-use random code in Settings, shares it privately and receives an Admin request from Members. Technical default 24 hours, one current code/request per account. Only its digest is stored. Admin supplies a local name and installment. Accept, reject, cancel and expiration are checked server-side. Pending requests grant no access. A pre-existing association, including inactive, blocks recreation. Membership creation, electorate refresh, association audit and first password rotation share a transaction. No automatic reassignment of older accounts. Admin deactivation revokes local access and disconnects that membership room, reactivation restores that same local identity. Neither releases capacity.

First acceptance requires a different private password and revokes existing sessions, including the initiating device. This avoids retaining a password previously known to a committee Admin. Keep account recovery fail-closed after sharing, including after revoking additional memberships. Admin reset and login-field edits are blocked on both original and additional identities. A future recovery process needs Owner policy. Existing unshared reset remains subject to ownership. No verification claim beyond authenticated account control and explicit approval. Do not publish invitation codes. No global member lookup added.

Account auth endpoints remain account-scoped. Every committee-bound route resolves active server membership before handlers. Financial reads/writes, votes, history, messages and receipts use that local id. JWT/session checks continue to use the login id. Socket joins, rechecks and recipient validations resolve the local identity. React wraps scoped descendants with the effective membership id and committee inside the existing keyed selection boundary. Session, tab-local selection, query keys, payment guards and message scopes remain distinct. No changes to financial formulas, report filters, posted allocations, historical receipt identity or independent device rules.

## Compatibility and rollout
Additive optional fields and Invitation collection only. No production migration executed. In an isolated copy verify absent fields map to the original User id, uniqueness of each account/committee pair, no orphan links, no login for aliases, session invalidation and unchanged receipt and ledger identities. Quarantine collisions for explicit review. Do not match by mobile or backfill automatically. Before production require approved indexing and migration plan, SCC authority, safe shared recovery, dependency review and release gates. Never roll an older authentication binary over linked data without a compatibility guard blocking alias login and shared resets. The temporary provider has no hosted activation route.

## Files changed relative to this checkpoint
- client/src/components/MembershipRequests.jsx, client/src/context/{AuthContext,CommitteeContext}.jsx, client/src/pages/{Members,More}.jsx
- server/controllers/{appController,authController,memberCapacity,memberships,messageReceipts,messageSync}.js, server/middleware/auth.js, server/models/index.js, server/routes/index.js, server/socket/index.js, server/utils/helpers.js
- server/tests/{m29Replica,membershipReview,quotaWorker,v21Review}.mjs, server/tests/testingQuota.js and testingQuota.test.js
- docs/development/{DECISIONS,CODEX-HANDOVER,TASK-REGISTRY,STATUS,ROADMAP,TESTS,CHANGELOG}.md, task-reports/UIR13-V21-AB.md, test-reports/UIR13-V21-AB.md and test-reports/UIR13-V21-verify.ps1.

[Verification and failures](../test-reports/UIR13-V21-AB.md). Historical UIR13-V21 records retained.

NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.13 V2.1 G5 Owner Review and shared-account recovery policy
EXECUTOR: CHATGPT
REASON: Review security boundaries and decide who may recover a shared login
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: Review local evidence. Keep Admin resets disabled for shared accounts. Use PowerShell for routine verification without a separate Codex task.
