# UIR.14 V1.7 Fast App | 30 December 2026

## UIR.14 V1.7 Fast App | 30 Dec 2026 | G5 partial
Separate from the Dec 29 clock correction. Local overlay .01 Connection, .02 Progress, .03 Lock, .04 Navigation, .05 Secondary and Help, .06 encrypted pages, .07 scoped change reconciliation. Local implementation and selected tests only. Physical acceptance, Add Member owner review, deployed identity, native secure storage and full synchronization coverage remain open. No new V4 task credit. P01 29/55 developed, 0/55 verified, 26 remaining. C10, Main and Production HOLD. See task-reports/UIR14-V17-FAST.md and test-reports/UIR14-V17-FAST.md.

## A. Scope and gate
Owner directive “UIR.14 V1.7 — FINAL MASTER EXECUTION PROMPT” authorized exactly .01–.07, ordinary integration, tests, local debug delivery and documentation. AGENTS V1.6.1, owner handover, Design Lock and DTRP apply. Branch preview/messaging-ui. Baseline and HEAD c506ebd7c804224e8e00c80a36fe2326823886ce. No tracked baseline edits. Existing untracked items listed in baseline.txt remain excluded except explicitly listed local docs. No Git write, external call to review, deployment, paid service, credential, dependency or financial rule change.
Recovery and logs in F:\Committee-Recovery\UIR14-V17-20261230-2044. Original source backup verified before edits. Audit began about 20:44 IST. Check progress.txt for phase times and test report for elapsed. Group G5 partial. Production HOLD.
## B. Implementation and acceptance
|ID|Local result and interface|Evidence and remaining checks|
|---|---|---|
|01|Connection at app root listens for device offline/online. Successful /health JSON confirms return. Retry capped at 60s. Offline or replacement cancels timer. Socket, auth and HTTP errors alone never turn the bar red.|Chrome down, up and 3s removal passed. Device reporting online despite loss cannot reliably be classified. Red bar relies on device signal. Unconfirmed return hides the warning. Native icon and safe-area review pending.|
|02|ProgressLine uses active page fetch count. 100ms reveal, 3px, sibling offsets existing panel margin, no change to ad itself.|Chrome measured 3px and gap 0. Non-query traffic and independent messaging not counted.|
|03|LockedShell displays masked local skeleton with no mounted private routes. Existing SecurityForm and server M-PIN guard. Existing offline and screen lock policy. Android 13+ disables recent screenshots.|Incorrect and correct PIN, tabs, reload, offline and restart tested. No offline unlock. Shell is generic. No screenshot reference was included in this attachment. Native recents pending.|
|04|RouteHeader for Admin Deposit/Members and both roles History. English heading, equal side columns, white bar, context help.|Chrome 24 role/language/width groups. Native black icons pending.|
|05|Back and help for existing Downloads, Activity, Notifications, Settings hierarchy and six report contexts. Page title in content. Profile, login and messaging retain special controls.|Chrome Downloads and Settings routing exercised. Remaining subpage and hardware Back matrix pending.|
|06|PageVault and existing vault restore last read-only summary after authenticated session, committee and socket confirmation. Reuse authorized values on validated unchanged replies.|Storage and isolation tests. Device storage, WebView process eviction and large quota conditions pending.|
|07|Authorized versioned response adapter and page synchronization on reconnect, visibility return, writes and socket hints.|MongoDB missed rename and invalid base, no-change, role denial, simulated deletion/reordering passed. Scope and limitations below.|

## C. Permanent lock
See design-locks/UIR14-V17-FAST.md. Existing clock and Home header subtree unchanged including desktop status inside locked markup. Removed standalone reconnect prompt. Ad artwork, geometry, 0.5× animation, dots and scroll opacity handlers unchanged. Sixteen fixed-clock Header crops byte identical. Historical owner review is separate from physical review of this revision.
## D. Security and cache
Existing Vite PWA precaches versioned interface and bundled static artwork. Review build disables service worker. No new ad feed or externally cached review assets. Capacitor remote origin remains authoritative. Sensitive reads require fresh server authorization. Access token and non-exportable AES-GCM key in memory, existing refresh cookie HttpOnly. Existing session and language hints retained. No new long-lived credential, password, M-PIN, review key or custom Android Keystore. Device-backed credential assurance not established.
IndexedDB committee-pages-v1 has encrypted summary, members, history, deposits and loan overview plus cursor and time. Separate hashed slot and authenticated data cover app/schema, origin, API, build environment, account, membership, role, session, committee, path and sorted filters. Session profile remains server-sourced. Message and outbox stores remain separate. Up to 24 slots, 1 MiB per ciphertext, 24h read limit, pruning on write, logout clear, key loss on lock. Stale scope and canceled requests rejected. Missing, corrupt, unavailable or over-quota storage falls back to network. No permission derived from cached financial data. Dashboard preview excluded from assessment and daily mutation inputs. Server login, committee confirmation, first installation and offline authentication still require connectivity.
## E. Incremental sync
GET X-Page-Cursor opts into authorized projection comparison after protect and scoped selection. Cursor is a server hash of query scope and ordered JSON. MongoDB page_sync_versions stores one latest manifest per account/membership/committee/path with field and row digests, no business payloads. Additive collection created on first supported read. No production migration run. Server response is same, full, or patch with named fields and ordered row references or new values. Missing fields and omitted rows disappear. Arrays over 2000 and nested objects use field replacement. Reordered or stale base causes full recovery. Client verifies digest before committing data and cursor together. Failed storage leaves prior state recoverable. Requests use existing cancellation, event IDs, coalescing and two-query flush. A new scope cancels old page queries.
This reconciles durable committed state at read time. It neither records every intermediate mutation nor provides an append-only event history. No business write hooks or changes to transaction boundaries. A failed financial write creates no sync event. Concurrent filter variants may evict each other's manifests and require full reconciliation. Server still calculates projections. Other endpoints use existing refresh. Missed hints while continuously open require the next reconciliation trigger. No claim of complete event replay or backend restart verification.
## F–G. Performance and tests
See test-reports/UIR14-V17-FAST.md and recovery logs. No speed guarantee.
## H. Exact source and documentation manifest
28 modified including 8 existing untracked local docs, 11 new, 0 deleted. Generated ignored dist-native, Android copied assets and build outputs excluded. No unrelated source staged.
- Modified client/android/app/src/main/java/com/committee/management/review/MainActivity.java
- Modified client/src/App.jsx
- Modified client/src/components/Layout.jsx
- Modified client/src/context/AuthContext.jsx
- Modified client/src/pages/Deposit.jsx
- Modified client/src/pages/History.jsx
- Modified client/src/pages/Home.jsx
- Modified client/src/pages/Members.jsx
- Modified client/src/pages/More.jsx
- Modified client/src/services/queryKeys.js
- Modified client/src/services/querySync.js
- Modified client/src/universal-auth/vault.js
- Modified client/src/universal-ui/nativeBridge.js
- Modified client/vite.config.js
- Modified server/routes/index.js
- Modified server/tests/m29Devices.mjs
- Modified server/tests/m29Replica.mjs
- Modified server/tests/membershipReview.mjs
- Modified server/tests/uaBrowser.mjs
- Modified server/tests/v22Review.mjs
- New client/src/services/pageVault.js
- New client/src/universal-ui/FastShell.jsx
- New client/src/universal-ui/RouteHeader.jsx
- New client/src/universal-ui/fast.css
- New client/tests/pageVault.test.js
- New server/middleware/pageSync.js
- New server/tests/fastReview.mjs
- New server/tests/fastSync.test.js
- Modified docs/development/CHANGELOG.md
- Modified docs/development/CODEX-HANDOVER.md
- Modified docs/development/DECISIONS.md
- Modified docs/development/FUTURE.md
- Modified docs/development/ROADMAP.md
- Modified docs/development/STATUS.md
- Modified docs/development/TASK-REGISTRY.md
- Modified docs/development/TESTS.md
- New docs/development/design-locks/UIR14-V17-FAST.md
- New docs/development/task-reports/UIR14-V17-FAST.md
- New docs/development/test-reports/UIR14-V17-FAST.md
## I–J. Delivery
PWA in recovery final/web. Debug APK in delivery/Committee-UIR14-V17-review-debug.apk, 4891607 bytes, SHA256 D8CE5915BEC7682C80C8B52378C941FF520E4583C22E548C073CDE2802393C7F. Signed with existing debug certificate. Embedded build 71c837eaa6eb79f50abc5c3823bfa15effb00f4f48cf8453de3cad3c4294ff6f. Verify checksum before installing the review package on an authorized test device. Open APK through Android package installer and choose Update for compatible prior debug build. Stop on signature mismatch. Remote https://committee-review.onrender.com takes precedence. No new hosted revision confirmed. P01 counts unchanged.
## K. Owner checklist
- Compare date, clock seconds, AM/PM, divider, avatar, bell, scrolling, ad motion and opacity in both languages.
- Disconnect, reconnect, check exact text, contrast, zero gap, three seconds and smooth removal. Check real loading on slow and failed requests.
- Cold, warm, offline and restarted sessions. Verify masked lock, USE M-PIN, incorrect and correct PIN, Back, recents, notification and deep links.
- Check allowed headers, title centering, Back, Help topics and empty tutorial across roles. Check Profile, Messages keyboard and Add Member separately.
- Change a record from a second authorized test device. Verify recovery and scope after switch, logout and revocation. Confirm review expiry and hosted revision.
## L. Continuation
Populate RouteHeader tutorials Map using JSON.stringify([role,page,report]) and approved title, description and HTTPS url. No links supplied. For reuse configure page metadata, health probe, session vault, scope, resource allowlist and projection adapter together. Keep default-deny role controls.
Proposed commit subject “Integrate UIR.14 Fast App shell, encrypted projections and scoped synchronization”. Git approval and deployment approval separate. See recovery FINAL.md and commands.txt.
NEXT ACTION ROUTING
PROTOCOL: DTRP V1.0
NEXT TASK: UIR.14 V1.7 G5 review of offline, sync and Android limitations
EXECUTOR: CHATGPT
REASON: Owner acceptance and deployment decision
CODEX REQUIRED: NO
AUTHORIZATION: SEPARATE REQUIRED
CHATGPT INSTRUCTION: Review FAST reports and exact manifest. No separate Codex task for routine verification. Obtain separate permission before Git writes or preview deployment. Confirm hosted SHA before Android acceptance.
