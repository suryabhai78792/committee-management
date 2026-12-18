## 2026-12-18 | C04 M2.9 v1.0 | G5 Owner Review | BLOCKED at G4

- [ ] M2.9 integration remains open. IN10 passed. IN01–IN09 require isolated DB-backed acceptance. Socket revalidation now rejects changed Member assignment and lost Admin ownership. Local evidence covers 122 Node leaf checks and 3 Chrome scenarios, production/PWA PASS. M1.4 separate and pending.
- Latest provisional overlay on M2.8 TASK-REGISTRY rows. C04 PARTIAL 11/13 developed (84.62%), 2 remaining, 0 verified, 1 blocked. Project 18/55 (32.73%), 37 remaining, 0 verified, 1 blocked, 1 hold, 1 cancelled bundle. C10 release blocker unchanged. Replace historical M2.9 integration allowance with 90–180 min estimated after disposable replica set available. Setup and full module/project totals unknown.
- [Spec](specifications/M2.9-v1.0.md) · [Task](task-reports/M2.9-2026-12-18-01.md) · [Evidence](test-reports/M2.9-2026-12-18-01.md)

# Messaging — current implementation queue
M1.1–3 DONE-DEV; M1.4 pending. M2.1 DONE-DEV (build only). M2.2/M2.3 NEXT. M2.4–9 TODO. No restart before readiness approval.

## M1.4 / M2.2 contract and cache
- [ ] Read actual server/socket/index.js, appController event, models Message/MessageReceipt/Notification, helpers, routes; frontend SocketContext/AuthContext/App/main/api/Messages. Verify socket:ready userId/role/committeeId and message:new payload. Check authorization and room prefix `committee:${committeeId}`, user/session rooms. Verify stale room membership/revalidation and session mismatch.
- [ ] Message schema committee/sender/type group/body max2000/clientMessageId; unique committee/sender/clientMessageId partial string index actually exists; receipt unique message/user, committee/user/readAt/deliveredAt indexes. Notification user/message unique partial ObjectId; old private notification filtering. No old private deletion/conversion.
- [ ] Controller transaction creates message+active intended recipient snapshot excluding sender, no separate message notifications, emits after commit. Same ID same body returns existing, conflict409, duplicate race test, require ID after compatibility, no duplicate emit. Verify current committee auth inside transaction where needed, avoid auto-create. Latest500 chronological, pagination later.
- [ ] Global MessageContext or equivalent under SocketProvider, reusable messageCache utility; scope key by verified user/session/committee, preserve scope during disconnect but clear on auth change. Attach listeners before initial fetch/ready race; no cross-tenant event, reject malformed payload, no old response overwrite. Merge by server ID and sender+client ID; stable ordering, bounded cache/pagination. Do not create partial cache that prevents initial history fetch. Only update changed message, preserve references of unchanged messages. Cache available immediately on reopen, initial load once when absent; no full refetch on send/event. Global listener while other pages open. Explicit initial snapshot/catchup state.

## M2.3 remove polling
- [ ] Remove setInterval(load,5000), post-send load(), periodic refetch, focus/reconnect full refetch for messages. Use event payload and queryClient.setQueryData. No API calls during idle stable connection. Initial fetch only when needed; until M2.8 complete clearly report missed event limitation, do not claim full sync. Test 60s idle zero repeated GET, one event one record update, duplicate event no duplicate.

## M2.4 IndexedDB pending outbox
- [ ] Decide schema/version, scoped user/committee/clientMessageId, body, createdAt, attempt/state; no token/password. Durable enqueue before accepting send, handle quota/storage errors; pending survives reload, account switch cannot expose or send other user's records. Define logout retention/purge policy with owner, do not silently lose pending. Multiple tabs coordinate lease/claim or rely on idempotency with bounded duplicate traffic. Clear confirmed records only after confirmation; storage loss limitation documented.

## M2.5 automatic retry
- [ ] One click creates UUID and pending bubble immediately, disable duplicate submission during enqueue; clear composer after enqueue, allow another new message. No manual second send for temporary error. Send only verified correct scope and online; navigator.onLine not proof of backend availability. Retry same ID on socket ready/online and bounded exponential backoff for transient failures; no busy loop; one worker, bounded concurrency/FIFO policy, stop on logout/hidden as policy, resume on verified session. 401 reverify, 403/validation definitive failure, 409 conflict, 429 respect retry-after, ambiguous commit remains pending. Reconcile API/socket order and reload; no duplicate record. Browser closed cannot promise background sending; resume next active verified app.

## M2.6 five icons
- [ ] Pending gray clock (no DB confirmation), Sent gray single check (committed), Delivered gray double check (all intended recipients), Read green double check (all read), Failed red alert (definitive reject). No tick based only on local send. Decide zero-recipient semantics explicitly. Accessible labels, timestamp, no regression from newer read to older delivered. Own message info right click/long press shows recipient delivered/read times; no other committee exposure.

## M2.7 receipts/unread
- [ ] Authorized per-user delivery ack only after actual client receipt; read ack only visible chat/message according to agreed visibility rule, read implies delivered. Atomic monotonic first timestamps, idempotent multi-device; offline catchup ack. Snapshot active recipients at send; define deactivated/deleted recipient policy without silently changing historical counts. Emit message:delivered/message:read scoped payload only changed message/aggregate; no private receipt data to unauthorized users. Unread count from receipts, bell badge99+, no duplicate notification records; nonmessage notifications scoped and idempotent read. Test all/partial recipients, duplicate/out-of-order ack, two devices, unauthorized ack.

## M2.8 incremental reconnect
- [ ] Design durable ordered change cursor/version (including receipt changes to old messages), server pagination, snapshot watermark and event race handling; timestamp alone insufficient. Catch up only changes since cursor, dedup live overlap, handle gaps/retention/expired cursor via explicit full snapshot fallback, no silent missed events. Preserve scoped cursor; reconnect/foreground/online trigger once, coalesce concurrent sync. Test offline messages + old receipt changes, same timestamp, pagination, reconnect during sync, switch scope, cache eviction. No periodic polling.

## M2.9 tests and M1.4 close
- [ ] Unit cache merge/outbox/retry/status; API transaction/index/idempotency/tenant; Socket.IO real two users + separate committee; browser offline/reconnect/reload/two tabs/visibility/remote logout; initial fetch race, idle no GET, event no full GET. Verify provider auth reject/reconnect and server disconnect recovery. Test current API and PWA build; record exact results. Do not claim done until acceptance evidence. Historical estimate M2.2/3 25–40m, outbox/retry45–90m, status/receipts45–90m, incremental30–60m, integration30–60m; audit2–3m. Re-estimate complexity after inspection.


## v1.2 current spec
See specifications/M2.2-M2.3-v0.1.md for draft scoped implementation and MSG-001–012 acceptance matrix. M1.4 runtime pending, M2.1 static/build only, M2.2/3 next after audit and explicit approved revision. Interim reconnect behavior is an owner decision before approval, not full M2.8. No recurring message polling or full reload for normal events/sends. M2.4–9 remain unchanged.


## G1 • 18 Dec 2026 — current proposal

[M2.2/M2.3 v0.2](specifications/M2.2-M2.3-v0.2.md) is DRAFT awaiting G2. Keep v0.1 as history. Development 4/13 reported, full verification outstanding. Use the existing socket, session-bound scope, global provider and partial versus initialized snapshots. Wait for verified scope on first use. Authorized HTTP may load after temporary disconnect in the same verified scope. After a known gap allow one necessary coalesced latest-500 refresh on verified readiness for initialized history. Preserve newer rows, report conflicts and allow Unknown Sender only for authorized historical group records. No routine polling or post-send reload. M1.4 and M2.4–9 remain scheduled. G0 estimate including planning, local tests and reporting 03h 10m–06h 00m plus separately approved runtime checks 01h 00m–02h 30m.


## V1.3 • 18 Dec 2026 • C04 M2.2/M2.3 v0.2

Owner approved exact G1 v0.2 in the V1.3 implementation prompt. M2.2 and M2.3 DONE-DEV. One scoped QueryClient cache, global listener, latest-500 race-safe merge, verified gap refresh and RAM send ID. No interval or POST reload. Actual browser idle, focus, visibility, StrictMode and live integration pending.

[Task report](task-reports/M2.2-M2.3-2026-12-18-01.md) • [Local evidence](test-reports/M2.2-M2.3-2026-12-18-01.md). Allow 01h 00m–02h 30m for separate runtime verification after approval.

## V1.5 • Permanent visual scorecard • 18 Dec 2026

C04 M2.4 v1.0 DONE-DEV, G5 Owner Review. M1 3/4 and M2 4/9 give 7/13 developed, 6 remaining, 0 confirmed VERIFIED. Local 26 client + 34 presence passes, frontend build passed. R1–R3 runtime groups pending. Next M2.5 automatic retry requires separate approval. [Spec](specifications/M2.4-v1.0.md) · [Task](task-reports/M2.4-2026-12-18-01.md) · [Evidence](test-reports/M2.4-2026-12-18-01.md)

A verified feed restores scoped IndexedDB rows. A committed add precedes one POST. Matching accepted group API/event/history rows reconcile pending state. Logout hides rows and retains storage. Storage failures are visible. No automatic resend, manual retry button or five-status UI. M2.5 will own retries. See spec for limits.

## V1.5 • M2.5 • 18 Dec 2026

C04 M2.5 v1.0 DONE-DEV at G5 Owner Review. M1 3/4 + M2 5/9 = 8/13 (61.54%), 5 remaining, 0 fully verified. M1.4, M2.6–M2.9 remain open. Next M2.6 five message status indicators requires separate approval. Local 40 client + 34 presence passed, frontend build PASS, R1–R3 pending. [Spec](specifications/M2.5-v1.0.md) · [Task](task-reports/M2.5-2026-12-18-01.md) · [Evidence](test-reports/M2.5-2026-12-18-01.md)

Permanent owner decision • Pending identity is (userId, committeeId, clientMessageId). Retain original records on switch/logout. Stop dispatch on account change, logout, revocation or lost authorization. Resume only under validated account and committee authority. M2.5 permits only the current server-authorized single committee. C06/C07 must implement and verify background processing across all authorized committees of the same account without revisiting a page. Switching must never delete, redirect or permanently pause queued work. Route each POST to its original committee under the future explicit backend contract. Test two committees, switch mid-send, access loss and restoration. These are acceptance criteria of existing C06/C07 leaves.

New and restored durable rows share one dispatcher per verified feed. Scoped readwrite claims expire after 45s. Web Locks supplement them where available. Existing 15s HTTP timeout, original ID, capped 1–60s retry backoff and server Retry-After minimum. Pending rows survive temporary errors and auth loss. Definitive client rejection stops automatic attempts. Cleanup requires a matching accepted server row. Browser closure or suspension can delay processing. Server acceptance is not recipient delivery.

H = historical ROADMAP work ranges unless marked P. Current estimates for historical items remain uncertain. C04 P uses MESSAGING remaining status/receipts 45–90 plus incremental 30–60 = 75–150 min implementation. Historical integration 30–60 min may overlap M1.4 and other runtime checks. Combined planning range 105–210 min (1h45–3h30) excludes unpriced checks. The older 60–150 min M2.2/M2.3 runtime allowance is separate historical context, not added. Current M2.5 runtime cost Unknown.

Provisional active work subtotal for C02, C04 implementation and C06–C15 is 3645–6135 min (60h45–102h15). C12 combines UI and language without recounting UI-C01. Including C16 audit/security and C18 deployment gives 4365–7455 min (72h45–124h15) of listed work. These mixed historical budgets may include local tests or overlap existing work. No separate runtime added. C01, C03 acceptance, C05, remaining runtime and new cross-committee verification lack complete prices. Full active project implementation and runtime totals Unknown. C17 and future programs excluded.

## V1.5 + CHRP v1.0 • 18 Dec 2026

C04 M2.6 v1.0 DONE-DEV, G5 Owner Review. M1.1–3 and M2.1–6 developed, M1.4 and M2.7–9 pending. C04 9/13 developed (69.23%), 4 remaining, 0 fully verified. Next M2.7 receipts and unread requires separate approval. [Spec](specifications/M2.6-v1.0.md) · [Task](task-reports/M2.6-2026-12-18-01.md) · [Tests](test-reports/M2.6-2026-12-18-01.md)

47 client and 34 presence passed, build PASS. Browser layout, real account/reconnect and backend checks pending. Only Pending, Sent and Failed active. Delivered and Read rendering tested with synthetic fixtures only.

Outbox retry.kind stop means definitive rejection. Other unconfirmed rows remain Pending. Only validated own group cache rows earn Sent. Suppress a matching local copy during cleanup. M2.7 must validate all intended acknowledgements before enabling receipt indicators. Recipient details, zero-recipient semantics and monotonic receipt ordering remain open. Existing retry and C06/C07 authorization policies unchanged.

## V1.5 + CHRP v1.0 • M2.7 • 18 Dec 2026

C04 M2.7 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–7 developed, M1.4 and M2.8–9 pending. 10/13 (76.92%), 3 remaining, 0 fully verified. Next M2.8 incremental missed-event synchronization needs separate approval. [Spec](specifications/M2.7-v1.0.md) · [Task](task-reports/M2.7-2026-12-18-01.md) · [Tests](test-reports/M2.7-2026-12-18-01.md)

Use the existing transactional snapshot, excluding sender. Only protected client acknowledgement of a received message establishes delivery. Focused visible message text intersection establishes a read acknowledgement and implies delivery. Atomic first server timestamps, no upserts. Preserve missing/deactivated recipients in denominator. Empty or inconsistent evidence stays Sent. MessageReceipt owns unread. No new notifications. Revalidated socket targets receive affected IDs only and refresh scoped summaries or unread. Sender-only Message Information via right click, long press or accessible button. Prior rendering-only notes are historical. M2.8 still owns incremental missed events. Local 55 client + 7 receipt server + 34 presence = 96 passed, 0 failed, 0 skipped, build PASS. Real browser visibility and gestures, multi-device sockets and isolated DB enforcement pending.

## V1.5 + CHRP v1.0 • M2.8 • 18 Dec 2026

C04 M2.8 v1.0 DONE-DEV • G5 Owner Review. M1.1–3 and M2.1–8 developed, M1.4 and M2.9 pending. C04 11/13 (84.62%), 2 remaining, 0 verified. M2.9 integration and M1.4 closure requires separate approval. [Spec](specifications/M2.8-v1.0.md) · [Task](task-reports/M2.8-2026-12-18-01.md) · [Evidence](test-reports/M2.8-2026-12-18-01.md)

The current guarded /messages/sync path replaces the interim reconnect GET for the integrated client. First history still requests the latest 500. An anchor-only request can establish a verified background baseline before opening chat. The server uses in-order MongoDB resume tokens and an operation-time fence for pages of up to 100 changes, including receipt-only changes to older messages. Invalid or expired checkpoints trigger a scoped keyset snapshot followed by journal replay. Scope-bound in-memory cursors are lost on reload. A server process restart invalidates sealed cursors. No DB schema change. Requires database change-stream permissions and retention. Missing evidence or stream errors remain visible. Every recovered page reaches Outbox and recipient acknowledgement processing, including rows beyond the latest 500. Earlier messages can be opened in a separate bounded window. No idle history polling. Existing retry, receipt timestamps, unread source and C06/C07 authorization policy retained.

Local 67 client + 16 server messaging + 34 presence = 117 passed, 0 failed, 0 skipped. Frontend build PASS. Real browser, live sockets and isolated replica-set evidence pending.
