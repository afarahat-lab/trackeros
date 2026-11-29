## TR1 — reversal-aware leave list with employee names

### What this feature adds

`GET /leaves` has returned two rows for a cancelled-after-approval request: the original `APPROVED` row and its `CANCELLED` reversal row, paired by `reverses_request_id`. TR1 changes the read path so the endpoint returns one row per request, and adds the requester's display name to that row so the approvals queue stops rendering a truncated `employeeId`.

The change is deliberately confined to one read path on the backend and to the rendering of two pages on the web. Nothing is written: GP-008 still makes `APPROVED` terminal, so a cancelled-after-approval request keeps `status = APPROVED` and its reversal row stays in the database, in `GET /leaves/:id`, and in `GET /leaves/:id/history`. The dashboard renders leave balances, not requests, and is untouched.

### Domain entities

- **`LeaveRequestListItem`** (new) — the `GET /leaves` read projection. No table, no persistence. It is `LeaveRequest` plus exactly three fields: `employeeName`, `reversed`, and `reversedAt`. Declared module-locally in `src/modules/leave/leave.model.ts` and exported from `leave/index.ts`, because one backend module consumes it; declared again in `web/src/shared/types/index.ts`, because three web modules consume it.
- **`LeaveRowDisplayState`** (new) — the web's derived display state for a row, `{ label }`. `CANCELLED` renders the literal `'Cancelled'`; `STATUS` renders the persisted `LeaveStatus` verbatim. Produced per render by one rule and never stored.
- **`LeaveRequest`**, **`LeaveRequestReversal`**, **`Employee`**, **`LeaveRequestView`** — unchanged. `LeaveRequestView` is deliberately *not* extended: `reversed`, `reversedAt` and `employeeName` are list-only, and `GET /leaves/:id` keeps its current shape.
- **`ApprovalsQueueItem`** — unchanged shape, changed content. `employeeName` goes from `string | null` to `string`, because TR1 makes a name available where the approvals feature had none.

Canonical naming, applied on both application roots: `LeaveRequestListItem`, `reversed`, `reversedAt`, `employeeName`, `getLeaveStatusLabel`. `reversedAt` is `string | null` — an ISO-8601 UTC string, not a `Date`. The approvals feature's nullable `employeeName` is superseded: `leave_requests.employee_id` is a NOT NULL FK to `employees.id`, and `first_name`/`last_name` are NOT NULL, so the projection always resolves.

### Lifecycle states

- `LeaveRequest` — DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED. **Unchanged set.** TR1 reads this state; it adds, removes and changes none.
- `LeaveRequestReversal` — CANCELLED, single state, born CANCELLED, terminal and inert. TR1's only new behaviour toward it is exclusion from the list.
- `LeaveRequestListItem` — `NOT_REVERSED` (`reversed === false`, `reversedAt === null`) and `REVERSED` (`reversed === true`, `reversedAt` = the reversal row's `cancelled_at`). Derived per read, never persisted, no transition between them: the pair is a function of current database state, recomputed on every read.
- `LeaveRowDisplayState` — `CANCELLED` and `STATUS`, both derived per render from `(status, reversed)`.

### Business rules (binding)

1. **One row per request.** `GET /leaves` returns exactly one row per leave request. Rows whose `reverses_request_id` is non-null are excluded unconditionally — including under `?status=CANCELLED`, which then returns only in-place cancellations.
2. **One home for the exclusion.** It lives in `PgLeaveRequestRepository.findByQuery` and nowhere else. No route, service, page or client re-filters.
3. **The reversal pair.** `reversed` is true iff a row exists with `reverses_request_id` equal to this row's id. `reversedAt` is that row's `cancelled_at` as an ISO-8601 UTC string, `null` when not reversed.
4. **The original's status is unchanged (GP-008).** A reversed row still reads `APPROVED`. `reversed` is never inferred from `status`, matching dates or `employeeId`.
5. **`GET /leaves/:id` and the audit trail are unchanged.** The reversal row remains readable by id, and its CANCEL entry remains in the trail against the original's id.
6. **The name travels with the row.** `employeeName` is resolved in the same read; the client never fetches a name per row and `web-employee` gains no method.
7. **One display rule.** `getLeaveStatusLabel(status, reversed)` in `web-leave` is the only place a row's displayed status is decided. `LeaveListPage` and `ApprovalsPage` both call it; neither branches on `reversed` itself.
8. **Approvals queue membership is unchanged** — `SUBMITTED`, not-self, MANAGER or ADMIN. A reversed request's original is APPROVED, so it never enters the queue; TR1 changes only what the queue renders.
9. **No `SUM` of leave days is added.** The standing rule — every aggregate of leave days goes through one repository function that excludes reversal rows — is untouched by TR1, which adds no aggregate. It remains unenforced by a named function; see Open questions.
10. **Dependency direction is unchanged.** The web modules reach the API through `web-infrastructure-api` and nothing else. TR1 adds no edge to the dependency map.

### Conceptual table specifications (no DDL)

**No new table, no new column, no new index, no migration.** TR1 changes a read path, not a schema.

- **`leave_requests`** — unchanged shape: `id`, `employee_id`, `leave_type_code`, `start_date`, `end_date`, `requested_days`, `reason`, `status`, `approver_id`, `approval_comment`, `submitted_at`, `decided_at`, `cancelled_by`, `cancelled_at`, `reverses_request_id`. PK `id`; FKs to `employees.id`, `leave_types.code`, `employees.id`, `employees.id`, and `leave_requests.id` respectively. The existing `reverses_request_id` UNIQUE index is what the TR1 self-join resolves against and what the exclusion predicate tests — no new index is required. `employee_id` serves the join to `employees` and role-scoped list filtering; `(leave_type_code, start_date)` serves the type and date-range filters plus `ORDER BY start_date DESC`; `status` serves the status filter.
- **`employees`** — unchanged shape. Read only for `first_name` and `last_name`; the PK `id` is the join key, so no new index is required.

### Repository interfaces and implementations

- **`ILeaveRepository` / `PgLeaveRequestRepository`** — `create`, `findById`, `findByReversesRequestId` and `update` are unchanged. `findByQuery` keeps its name and its signature, and changes its return type to `LeaveRequestListItem[]`. It LEFT JOINs `leave_requests rev ON rev.reverses_request_id = lr.id`, LEFT JOINs `employees e ON e.id = lr.employee_id`, applies `WHERE lr.reverses_request_id IS NULL` beneath the existing filters, orders by `lr.start_date DESC`, then applies `LIMIT`/`OFFSET` — so pagination counts requests, not rows. It projects `employeeName` from the employee columns, `reversed` from the reversal row's existence, and `reversedAt` as an ISO string. Read-only: no transaction, no client forwarded. No `findByQueryExcludingReversals`-style sibling is introduced — a second read method would be a second place the exclusion can be forgotten.
- **`IEmployeeRepository` / `PgEmployeeRepository`** — unchanged. The name comes from the join, not a second round trip.
- **Flagged, not silently taken:** the leave repository reads `employees` directly rather than through `IEmployeeService`. Every other cross-module read in this codebase goes through the other module's service, so this is a real departure; the alternative (a batch name lookup plus a second projection type) splits one row read into two types and two round trips for a field the row must carry. The `leave -> employee` edge already exists, and the join is inside a repository, so the layering rules hold. The duplicated naming policy is recorded as an open question.

### Module boundaries

**No new module on either application root, and no new dependency edge.**

- **`leave`** (`src/modules/leave/`) owns `LeaveRequestListItem`, the reversal exclusion and the reversal/name projection in `findByQuery`, and `ILeaveService.list`'s return type. `leave.routes.ts` is untouched: the `GET /leaves` handler already returns whatever the service returns, so the new row shape reaches the wire without a route edit.
- **`employee`** (`src/modules/employee/`) owns the table and the name columns the projection reads. No employee code changes.
- **`shared-types`** — `LeaveRequestListItem` stays module-local in `leave`, not promoted, because one backend module consumes it.
- **`web-shared-types`** — owns the wire `LeaveRequestListItem`, imported by `web-leave`, `web-approvals` and `web-presentation-pages`.
- **`web-leave`** — owns `getLeaveStatusLabel`, added in `leave.status.ts` and re-exported from the module barrel, plus `ILeaveService.list`'s return type.
- **`web-approvals`** — owns `ApprovalsQueueItem`, now populated from the API row. Membership and decision delegation unchanged.
- **`web-presentation-pages`** — renders both pages through the one rule and renders `employeeName` in the queue. `ApprovalsPage`'s decided-row variant carries the name over from the pending item, because the post-decision `LeaveRequestView` has none.
- **`web-infrastructure-api`** — transport only: `getLeaves` changes return type. No new method, no new endpoint, no new path.

`web-presentation-pages` already declares `web-leave`, and `web-approvals` already declares `web-leave` and `web-shared-types`, so the display rule and the name add no edges.

### Cross-cutting contracts

- **Auth** — `request.user: { id, role: EmployeeRole }` from the existing JWT bearer preHandler; `resolveActor` unchanged. `GET /leaves` requires a valid token and keeps its existing role-scoped visibility in `LeaveService.list`. No new endpoint, role, claim or guard. The web root keeps its existing session contract, bearer attachment, 401-clearing, `RequireAuth` on `/leaves` and `RequireAuth` + `RequireApprover` on `/approvals`.
- **Error response** — `{ error, code }` via the existing `sendError`. For `GET /leaves`: 400 for a malformed query param, 401 for a missing or invalid actor. **403 is not produced** — visibility is a filter, not a rejection; **404 is not produced** — an empty result is 200 with `[]`; 409 is not produced (read-only). Success is 200 with `LeaveRequestListItem[]` ordered `start_date DESC`.
- **Transaction** — EMPTY. `GET /leaves` opens no transaction, forwards no `PoolClient`, and writes nothing; `findByQuery` retains its optional `client?` for signature uniformity, and no caller passes one. The existing unit-of-work contract is untouched and must not be extended to cover a read.

### Open questions

1. **`reversedAt` when a reversal row's `cancelled_at` is NULL.** TR1 defines `reversedAt` as the reversal row's `cancelled_at` and says it is `null` when the request is not reversed; `cancelled_at` is nullable and nothing forbids a reversal row with a NULL value, so the two can disagree. Existence-wins, non-null-required, or a NOT NULL constraint — the read path must not pick one by accident.
2. **What is the employee's "display name", and who owns it?** The reconciled design derives `first_name || ' ' || last_name` inside the leave repository's projection — the employee module's naming policy expressed in another module's SQL and relied on by the approvals UI. Keep it there, move it to an employee-owned helper, or store a `display_name` column.
3. **Does the one rule relabel an in-place `CANCELLED` request too?** TR1 only states what a reversed request displays. `reversed ? 'Cancelled' : status` leaves an in-place cancellation reading `CANCELLED` next to a reversed row reading `Cancelled`; `(reversed || status === CANCELLED) ? 'Cancelled' : status` relabels both. TR1 does not decide.
4. **Which repository function is the canonical aggregate entry point for leave-day sums?** The standing rule names one function that excludes reversal rows and forbids `SUM` elsewhere, but TR1 adds no aggregate and therefore names none — the rule has no enforcer and no home until it does.

### Recommended phases

1. **Backend: reversal-aware list row in the leave repository.** Add `LeaveRequestListItem` to `leave.model.ts`; change `findByQuery` and `ILeaveService.list` to return it — self-LEFT-JOIN on `reverses_request_id`, LEFT JOIN `employees`, `WHERE lr.reverses_request_id IS NULL`, projecting `reversed`, `reversedAt` and `employeeName`; export the type from the leave barrel; update the leave service unit test's fake repository. No route change is needed. This is the phase that makes the feature's core promise true.
2. **Web: wire type, transport and the one display rule.** Add `LeaveRequestListItem` to `web-shared-types`; change `IApiClient.getLeaves` / `ApiClient.getLeaves` and `ILeaveService.list` / `LeaveService.list` to return it; add `leave.status.ts` with `getLeaveStatusLabel(status, reversed)` and re-export it. Landing the rule before the pages means both pages consume one implementation rather than each growing its own.
3. **Web: approvals queue carries the employee name.** Widen `ApprovalsQueueItem.employeeName` to `string` and populate it from the API row instead of hard-coding `null`; update the approvals service test that currently asserts `null`. Membership and decision delegation unchanged.
4. **Web: both pages render through the one display rule.** `LeaveListPage` calls `getLeaveStatusLabel(request.status, request.reversed)`; `ApprovalsPage` renders `item.employeeName` instead of the truncated id, carries the name onto the decided row, uses the same rule, and drops the "employee names require an API change" note. Update both page tests, which assert the truncated id and the note today.