## TR1 — reversal-aware leave list with employee names — measure t1216b #06

_Reconciled from the domain, data and application slices. No symbol conflicts existed across the three designs, and all three are stack-compliant (TypeScript / Node 20 / npm, Fastify, PostgreSQL via the shared `pg` Pool, React + Vite SPA, Jest / Vitest); the reconciliation ratifies their names as canonical. TR1 adds **no new module, no new dependency edge, no migration and no new endpoint** — it is a read-path semantics change inside the `leave` module plus its web mirrors, plus one batched read added to the `employee` module's repository._

### What the feature changes

`GET /leaves` previously returned a cancelled-after-approval request as two rows — the original APPROVED row and its CANCELLED reversal row, paired by `reversesRequestId`. The read path now returns **one row per request**: `PgLeaveRequestRepository.findByQuery` filters reversal rows out in its WHERE clause and joins each original's reversal back onto it, so every list row carries `reversed: boolean` and `reversedAt: string | null` — the REVERSAL row's `cancelled_at` as an ISO-8601 UTC string, null when the request is not reversed. The original's own stored status is untouched (GP-008); `employeeName` now travels with each row, resolved server-side in one batch.

On the web root, both surfaces that render a leave-request row — `LeaveListPage` and `ApprovalsPage` — display a reversed request as "Cancelled" through **one** shared derivation, `displayLeaveStatus(status, reversed)` in `web-leave`, exported through the module barrel so no page carries its own variant. On the queue the rule is inert (a SUBMITTED request can never be reversed) but is used anyway, because `ApprovalsQueueItem` carries `reversed` verbatim from the source row.

### Domain entities

Four entities, three of them projections or restatements — nothing persisted changes:

- **`LeaveRequestListItem`** (new) — the feature's core read-only projection, returned by `GET /leaves` exactly once per request. The full `LeaveRequest` shape plus `employeeName` (server-resolved display name, null when the lookup cannot resolve the id), `reversed` (true iff a reversal row references the request via the `reversesRequestId` linkage — never inferred from dates, employeeId or status) and `reversedAt` (the reversal row's `cancelledAt`, ISO-8601 UTC, null iff not reversed). `status` is the STORED status; the "Cancelled" label is applied only at render. Backend-local in `src/modules/leave/leave.model.ts` (single consumer); the web mirror extends `LeaveRequestView` in `web/src/shared/types` with ISO date strings. Never persisted, never written back, never returned by `GET /leaves/:id`.
- **`ApprovalsQueueItem`** (changed) — the queue's derived projection gains `reversed` and now receives `employeeName` from the source row instead of rendering a truncated employeeId. Membership is unchanged: `status === SUBMITTED`, requester ≠ viewer, viewer MANAGER | ADMIN. Lifecycle AWAITING_DECISION → RESOLVED.
- **`LeaveRequest`** (restated, unchanged) — the source of truth. A reversed original keeps status APPROVED with null `cancelledBy`/`cancelledAt`; APPROVED stays terminal and immutable.
- **`LeaveRequestReversal`** (restated, unchanged) — the domain ROLE of the reversal row (same row shape, not a separate table). Born CANCELLED, terminal and inert; its `cancelledAt` is the single source of the original's `reversedAt`. Excluded from list reads, still readable by id, no trail of its own.

**Intended divergence, recorded:** the leave list shows "Cancelled" for a reversed request while `GET /leaves/:id` — deliberately unchanged, carrying no `reversed` field — still shows APPROVED. `employeeName` stays nullable, so the queue renders a null-name placeholder rather than a truncated-id fallback or client-side name composition.

### Binding rules

1. **One row per request.** The exclusion is unconditional — no filter or query parameter may opt back in — and it lives in the repository's row read (`findByQuery`), never in service or client code (owner decision e7705907).
2. **Reversal state is derived, never stored.** `reversed` comes from the `reversesRequestId` linkage; `reversedAt` is the reversal row's `cancelledAt` in ISO-8601 UTC and is null iff `reversed` is false — never the original's own `cancelledAt`, never browser-local time.
3. **The original row is never written** (GP-008). `reversed`, `reversedAt` and `employeeName` are read-only projection fields, never persisted and never substituted for the stored status in the data.
4. **One display rule**: `displayLeaveStatus(status, reversed) = reversed ? CANCELLED : status`, shared by every row-rendering surface.
5. **The display name travels with the row**, resolved server-side in one batch through the employee module's canonical policy `firstName + ' ' + lastName`; the client never fetches a name per row and never composes one (owner decision a5c7de95). A name is exposed only on rows the caller may already see (GP-005).
6. **No `SUM` of leave days is added.** The exclusion lives in the row read; the standing rule that every aggregate of leave days goes through ONE repository function that excludes reversal rows binds future work (owner decision e9dbf581).
7. **The exclusion is LIST-only.** A reversal row stays readable by id and its CANCEL audit entry stays on the ORIGINAL request's trail (`GET /leaves/:reversalId/history` stays empty) — owner ruling 0c1abc50.
8. **Approvals queue membership is unchanged.** A reversal row is CANCELLED, never SUBMITTED, so the exclusion cannot alter the queue; the queue gains no reversal filter of its own.

### Repositories

- **`ILeaveRepository` → `PgLeaveRequestRepository`** (shared `pg` Pool from `src/shared/db/connection.ts`; optional trailing `PoolClient`; never opens a transaction). The binding contract sits on `findByQuery`: `WHERE lr.reverses_request_id IS NULL` drops every CANCELLED reversal row (which stays in the database and in the original's trail); a `LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id` projects `reversed` / `reversedAt` without writing to the original; the existing `reverses_request_id` UNIQUE index makes the self-join 1:1, so LIMIT/OFFSET count requests, not rows; filters and `ORDER BY lr.start_date DESC` are unchanged with every column `lr`-qualified; role scoping stays in `LeaveService.list` — the repository is role-blind. No `SUM` of leave days may appear outside the single future aggregate function on this repository.
- **`IEmployeeRepository` → `PgEmployeeRepository`** gains **`findByIds(ids, client?)`** — the feature's only persistence-layer change: a deduped, single-query batch read (`WHERE id = ANY($n)`; empty input returns `[]` without querying; unknown ids are simply absent). It replaces the N+1 `findById` loop inside `IEmployeeService.getEmployeeNamesByIds`, which keeps its `Map<string, string>` signature and the display-name policy; the repository returns entities and never composes names. PK lookup — no new index, no migration.

### Conceptual tables

**None new, none altered** — no migration to generate. Both tables the repositories touch stay defined once in this document and are referenced here by name: `leave_requests` (including `reverses_request_id`, UNIQUE nullable — the index that serves the exclusion predicate, the 1:1 self-join and `findByReversesRequestId`; `(employee_id, status)` for role-scoped lists; `(leave_type_code, start_date)` for filters and ordering) and `employees` (PK `id` lookups serve `findByIds`). `LeaveRequestListItem` is a projection, not a table.

### Module boundaries and dependencies

No new modules; the existing boundaries absorb the change. Backend: **`leave`** owns the reversal-aware list read, the module-local `LeaveRequestListItem` and the `list`/`getById` service methods (`getById` remains the sole owner of the visibility rule); **`employee`** owns the display-name policy and the new batched read; **`shared-types`** owns the canonical enums and the `LeaveRequestQueryParams` filter contract. Web root: **`web-shared-types`** holds `LeaveRequestListItem` because three modules import it; **`web-leave`** owns `displayLeaveStatus` (exported through the module barrel) and `list()`; **`web-approvals`** owns the enriched `ApprovalsQueueItem`; **`web-employee`** and **`web-infrastructure-api`** are unchanged.

Dependency direction is unchanged — no new edges anywhere: `leave -> employee -> shared-types` (with `leave -> audit` for the unchanged trail read), and on the web `web-presentation-pages -> web-approvals -> {web-leave, web-employee} -> web-infrastructure-api -> web-shared-types`. `web-approvals` never reaches the transport directly.

**Doc/code drift flagged, not silently resolved:** `LEAVE_REQUEST_ENTITY_TYPE` is defined in `src/shared/types/index.ts` although owner ruling 0f19ea3d ratified it as module-local to `src/modules/leave/leave.model.ts` — for an owner run to reconcile.

### Cross-cutting contracts

- **Auth** — unchanged; no endpoint, role or claim is added. `request.user: { id, role: EmployeeRole }` from the verified JWT bearer token via the existing `registerAuth` preHandler; `resolveActor` enforces the actor at the API boundary; RBAC lives in the service (`LeaveService.list` scopes rows; the approvals page sits behind the existing `RequireAuth` + `RequireApprover` guards with the viewer from `GET /employees/me`).
- **Error** — unchanged `{ error, code }` envelope via `sendError`. For `GET /leaves`: 400 `VALIDATION` (malformed query param), 401 `UNAUTHORIZED`, no 403 (scoping narrows rows, never rejects), no 404 (an empty result is 200 `[]`), no 409 (read-only); success is 200 with one row per request, each carrying `reversed` and `reversedAt`. `GET /leaves/:id` and its history keep the byte-identical 404 for invisible and nonexistent ids. No new status code.
- **Transaction** — EMPTY. The feature is read-only: `findByQuery` and `findByIds` open no transaction, forward no client, and write nothing (GP-002 not engaged); the service-owned `IUnitOfWork.withTransaction` contract is untouched.

### Recommended phases

Four phases, ordered by dependency; every split beyond the first is forced by the stated at-most-5-files-per-phase cap (the feature touches ~18 files):

1. **API read path: one row per request, names attached** (5 files) — `src/modules/leave/` model, repository, service and their tests. The read-path code already exists in the working tree, so this phase ratifies it and locks the binding contract under test.
2. **Employee batch name read: `IEmployeeRepository.findByIds`** (4 files) — bound: the 5-file cap (Phase 1 already holds its 5). The data slice's only code change: the repository method, the `getEmployeeNamesByIds` rewrite from N+1 to one batch, and tests.
3. **Web contract, the one display rule, services** (5 files) — bound: the 5-file cap. Depends on Phase 1 (the web projection mirrors the API wire shape): `web-shared-types` list item, `leave.display.ts`, `web-leave` service and barrel, `web-approvals` service.
4. **Pages render the rule** (4 files) — bound: the 5-file cap. Depends on Phase 3: `LeaveListPage` (single "Cancelled" row per reversed request), `ApprovalsPage` (names, not truncated ids), and the done-when tests. The dashboard is untouched — it renders balances, not requests.

### Open questions carried

1. **`?status=` filter semantics under the exclusion** — stored status (the code's current, documented behaviour) or display status? The choice binds `findByQuery`, the future single leave-days aggregate function and every report built on them; no owner decision settles it.
2. **Must `reversedAt` be non-null whenever `reversed` is true?** The only writer always stamps `cancelledAt`, but nothing enforces it; the answer decides whether the feature's only possible migration — a CHECK constraint on `leave_requests` — exists.