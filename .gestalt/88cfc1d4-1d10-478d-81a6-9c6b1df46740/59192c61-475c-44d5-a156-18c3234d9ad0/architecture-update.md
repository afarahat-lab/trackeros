## TR1 — reversal-aware leave list with employee names

_Reconciled 2026-12-06 from the domain, data and application slices. No symbol-name conflicts existed across the three; the names below are applied uniformly. Stack compliance verified against the declared stack (Fastify, PostgreSQL via the shared `pg` Pool, React + Vite SPA, Jest for API tests / Vitest for web tests) — no correction was required._

### What the feature changes

Two read-path changes, one feature. First, `GET /leaves` stops returning a cancelled-after-approval request as two rows: the repository's list read excludes reversal rows and projects each reversal onto its original, so one row per request comes back carrying `reversed: boolean` and `reversedAt: string | null` — the reversal row's `cancelled_at` as an ISO-8601 UTC string, null when the request is not reversed. The original's stored status is untouched (GP-008), and the `?status=` filter keeps matching stored status. Second, the same list rows now carry the requester's display name, resolved server-side in one batched lookup, so the approvals queue renders names instead of truncated `employeeId`s and no client fetches a name per row.

`GET /leaves/:id` and the audit trail are unchanged: the reversal row stays in the database and in the original request's history, because GP-008 makes the lifecycle immutable. The dashboard renders leave balances, not requests, and is out of scope. The approvals queue keeps its membership — `SUBMITTED` only, requester not the viewer, MANAGER/ADMIN viewer — and a reversed request (stored APPROVED) cannot enter it.

### Domain entities

Three entities, none persisted. **`LeaveRequestListItem`** is the one-row-per-request list projection: the full stored `LeaveRequest` shape plus `employeeName: string | null`, `reversed: boolean` and `reversedAt: string | null`. It is derived 1:1 from the original row and optionally paired 1:1 with its reversal row (the GP-008 reversal ROLE of `LeaveRequest`, unique via `reverses_request_id`); it is never the shape of the single read or of any mutation response. On the wire, `reversesRequestId` stays null on every list row — kept for GP-008 wire honesty — while `reversed`/`reversedAt` carry the derived pairing. **`ApprovalsQueueItem`** is updated, not new: it now copies `employeeName` and `reversed` verbatim from the source list row; its membership, lifecycle (AWAITING_DECISION → RESOLVED) and decision transitions are unchanged. **`DisplayedLeaveStatus`** is the value object produced by the one display rule, `displayLeaveStatus(storedStatus, reversed)`: CANCELLED when reversed, otherwise the stored status unchanged.

**No lifecycle states are introduced or changed.** The displayed "Cancelled" is not a new state — it is the existing CANCELLED `LeaveStatus` applied as a render-time projection. No phantom state (e.g. `DISPLAYED_CANCELLED`) may enter the enum, the stored rows, or the status filter.

### Binding rules

1. One row per request: the reversal exclusion lives in the repository's row read (`findByQuery`), never as a caller-side filter, so LIMIT/OFFSET count requests, not rows.
2. `reversed` is true iff a reversal row references the request by `reversesRequestId` — never inferred from dates, `employeeId` or status. `reversedAt` is that reversal row's `cancelledAt`, never the original's own, and is never re-derived client-side.
3. Stored status unchanged (GP-008): a reversed original keeps APPROVED; `?status=APPROVED` returns it, `?status=CANCELLED` returns only in-place cancellations. The relabel is render-time only — never persisted, never filtered on, never an input to a decision.
4. One display rule: every surface rendering a leave-request row goes through `displayLeaveStatus(storedStatus, reversed)`. No surface inlines a second copy; the dashboard is outside its reach.
5. The name travels with the row: server-side, one batched lookup over the DISTINCT `employeeId`s, canonical composition `firstName + ' ' + lastName` owned by the employee module; null when the id cannot resolve; list projection only.
6. Approvals queue membership unchanged (SUBMITTED + not-self, MANAGER/ADMIN).
7. No SUM of leave days: this feature builds no aggregate, and the owner ruling that every future aggregate of leave days goes through ONE repository function that excludes reversal rows stands as a constraint on future work.
8. The single read and audit trail are unchanged; no read path merges an original with its reversal.

Two consequences are decided by the feature and recorded so they are not mistaken for bugs: a reversed request shows "Cancelled" in the list but its stored APPROVED status on the detail page; and `reversed === true` with `reversedAt === null` is not producible, because the only producer of reversal rows stamps `cancelledAt` at creation.

### Conceptual tables (no DDL)

**No migration is generated.** Both tables this feature reads are unchanged and defined once in the earlier specs; they are restated only because the read paths run against them.

- **`leave_requests`** — unchanged (GP-008 spec). `reversed`/`reversedAt` are derived at query time from the reversal pairing; persisting them on an APPROVED row would violate GP-008 immutability. The existing UNIQUE nullable `reverses_request_id` index now also serves as the access path for the list read: it guarantees the self-join is 1:1 and backs both the `IS NULL` exclusion predicate and the `reversedAt` projection. Reversal rows are rare, so the exclusion filters cheaply on the existing employee/status/type indexes — no new index is warranted.
- **`employees`** — unchanged (authentication/read-endpoints spec). Name source for `employeeName` (`first_name` + ' ' + `last_name`); the leave module never composes a name and never queries `employees` directly. The existing `id` PK serves the new batched lookup.

### Repositories

- **`ILeaveRepository` → `PgLeaveRequestRepository`** (PostgreSQL via the shared pg Pool from `src/shared/db/connection.ts`; optional trailing `client?: PoolClient` per house convention; the repository never opens transactions). `findByQuery(params, client?)` is the binding read of this feature and the sole owner of the reversal exclusion: base predicate `reverses_request_id IS NULL` applied before LIMIT/OFFSET, a 1:1 self-join projecting `reversed`/`reversedAt`, status filter on stored status, `employeeName` left null for the service to enrich. All other methods — `create`, `findById`, `update`, `findByReversesRequestId` — are unchanged.
- **`IEmployeeRepository` → `PgEmployeeRepository`** (same backing). `findByIds(ids, client?)` is new: one PK-driven batched read (`WHERE id = ANY($1)`), absent ids simply omitted. It replaces the per-id `findById` loop inside `IEmployeeService.getEmployeeNamesByIds`, which today issues one query per row of the page — the same N+1 the feature removes from the client, currently repeated server-side. The service method's contract (a map of id → composed name) is reused unchanged.

### Module boundaries

No new module, no new layer, and — verified edge by edge against the union dependency map — no new dependency edge.

- **`leave`** (`src/modules/leave/`) owns the whole backend read path: `LeaveRequestListItem` in `leave.model.ts` (module-local — one backend consumer, same placement rule as the GP-008 `reversesRequestId` field), the reversal-excluding `findByQuery`, `ILeaveService.list` (role scoping, then one batch name enrichment), and the `GET /leaves` handler (no business logic, no SQL — no controller layer, per ratified ruling).
- **`employee`** (`src/modules/employee/`) owns the display-name policy via the existing `getEmployeeNamesByIds`; no new method, no change.
- **`shared-types`** (`src/shared/types/`) gains nothing — the backend projection stays module-local.
- **`web-shared-types`** (`web/src/shared/types/`) owns the web `LeaveRequestListItem`, extending the existing `LeaveRequestView` rather than duplicating it, because three web modules import it; `LeaveRequestView` itself is unchanged.
- **`web-leave`** (`web/src/modules/leave/`) owns `displayLeaveStatus(status, reversed)` — the one display rule, an exported pure function and part of the module's public surface, imported by both rendering surfaces so the rule is never expressed twice. `ILeaveService.list()` delegates to `IApiClient.getLeaves()` and performs no client-side reversal logic or per-row name fetch.
- **`web-approvals`** (`web/src/modules/approvals/`) carries `employeeName`/`reversed` on `ApprovalsQueueItem`; queue membership and `decide()` unchanged. **`web-employee`** gains nothing — no per-row name fetch exists anywhere on the client.
- **`web-infrastructure-api`** (`web/src/infrastructure/api/`) remains the web's only path to the API: `getLeaves()` is now typed to the enriched `LeaveRequestListItem` payload. Dependency direction unchanged.
- **`web-presentation-pages`** (`web/src/presentation/pages/`): `LeaveListPage` renders every row through `displayLeaveStatus(request.status, request.reversed)`; `ApprovalsPage` renders `employeeName` per queue row (truncated `employeeId` only as the null fallback) and the same display rule — the post-decision row calls `displayLeaveStatus(view.status, false)` because the decide response is a single-read shape with no `reversed` field.

### Dependency map

Unchanged by this feature. The edges the read path uses — `leave -> employee` (the batched name enrichment), `web-leave -> web-infrastructure-api` and `web-approvals -> web-leave` (the list rows travel the existing transport path), and `web-presentation-pages -> web-leave` (both pages import `displayLeaveStatus`) — all already exist in the union map. All flow inward; no circular dependencies.

### Cross-cutting contracts

- **Auth** — unchanged; no new endpoint, role or claim. `request.user: { id, role }` from the existing `registerAuth` preHandler; `GET /leaves` requires a token; `resolveActor` enforces the actor at the boundary (GP-005); role-scoped visibility in `LeaveService.list` applies before the projection and name are attached, so a reversed row is visible to exactly the same callers. The queue's role gate stays client-side (`RequireApprover`); the JWT is never decoded in the browser.
- **Error response** — unchanged, applied to `GET /leaves`: `{ error, code }` via `sendError`; malformed query params → 400 `VALIDATION`; missing/invalid actor → 401 `UNAUTHORIZED`; 403 is not produced by the list path (role scoping narrows results rather than rejecting); 404/409 do not apply. Success is 200 with the row array; an empty array is a normal 200. Web side: `ApiError` mapped from the non-2xx body, verbatim message, 401 clears the token.
- **Transaction** — EMPTY. Read-only feature: the only data access is `findByQuery` and `findByIds`, both single SELECTs; no transaction is opened and `IUnitOfWork` is not engaged (GP-002 not engaged by a read). The standing contract (service-owned `withTransaction`; optional trailing `client?: PoolClient`) is reused, not extended.

### Phases

Three phases, dependency-ordered; the stated 5-files-per-phase cap is the bound that forces the split, and each phase's diff fits the code backend's effective context window.

1. **Backend: one-row-per-request list read with employee names** (5 files) — `leave.model.ts` declares `LeaveRequestListItem`; `leave.repository.ts` makes `findByQuery` the one reversal-excluding read; `leave.service.ts` keeps `list`'s signature and adds the batch name enrichment; the leave service and route tests cover one-row-per-request, the `reversed`/`reversedAt` projection, stored status (GP-008) and role-scoped names. `GET /leaves/:id`, the audit trail and the reversal row are untouched.
2. **Web contract and the single display rule** (5 files) — bound by the 5-file cap (Phase 1 is full) and by dependency order, since the web types mirror the API wire contract. `web-shared-types` declares the web `LeaveRequestListItem`; `web-leave` declares `displayLeaveStatus` and exports it as its public surface; `web-approvals` carries `employeeName`/`reversed` on `ApprovalsQueueItem` with membership unchanged, plus its test.
3. **Pages render names and the display rule** (4 files) — bound by the 5-file cap (Phase 2 is full) and dependency order, since both pages import what Phase 2 declares. `LeaveListPage` and `ApprovalsPage` render through the display rule and names; their tests assert the Done-when checks: one row per reversed request, the "Cancelled" label, and a name rather than a truncated id.

### Open questions carried

1. **Post-decision queue row rendering** — the decide response (`LeaveRequestView`) carries no reversal projection, so the replaced queue row renders with `reversed` hardcoded false; a request approved from the queue and reversed afterwards would show APPROVED there while the list shows Cancelled. Options: leave as is / extend the decision response with `reversed`/`reversedAt` / re-fetch the list after a decision. Affects only the `ApprovalsPage` post-decision render; no persistence impact.
2. **Home of the future single-aggregate function** — the owner's single-aggregate rule currently has no implementation (TR1 builds no aggregate). The first feature that needs a leave-days SUM must know which repository owns the one function that excludes reversal rows: `IBalanceRepository` (beside the day arithmetic, but it would query a table it does not own), `ILeaveRepository` (owns the rows and already owns the reversal exclusion in `findByQuery`), or a new dedicated read-side repository (isolates the rule but adds an edge the map does not carry).