## TR1 — reversal-aware leave list with employee names

Read-path-only change over the existing modular-monolith boundaries: no new module, no new edge, no new endpoint, no migration. `GET /leaves` returns ONE row per request (owner ruling e7705907), each row carrying the reversal projection `reversed`/`reversedAt`; the reversed→"Cancelled" relabeling happens through one display derivation shared by every surface that renders a leave-request row; and the approvals surface shows employee names resolved server-side on the row (owner ruling a5c7de95). `GET /leaves/:id`, `GET /leaves/:id/history` and the GP-008 cancel write path are untouched — the reversal row stays in the database and in the original's trail (owner rulings 0c1abc50, 30a9cfe2, c6e08296, 28ad372e, 95af19ca). The dashboard renders leave balances, not requests, and is out of scope.

### Dependency map — no new edges

Every edge this feature uses already exists in the union map; verified against the working tree:

- leave -> employee, shared-types
- web-leave -> web-infrastructure-api, web-shared-types
- web-approvals -> web-employee, web-leave, web-shared-types
- web-presentation-pages -> web-approvals, web-leave, web-shared-types
- web-infrastructure-api -> web-shared-types
- web-employee -> web-infrastructure-api

Dependency direction is unchanged — the web modules reach the API through `web-infrastructure-api` and nothing else; `web-approvals` deliberately does not reach it directly. Backend: `leave` → `employee`/`shared-types`, inward only.

### Domain entities and lifecycle states

**No lifecycle state is introduced, altered, or removed.** Restated so the negative decision is explicit: `LeaveRequest` DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED (APPROVED terminal and immutable per GP-008; a GP-008 reversal row is a domain ROLE of the same entity — born CANCELLED, terminal and inert, never itself reversed); `ApprovalsQueueItem` AWAITING_DECISION → RESOLVED; `AuditLog` RECORDED; `LeaveBalance` OPEN | CLOSED. Both projections below are stateless read models: the reversed→"Cancelled" relabeling is a display derivation, not a state, and nothing is ever written back.

- **`LeaveRequestListItem`** — NEW read projection returned by the list read: the full `LeaveRequest` shape plus `employeeName` (string|null), `reversed` (boolean) and `reversedAt` (string|null, the REVERSAL row's `cancelledAt` as ISO-8601 UTC; null when not reversed). `id` is always the ORIGINAL request's id — a reversal row never appears as its own list row and `reversesRequestId` is always null on a list row. `status` is the STORED status (GP-008), never the display status. Declared once per application root as one canonical concept: backend `src/modules/leave/leave.model.ts` (module-local — `leave` is its only backend consumer, so it is not promoted to `shared-types`), web `web/src/shared/types/index.ts` (extends `LeaveRequestView`; placed there because three web modules import it). Never persisted, never the shape of the single-read endpoint or of any mutation response.
- **`ApprovalsQueueItem`** — existing projection, EXTENDED: gains `reversed` (copied verbatim from the source list row, read-only projection input); `employeeName` is now resolved by the server-side list read and copied verbatim, replacing the truncated-id rendering. Membership is unchanged: list rows whose STORED status is SUBMITTED and whose requester is not the signed-in viewer.
- **`LeaveRequest`** — EXISTING, UNCHANGED, recorded to make the decision explicit: `reversed`/`reversedAt` are derived from the reversal row that references the request and must never become columns or entity fields (the original APPROVED row stays byte-identical).

Relationships: original `LeaveRequest` 1—0..1 reversal `LeaveRequest` via the UNIQUE `reversesRequestId` — the only pairing key, never inferred from dates, employeeId or status; `LeaveRequestListItem` is projected from the original row LEFT-JOINED to its reversal row (reversal's id → `reversed`, reversal's `cancelledAt` → `reversedAt`); `ApprovalsQueueItem` is projected from a SUBMITTED, not-self list row.

### Business rules (binding)

1. **ONE ROW PER REQUEST** — the exclusion lives in the repository's row read (`findByQuery`) and therefore holds for every consumer and every filter combination; `limit`/`offset` paginate requests, not rows; the reversal row is never deleted.
2. **REVERSAL PROJECTION DERIVATION** — `reversed` derives from the reversal row's existence, `reversedAt` from its `cancelledAt`, independently and totally (a reversal row without `cancelledAt` yields `reversed: true, reversedAt: null`; never a fallback to the original's own null `cancelledAt`).
3. **ONE DISPLAY RULE** — displayed status is exactly `reversed ? CANCELLED : status` via `displayLeaveStatus(status, reversed)`, total over every `LeaveStatus` value and either boolean; every present or future surface (today `LeaveListPage`, `ApprovalsPage`) renders through this one derivation and never a stored APPROVED status.
4. **STATUS FILTERS MATCH THE STORED STATUS** — `?status=CANCELLED` returns only in-place cancellations; a reversed request (stored APPROVED) is returned by `?status=APPROVED` and no other value; the display relabeling never leaks into filtering, sorting, or any programmatic consumer.
5. **SINGLE AGGREGATE PATH FOR LEAVE-DAY TOTALS** — this feature adds NO `SUM` of leave days; the rule that every aggregate goes through ONE repository function that excludes reversal rows (`reverses_request_id IS NULL` is the pattern) stands as a constraint on future work (owner ruling e9dbf581).
6. **ONE DISPLAY-NAME DERIVATION, SERVER-SIDE, CARRIED BY THE ROW** — `firstName + ' ' + lastName`, derived once by the employee module's batch lookup over the DISTINCT employeeIds of the returned rows; `employeeName` is null when unresolvable — never a fallback to a raw or truncated id; no consumer outside the employee module composes a name.
7. **APPROVALS QUEUE MEMBERSHIP UNCHANGED** — SUBMITTED-only and not-self; a reversed request is stored APPROVED and can never enter the queue; the projection adds no member and removes none.

### Conceptual table specifications (no DDL)

**NO MIGRATION** — no new table, column, or index. Both tables restated for read-path provenance.

- **`leave_requests`** — fields `id`, `employee_id`, `leave_type_code`, `start_date`, `end_date`, `requested_days`, `reason`, `status`, `approver_id`, `approval_comment`, `submitted_at`, `decided_at`, `cancelled_by`, `cancelled_at`, `reverses_request_id`. PK `id`. FKs `employee_id -> employees.id`, `leave_type_code -> leave_types.code`, `approver_id -> employees.id`, `cancelled_by -> employees.id`, `reverses_request_id -> leave_requests.id`. Indexes this feature's read consumes: `reverses_request_id` UNIQUE nullable (delivered by migration 20260914000000) — makes the list-read self-join 1:1 so LIMIT/OFFSET count requests, and backs `findByReversesRequestId`; `(employee_id, status)` — role-scoped list queries; `(leave_type_code, start_date)` — type/date filters and `ORDER BY start_date DESC`; `status`; `employee_id`.
- **`employees`** — fields `id`, `employee_number`, `first_name`, `last_name`, `email`, `password_hash`, `role`, `manager_id`, `department`, `hire_date`, `termination_date`, `employment_status`. PK `id`. FK `manager_id -> employees.id`. Indexes this feature's read consumes: `id` (PK) — the batch display-name lookup; `manager_id` — the MANAGER direct-report scoping.

### Repository interfaces and concrete implementations

- **`ILeaveRepository` -> `PgLeaveRequestRepository`** (PostgreSQL via the shared pg Pool, `src/shared/db/connection.ts`, constructor-injected pool; optional trailing `PoolClient`, never its own BEGIN/COMMIT/ROLLBACK; declared in `src/modules/leave/leave.repository.ts`, re-exported from the leave barrel). `findByQuery(params, client?)` is the binding home of the reversal exclusion: base condition `lr.reverses_request_id IS NULL` drops reversal rows in the row read, and a LEFT self-join `rev.reverses_request_id = lr.id` projects `reversed`/`reversedAt`; filters match the stored status; `ORDER BY start_date DESC`; adds no aggregate. `findById`, `findByReversesRequestId`, `create`, `update` unchanged.
- **`IEmployeeRepository` -> `PgEmployeeRepository`** (declared in `src/modules/employee/employee.repository.interface.ts`, implemented in `employee.repository.ts`). **NEW method `findByIds(ids, client?)`**: one PK-served `WHERE id = ANY($1)` query returning full Employee rows for every id found — missing ids simply absent, never an error; empty input returns `[]` without querying. It replaces the per-id `findById` loop inside `EmployeeService.getEmployeeNamesByIds` (which keeps its ratified `Map<string,string>` signature and the `firstName + ' ' + lastName` policy); name composition stays out of the repository, and `LeaveService.list` consumes it only through `IEmployeeService.getEmployeeNamesByIds`.

**Transaction contract: EMPTY** — read-only; both read paths open no transaction and forward no client; the existing service-owned `IUnitOfWork`/`PgUnitOfWork` contract is unaffected and not extended.

### Module boundaries

Backend (root `src`): **leave** (`src/modules/leave/`) owns `LeaveRequestListItem`, the `findByQuery` exclusion, `ILeaveService.list` (role scoping EMPLOYEE self / MANAGER self + direct reports / ADMIN all, then names over distinct employeeIds), and the `GET /leaves` handler (`resolveActor` + `parseQuery` + `sendError`; no controller layer, ratified). **employee** (`src/modules/employee/`) owns the name policy and the new `findByIds` batch read. **shared-types** (`src/shared/types/`) gains nothing this feature.

Web (root `web/src`): **web-shared-types** owns `LeaveRequestListItem` (three importers); **web-leave** owns `ILeaveService`/`LeaveService` (thin delegation to `IApiClient`) and `displayLeaveStatus` in `leave.display.ts` — the ONE home of the display rule, exported via the module barrel; **web-approvals** owns `ApprovalsService.getQueue`/`decide` and the extended `ApprovalsQueueItem`; **web-employee** stays `getMe()`-only (no per-row name fetch — names travel on the rows); **web-infrastructure-api** gains no new transport method (`getLeaves()` already returns the projection); **web-presentation-pages** owns `LeaveListPage` and `ApprovalsPage`, both rendering status through the one rule, `ApprovalsPage` rendering `employeeName` with the truncated id only as null-name fallback. `DashboardPage` is untouched.

### Cross-cutting contracts

- **Auth** (unchanged, reused verbatim): `request.user: { id, role: EmployeeRole }` from the existing `registerAuth` preHandler (JWT bearer; only `/auth/login` public); route-level `resolveActor` enforces the boundary, RBAC lives in the service (EMPLOYEE → own, MANAGER → own + direct reports, ADMIN → all; the reversal row inherits the original's `employeeId` so scoping applies identically). Web: bearer token from sessionStorage via `ITokenStorage`, cleared on 401; role only from `EmployeeProfile` (JWT never decoded in the browser); `/approvals` behind `RequireAuth` + `RequireApprover`.
- **Error response** (unchanged envelope): `{ error, code }` via `sendError`. For `GET /leaves`: 400 `VALIDATION` for a malformed query param; 401 `UNAUTHORIZED` for a missing/invalid actor; no 404 (an empty result is 200 `[]`); no 409 (read-only); 500 fallback otherwise. Success is 200 with one row per request carrying `reversed: boolean` and `reversedAt: string | null`. No new status code. Unchanged siblings: `GET /leaves/:id` keeps the same 404 for invisible and nonexistent ids; `GET /leaves/:id/history` keeps 200 `[]` for a reversal row. Web: non-2xx bodies map to `ApiError { message, status, code }`, surfaced verbatim; 401 clears the token.
- **Transaction**: EMPTY (above).

### Phase recommendations

Four phases, ordered by dependency; each beyond the first is forced by the stated bound — **at most 5 files per phase** (HARNESS.json `planner.maxFilesPerPhase`).

1. **Backend reversal-aware list read** (`src/modules/leave/`, 5 files): `leave.model.ts`, `leave.repository.ts` (the binding exclusion + self-join), `leave.service.ts` (name attachment over distinct employeeIds), `leave.service.test.ts`, `leave.routes.test.ts`. No `SUM` of leave days anywhere; the single-aggregate repository function stays a constraint on future work. `GET /leaves/:id`, `/history` and the cancel write path untouched.
2. **Employee batch name lookup** (`src/modules/employee/`, 4 files) — reconciled addition the application slice's phasing omitted; the working tree confirms it is the one piece not yet in place (`getEmployeeNamesByIds` still loops per-id): declare and implement `findByIds`, rewire `getEmployeeNamesByIds` to one batch call, and add `employee.service.test.ts` (batch resolution, missing-id tolerance, empty input). *Bound: the 5-file cap — Phase 1 is already at its maximum.*
3. **Web list contract and the one display rule** (5 files): `web/src/shared/types/index.ts` (the extended projection), `web/src/modules/leave/leave.display.ts`, the leave barrel export, `LeaveListPage.tsx` + its test. No transport edit is required — `web-leave`'s service and `IApiClient.getLeaves()` already carry the projection typing. *Bound: the 5-file cap — merging with Phase 4 would be 10 files.*
4. **Approvals queue shows employee names** (5 files): `approvals.service.ts` (name copied from the row; membership unchanged; no new transport method), `ApprovalsPage.tsx`, plus `approvals.service.test.ts`, `ApprovalsPage.test.tsx` and `web/src/shared/types/index.test.ts`. Depends on Phase 3's projection fields and `displayLeaveStatus`. *Bound: the same 5-file cap.*

### Open questions

Carried, not silently decided; neither blocks this feature.

- **Q1 — `LEAVE_REQUEST_ENTITY_TYPE` home.** Owner ruling `0f19ea3d` ("defined once in the leave module") is stale against the code: the constant now lives in `src/shared/types/index.ts` because declaring it in the leave module forced a forbidden `audit -> leave` import, and `shared/types` is a foundation both modules already edge to. The ruling's intent (defined exactly once; writer and reader cannot diverge) is preserved — only the location changed. Asked: re-ratify the location as `src/shared/types`? Impact: none here, but a future trail-touching feature following the ruling literally would re-create the forbidden edge or a second definition of the literal.
- **Q2 — `reversedAt` when a reversal row's `cancelled_at` is NULL.** The feature pins `reversedAt` to the reversal row's `cancelled_at` and is silent on the degenerate pair `reversed: true, reversedAt: null`. The repository maps it defensively to null today; the case is unreachable (`LeaveService.cancel` always stamps `cancelledAt = now`). Asked: keep the defensive null, throw `ConflictError` at read time, or backfill and declare `reversed ⇒ reversedAt` non-null a binding invariant? Impact: only the nullability contract of the wire field; list membership, `reversed` and the display rule are unaffected.

### Owner rulings relied on

e7705907 (one row per request settles the list read path), e9dbf581 (single aggregate path — carried as a constraint, no `SUM` added), 0c1abc50 (the trail stays on the original; the reversal remains in `GET /leaves/:id/history`), a5c7de95 (the approvals name travels with the row, server-side), 30a9cfe2 (history stays uncapped/unchanged), c6e08296 (`beforeState`/`afterState` verbatim — trail content untouched), 28ad372e (`getHistory` returns the audit `AuditLog` as is), 95af19ca (`audit_logs` index unchanged — no migration), 3907fb14 (no controller layer — routes call services directly). Ruling 0f19ea3d was NOT relied on: it is flagged stale and re-asked as Q1 above.