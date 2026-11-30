<!-- gestalt:architecture feature=1b37ebdc-09b8-4e2e-895a-f33dee6d755a START -->

## TR1 — reversal-aware leave list with employee names

`GET /leaves` returned a cancelled-after-approval request as TWO rows — the original
`APPROVED` row and its `CANCELLED` reversal row, paired by `reversesRequestId` — so the leave
list rendered the same request twice, and no page filtered them. TR1 moves the read path to
one row per request and, in the same feature, makes the approvals queue show a name instead
of a truncated id.

Nothing about the lifecycle moves. The reversal row stays in `leave_requests`, stays in the
audit trail, and is still the reason GP-008 holds: the original's own `status` is never
rewritten. TR1 is a read-path and presentation change — it adds no transition, no terminal
state, and no write.

### Domain entities and lifecycle states

No lifecycle state is added, removed or changed by this feature, and every state the domain
design introduced is already reflected in this document.

- **`LeaveRequest`** — `DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED`, unchanged. A
  reversed request's original row stays in **APPROVED**; TR1 never writes to it.
- **`LeaveRequestReversal`** — `CANCELLED`, unchanged. It is a domain ROLE of `LeaveRequest`
  (a `leave_requests` row whose `reversesRequestId` is non-null), not a table and not a
  second entity. TR1 reads its **existence** and its `cancelledAt`; it never transitions it.
- **`ApprovalsQueueItem`** — `AWAITING_DECISION → RESOLVED`, unchanged. Membership is still
  `SUBMITTED` + not-self, so a reversed request never enters the queue.
- **`LeaveRequestListItem`** (new) — no lifecycle; a read-only projection that carries the
  request's own state.
- **`LeaveStatusDisplay`** (new) — no lifecycle; a pure function of `(status, reversed)`.

**Display states — new, and deliberately NOT lifecycle states.** TR1 introduces exactly one
derived display state, and it is not a lifecycle state because nothing transitions into it
and nothing is persisted:

- `LeaveStatusDisplay.displayedStatus` is the row's own `status`, **except** that a row with
  `reversed === true` displays as `CANCELLED`. The displayed value is a raw `LeaveStatus`
  enum member, rendered exactly as every other status renders today.
- It is computed per render by `displayLeaveStatus(status, reversed)` and is never stored,
  cached, or sent back to the API.
- A request cancelled in place is unaffected: its stored status is already `CANCELLED` and
  `reversed` is `false`, so the rule returns `CANCELLED` unchanged.
- No status is relabelled. Human-readable status labels are a separate change, not this
  feature's.

**`LeaveRequestListItem` is the canonical name in BOTH application roots.** The backend
declares it in `src/modules/leave/leave.model.ts` as
`LeaveRequest & { reversed: boolean; reversedAt: string | null; employeeName: string | null }`;
the web root declares it in `web/src/shared/types/index.ts` as
`LeaveRequestView & { reversed: boolean; reversedAt: string | null; employeeName: string | null }`.
One name, one wire shape, two roots — the same convention that lets both roots have a `leave`
module. `LeaveRequestView` itself is **not** widened: it remains the shape of `GET /leaves/:id`
and of every mutation response, none of which carry the three new fields. The list path uses
`LeaveRequestListItem` instead, so the single-read shape is not made to lie.

**`reversed` / `reversedAt` semantics (binding).**

- `reversed` is `true` iff a reversal row exists for the request — i.e. iff some
  `leave_requests` row has `reverses_request_id` equal to this row's `id`. It is derived from
  the reversal row's **existence**, never from a timestamp.
- `reversedAt` is that reversal row's `cancelled_at`, serialized as an ISO-8601 UTC string
  (`Date.prototype.toISOString()`, e.g. `2026-01-14T09:31:07.412Z`). It **may be `null` even
  when `reversed` is `true`**, and it is `null` when the request is not reversed. A client
  must therefore branch on `reversed`, never on `reversedAt`.
- `reversedAt` is a **string** on the wire, unlike every sibling date field on
  `LeaveRequestView`, which the web client parses into a `Date`. This is deliberate and is the
  feature's stated contract; no page renders it, so no formatting rule is attached to it.

**`LeaveStatusDisplay` — the ONE display rule (binding).**
`displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus` returns
`LeaveStatus.CANCELLED` when `reversed` is `true`, otherwise `status` unchanged. It is
declared once in `web/src/modules/leave/leave.display.ts` and re-exported from
`web/src/modules/leave/index.ts`. It is pure: it relabels nothing, mutates nothing, and
produces a raw `LeaveStatus` enum member. `web-leave` owns it because it is a leave policy;
`web-presentation-pages` already imports `web-leave`, so no edge is added.

**`Employee` display-name policy (binding).** The display name is `firstName + ' ' + lastName`,
derived only by `IEmployeeService.getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`
in the `employee` module. The leave module never composes a name, and the leave repository's
SQL never joins `employees`.

### Business rules (binding)

1. **One row per request.** `GET /leaves` returns exactly one row per leave request. Reversal
   rows — `leave_requests` rows whose `reverses_request_id` is non-null — are EXCLUDED. The
   exclusion lives in the repository's row read (`PgLeaveRequestRepository.findByQuery`),
   expressed as `WHERE lr.reverses_request_id IS NULL`. It is not a client-side filter and not
   a service-side filter.
2. **The original carries the reversal.** A reversed request appears once, as its ORIGINAL
   row, with `reversed: true` and `reversedAt` = the reversal row's `cancelled_at` as an
   ISO-8601 UTC string. The original's own `status` is unchanged (GP-008): still `APPROVED` on
   the wire.
3. **`reversed` is existence, `reversedAt` is a timestamp.** No consumer may infer `reversed`
   from `reversedAt`.
4. **`GET /leaves/:id` is UNCHANGED.** It returns the plain `LeaveRequest` — no `reversed`, no
   `reversedAt`, no `employeeName`. A reversed request's detail read still reports the
   original's `APPROVED` status and `reversesRequestId: null`. This list/detail asymmetry is
   intended and out of scope; `LeaveDetailPage` is not touched.
5. **The audit trail is UNCHANGED.** The reversal row stays in the database and in the trail.
   `GET /leaves/:id/history` for the ORIGINAL id still returns the CANCEL entry; for the
   reversal id it still returns an empty trail.
6. **One display rule, one home.** `LeaveListPage` and `ApprovalsPage` both call
   `displayLeaveStatus`; neither carries a copy. It returns a raw enum member, rendered exactly
   the way every other status renders today.
7. **No status is relabelled.** A request cancelled in place is unchanged.
8. **The approvals queue keeps its membership.** `SUBMITTED` + not-self. A reversed request's
   original is `APPROVED`, so it never enters the queue; the queue's `reversed` flag is
   therefore always `false` today, and it exists so the single display rule applies to queue
   rows without a hardcoded literal in the page.
9. **The display name travels with the row.** `GET /leaves` rows carry
   `employeeName: string | null`, the requester's display name, derived ONLY by
   `IEmployeeService.getEmployeeNamesByIds(ids)`, which the leave service calls once per list
   read over the distinct `employeeId`s of the returned rows. The leave repository's SQL does
   NOT join `employees`. An id the employee module cannot resolve is absent from the returned
   map and yields `employeeName: null`.
10. **The display name is `firstName + ' ' + lastName`.** The naming policy lives in the
    employee module. No other module composes a name, and no client fetches a name per row.
11. **No `SUM` of leave days is added by this feature.** The reversal exclusion lives in the
    repository's row read. The standing constraint — **every aggregate of leave days goes
    through ONE repository function that excludes reversal rows, and there is no `SUM` of leave
    days anywhere else** — remains binding. That function is deliberately left UNNAMED; the
    first feature that needs a leave-day aggregate adds it to `ILeaveRepository` and records
    it here. TR1 adds none, and no `SUM` of leave days exists anywhere today.
12. **Dependency direction is unchanged.** The web modules reach the API through
    `web-infrastructure-api` and nothing else.
13. **Read paths open no transaction.** `LeaveService.list` and `LeaveService.getById` forward
    no `PoolClient` and call no `uow.withTransaction`. The new `getEmployeeNamesByIds` call is
    a read and joins no transaction.
14. **Pagination counts requests.** The reversal self-join is 1:1 (the UNIQUE index on
    `reverses_request_id` guarantees at most one reversal per original), so `LIMIT`/`OFFSET` on
    `findByQuery` still count requests, not joined rows. A reversed request now occupies one
    page slot instead of two.
15. **The `status` filter matches the STORED column.** `?status=CANCELLED` returns only
    in-place cancellations; a reversed request is returned by `?status=APPROVED`. This follows
    from rule 1 and is flagged as an open question below.

### Conceptual table specifications

**No new table, no new column, no new index, no migration.** TR1 changes only the SQL a
repository issues against tables that already exist. No DDL appears here; the code agent
generates migrations from these specs.

**`leave_requests`** — the table the reversal-aware list read queries. Fields: `id`,
`employee_id`, `leave_type_code`, `start_date`, `end_date`, `requested_days`, `reason`,
`status`, `approver_id`, `approval_comment`, `submitted_at`, `decided_at`, `cancelled_by`,
`cancelled_at`, `reverses_request_id`. PK `id`. FKs: `employee_id -> employees.id`,
`leave_type_code -> leave_types.code`, `approver_id -> employees.id`,
`cancelled_by -> employees.id`, `reverses_request_id -> leave_requests.id`.

Index rationale, as it bears on TR1:

- `reverses_request_id` (UNIQUE, nullable) — **load-bearing for TR1 in three ways.** (a) It is
  the DB backstop for exactly-once balance release. (b) It is the join key of the new self-join
  `LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id`, and because it is UNIQUE
  the join is at most 1:1, so `LIMIT`/`OFFSET` still count REQUESTS rather than joined rows.
  (c) It is the column the new exclusion predicate `WHERE lr.reverses_request_id IS NULL`
  reads, so the exclusion is an index-served predicate rather than a scan.
- `employee_id, status` — role-scoped list queries (EMPLOYEE self, MANAGER self + direct
  reports, ADMIN all) and the `status` filter.
- `leave_type_code, start_date` — the type filter, the inclusive date-range filter, and the
  `ORDER BY start_date DESC` the list read performs.
- `status` — status-filtered lists and the existing-reversal scan.
- `employee_id` — FK lookups and per-employee history.
- `id` (PK) — the `findById` lookup `GET /leaves/:id` and the cancel path use, and the join
  target of the reversal self-join.

**`employees`** — read by `IEmployeeService.getEmployeeNamesByIds` to derive the display name.
Fields: `id`, `employee_number`, `first_name`, `last_name`, `email`, `password_hash`, `role`,
`manager_id`, `department`, `hire_date`, `termination_date`, `employment_status`. PK `id`.
FK `manager_id -> employees.id`.

Index rationale: `id` (PK) is the ONLY access path TR1 adds — the helper resolves each
requested id through the existing `IEmployeeRepository.findById`, so **no new index and no new
column is required**. `email` (unique) and `employee_number` (unique) serve login and seed
idempotency; `manager_id` serves direct-report lookups for MANAGER-scoped leave visibility.
The leave repository's SQL does NOT join this table.

**Deliberate non-decision, recorded:** the leave-day aggregate function the owner ruled must
exist is **left unnamed and is NOT added by TR1**.

### Repository interfaces and implementations

**`ILeaveRepository` → `PgLeaveRequestRepository`** (PostgreSQL via the shared `pg` Pool from
`src/shared/db/connection.ts`; declared inline in `src/modules/leave/leave.repository.ts`,
re-exported from `src/modules/leave/index.ts`). **No method is added, renamed, or removed.**
One method changes its return type and its SQL:

- `findByQuery(params: LeaveRequestQueryParams, client?: PoolClient): Promise<LeaveRequestListItem[]>`
  — **CHANGED.** Still the single row read for `GET /leaves`, still takes the optional trailing
  `PoolClient` and falls back to the shared pool, still opens no transaction. Three changes:
  1. **Exclusion.** The WHERE clause always includes `lr.reverses_request_id IS NULL`, so
     reversal rows never appear in the list. This is the ONE place the reversal exclusion
     lives — not in the service, not in the route, not in the client.
  2. **Reversal awareness.** A `LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id`
     selects `rev.id` and `rev.cancelled_at`. The row mapper sets `reversed = rev.id !== null`
     (existence, never a timestamp) and
     `reversedAt = rev.cancelled_at ? rev.cancelled_at.toISOString() : null` (ISO-8601 UTC,
     nullable even when `reversed` is true).
  3. **Alias qualification.** Every column in the SELECT list, the WHERE conditions and the
     `ORDER BY start_date DESC` is qualified with the `lr` alias, because the self-join makes
     bare column names ambiguous. The existing dynamic condition builder keeps its shape; only
     the column references change.
  The existing filters (`status`, `leaveTypeCode`, the four inclusive date-range bounds,
  `employeeIds`) and `limit`/`offset` are otherwise unchanged.
- `create`, `findById`, `findByReversesRequestId`, `update` — **UNCHANGED.** `findById`
  deliberately does NOT exclude reversal rows: `GET /leaves/:id` is unchanged, and the cancel
  path must still find the original by id.

**`IEmployeeRepository` → `PgEmployeeRepository`** — **UNCHANGED, no method added.**
`getEmployeeNamesByIds` resolves each requested id through the EXISTING `findById(id, client?)`,
so no batched `findByIds` is introduced and no fifth test fake breaks. The trade-off is one
`findById` per distinct employee id per list read; it is accepted deliberately, because the
feature scopes the interface change to exactly the four `IEmployeeService` fakes it names and a
new repository method would have forced a fifth. A batched read is a candidate for a later
feature, not this one.

**`IEmployeeService` → `EmployeeService`** — gains ONE method:

- `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>` — **NEW.** The employee
  module's display-name policy and its only home. Deduplicates `ids`, resolves each through
  `this.repository.findById`, and returns a `Map` from employee id to
  `firstName + ' ' + lastName`. An id that resolves to `null` is simply ABSENT from the map —
  the helper never throws for an unknown id, because a missing name is a normal outcome for a
  list row, not an error. An empty `ids` array returns an empty `Map` without touching the
  repository. Read-only: no transaction, no client, no writes.

**`ILeaveService` → `LeaveService`** — one method changes its return type and its body:

- `list(actor: LeaveActor, params: LeaveRequestQueryParams): Promise<LeaveRequestListItem[]>` —
  **CHANGED.** The role-scoped query construction is UNCHANGED (EMPLOYEE → own id; MANAGER →
  own id plus direct reports; ADMIN → no filter). After `repository.findByQuery(query)` returns
  the reversal-aware rows, the service collects the DISTINCT `employeeId`s, calls
  `this.employeeService.getEmployeeNamesByIds(ids)` ONCE, and returns each row with
  `employeeName: names.get(row.employeeId) ?? null`. Read-only: no `uow.withTransaction`, no
  `PoolClient` forwarded, no writes. The service does NOT filter reversal rows (the repository
  does) and does NOT compose a name (the employee module does).
- `create`, `submit`, `approve`, `reject`, `cancel`, `getById`, `getHistory` — **UNCHANGED.**

**`leaveRoutes`** — **UNCHANGED.** The `GET /leaves` handler already sends the service result
verbatim, so the new row shape crosses the wire with no route edit. `resolveActor` and
`sendError` are untouched.

**Web root — no repository.** `web-infrastructure-api`'s `IApiClient.getLeaves()` changes its
return type to `Promise<LeaveRequestListItem[]>`; it remains the ONLY transport to the API and
gains no new method.

### Module boundaries

**Backend (`src/`).**

- **`leave`** owns `LeaveRequestListItem` (declared in `leave.model.ts`), the reversal
  exclusion and the reversal self-join in `PgLeaveRequestRepository.findByQuery`, the
  `employeeName` attachment in `LeaveService.list`, and the `GET /leaves` route. It does NOT
  own the display name (`employee` does) and does NOT own the display rule (`web-leave` does).
- **`employee`** owns the display-name policy: `IEmployeeService.getEmployeeNamesByIds` /
  `EmployeeService.getEmployeeNamesByIds`, and the `firstName + ' ' + lastName` composition. It
  is the ONLY module that composes a name.
- **`shared-types`** — UNCHANGED. `LeaveRequestListItem` is NOT promoted here: it is consumed
  by exactly one backend module (`leave`), so per the placement rule it stays module-local and
  is re-exported from `src/modules/leave/index.ts`.
- **`shared-db`**, **`shared-errors`**, **`shared-auth`**, **`shared-date`**, **`audit`**,
  **`balance`**, **`notification`**, **`policy`**, **`validation`**, **`leave-type`**,
  **`auth`**, **`uptime`**, **`status`**, **`shared-config`** — all UNCHANGED and untouched by
  TR1.
- **No controller layer.** `leave.routes.ts` calls the service directly and is unchanged by
  TR1.

**Web (`web/src/`).**

- **`web-shared-types`** owns `LeaveRequestListItem` — the same canonical name the backend
  uses. `LeaveRequestView` itself is UNCHANGED, so the single-read and mutation shapes are not
  made to claim fields they never carry.
- **`web-infrastructure-api`** owns the transport: `IApiClient.getLeaves(): Promise<LeaveRequestListItem[]>`.
  It remains the ONLY way any web module reaches the API.
- **`web-leave`** owns `displayLeaveStatus` — the ONE display rule — in the new file
  `leave.display.ts`, re-exported from `index.ts`. It also owns
  `ILeaveService.list(): Promise<LeaveRequestListItem[]>`. It does NOT own the display name and
  does NOT filter reversal rows.
- **`web-approvals`** owns `ApprovalsQueueItem` (now carrying `reversed` and a populated
  `employeeName`) and the queue membership rule, which is UNCHANGED.
- **`web-presentation-pages`** owns `LeaveListPage` and `ApprovalsPage`. Both CALL
  `displayLeaveStatus`; neither carries a copy of it. `ApprovalsPage` renders the employee
  display name in place of `employeeId.slice(0, 8)`. `LeaveDetailPage` is deliberately NOT
  touched.
- **`web-presentation-components`**, **`web-presentation-guards`**, **`web-auth`**,
  **`web-employee`**, **`web-shared-date`** — UNCHANGED.

**Dependency direction is unchanged, and the map gains no edge.** `web-presentation-pages ->
web-leave` already exists (the guards already import `canApproveLeave` from it), and
`leave -> employee` already exists. TR1's new call and the new display rule both run along
edges the map already declares; no module is added, and no allow-list changes.

### Cross-cutting contracts

**Auth.** `request.user: { id: string; role: EmployeeRole }` where
`EmployeeRole = 'EMPLOYEE' | 'MANAGER' | 'ADMIN'`. Identity and role come from a JWT bearer
token verified by the existing `registerAuth` preHandler (`src/shared/auth/index.ts`), which
populates `request.user` from `payload.sub` and `payload.role`; only `/auth/login`, `/uptime`,
`/ready` and `/health` are in `PUBLIC_PATHS`, so `GET /leaves` requires a valid token. The
route-level `resolveActor` helper (reused unchanged from `leave.routes.ts`) enforces id
presence plus `EmployeeRole` membership at the API boundary. RBAC is NOT enforced inline in the
route and no role guard is added: `GET /leaves` keeps its existing authorization — the
service's role-scoped query construction. TR1 adds no endpoint, no role, no claim, and no
change to the identity shape. The new `employeeName` field is the requester's display name on
a row the caller is already permitted to see, so it widens no visibility. `EmployeeRole`
remains an owned decision of `leave` and `web-leave` — no other module branches on it.

**Error response.** Errors return `{ error: string; code: string }` via the existing
`sendError` helper (`AppError` → its `statusCode` + `code`; any other throw → 500
`{ error: 'Internal Server Error' }`). For `GET /leaves`: validation failure → 400
(`ValidationError`, code `VALIDATION`) for a malformed `status`, `leaveTypeCode`, date bound,
`limit` or `offset`; authentication failure → 401 (`UnauthorizedError`, code `UNAUTHORIZED`);
403 (`FORBIDDEN`) is NOT produced — the role scoping narrows the result set rather than
rejecting the caller; 404 is NOT produced (an empty list is 200 with `[]`); 409 is NOT produced
(read-only). Success: 200 with an array of `LeaveRequestListItem`, one element per request,
ordered `startDate` DESC, each carrying `reversed`, `reversedAt` and `employeeName`. TR1 adds
no status code and changes no existing one. `GET /leaves/:id` and `GET /leaves/:id/history`
keep their existing responses byte-for-byte, including the rule that a caller who may not see a
request receives the SAME 404 (`NotFoundError`, code `NOT_FOUND`, byte-identical body) as a
caller asking for a request that does not exist — never 403, never an empty trail.

**Transaction / unit of work.** **EMPTY — TR1 is read-only.** It adds no write, no multi-step
atomic operation, and no unit of work. `LeaveService.list` opens no transaction and forwards no
`PoolClient`; `PgLeaveRequestRepository.findByQuery` takes its optional trailing `client?` and
falls back to the shared pool exactly as before; `IEmployeeService.getEmployeeNamesByIds` is a
read and joins no transaction. The existing contract — service-owned
`IUnitOfWork.withTransaction`, repositories accepting an optional trailing `PoolClient`
defaulting to the shared pool, `BEGIN`/`COMMIT`/`ROLLBACK` only in `PgUnitOfWork` — is
untouched, and the GP-008 cancellation path that relies on it is not modified by this feature.

### Open questions

Three questions are carried forward. Each is a foundational semantics the feature text does not
settle, and each is relied on by more than one place — so none is silently decided here.

1. **What does the `status` query filter on `GET /leaves` mean for a reversed request — the
   STORED status or the DISPLAYED status?** TR1 excludes reversal rows from `findByQuery` and
   applies the CANCELLED display rule client-side, so `?status=CANCELLED` now returns only
   in-place cancellations, while a reversed request (stored APPROVED, displayed CANCELLED) is
   returned only by `?status=APPROVED`. The feature text never states which semantics the
   filter carries, and the two answers differ for every reversed request.
   - *Impact:* any client that filters the leave list by status — and any future server-side
     consumer of `LeaveRequestQueryParams.status` — gets a different row set depending on the
     answer. If the filter is meant to match what the user sees, the repository must translate
     `status=CANCELLED` into
     `(status = 'CANCELLED' AND reverses_request_id IS NULL) OR (status = 'APPROVED' AND a reversal row exists)`,
     which is a second, reversal-aware read path in the same repository function. If it is
     meant to match the stored column, the current behaviour stands and the divergence must be
     documented for clients.
   - *Candidate options:* (a) stored status — `?status=CANCELLED` returns only in-place
     cancellations (current behaviour of the reconciled design); (b) displayed status —
     `?status=CANCELLED` also returns reversed requests; (c) drop the `status` filter from the
     list contract entirely and filter client-side.

2. **What does the approvals queue render in the employee cell when `employeeName` is `null`?**
   `employeeName` is nullable by contract (the employee lookup may miss, and
   `getEmployeeNamesByIds` omits ids it cannot resolve), but the feature only says the queue
   "shows employee names rather than truncated ids" and never states the degraded path.
   - *Impact:* the approvals queue is the surface a manager uses to decide; an empty employee
     cell makes a row unattributable. The reconciled design's interim choice is to fall back to
     today's `employeeId.slice(0, 8)` monospace rendering when the name is absent, so the page
     never renders a blank cell — but that choice is the reconciliation's, not the feature's,
     and it must be confirmed or replaced.
   - *Candidate options:* (a) fall back to the truncated `employeeId`; (b) render an explicit
     placeholder such as "Unknown employee"; (c) treat a null name as an error state for the
     row.

3. **After a decision, the approvals queue row is replaced by the `LeaveRequestView` returned
   by `POST /leaves/:id/approve|reject` — and that view carries no `employeeName`, because TR1
   adds the name only to the `GET /leaves` list row. How should the employee cell render once
   the row has been decided?**
   - *Impact:* the feature's done-when criterion is "the approvals queue shows employee names
     rather than truncated ids", but on the decision path the name is dropped the moment the
     row flips to `decided`, so the same row shows a name before the click and a truncated id
     after it. Resolving this either keeps the pending item's `employeeName` when the row is
     replaced (a presentation-only change, no API change), or extends the mutation responses
     with the name (an API change the feature did not authorise).
   - *Candidate options:* (a) presentation-only — `ApprovalsPage` carries the pending item's
     `employeeName` onto the decided row when it replaces it; (b) API change — add
     `employeeName` to the approve/reject responses as well as the list row; (c) accept the
     fallback — the decided row renders the truncated id (or the null-name fallback from
     question 2).

### Recommended phases

Five phases, ordered so the compile gate stays green at every boundary.

1. **Employee display-name capability (backend).** `src/modules/employee/employee.service.interface.ts`
   gains `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`;
   `employee.service.ts` implements it over the EXISTING `IEmployeeRepository.findById` (no new
   repository method, so no fifth fake breaks); the four `IEmployeeService` fakes in
   `tests/unit/modules/auth/auth.service.test.ts`,
   `tests/unit/modules/employee/employee.routes.test.ts`,
   `tests/unit/modules/balance/balance.service.test.ts` and
   `tests/unit/modules/leave/leave.service.test.ts` each gain the minimal type-satisfying
   member and nothing else. The interface member and the four fakes MUST land together — a
   required interface member with no implementation fails the build. 6 files, deliberately
   above the 5-file planner cap for that reason.

2. **Reversal-aware `GET /leaves` read (backend).** `leave.model.ts` declares
   `LeaveRequestListItem`; `leave.repository.ts` changes `findByQuery` (exclusion, self-join,
   alias qualification, mapper); `leave.service.ts` changes `list()` to attach `employeeName`
   over the distinct employee ids — read path, no transaction, no client; `leave/index.ts`
   exports the new type; `tests/unit/modules/leave/leave.service.test.ts` updates the fake's
   `findByQuery` return type and adds list tests. `leave.routes.ts` is UNCHANGED: the handler
   already sends the service result verbatim. No `SUM` of leave days is added anywhere. 5 files.

3. **Web wire contract and the one display rule.** `web/src/shared/types/index.ts` adds
   `LeaveRequestListItem`; `api-client.ts` and `leave.service.ts` change `getLeaves`/`list` to
   return it; `leave.display.ts` is NEW and holds `displayLeaveStatus`; `leave/index.ts`
   re-exports it; `leave.service.test.ts` and `approvals.service.test.ts` fixtures become
   `LeaveRequestListItem`. 7 files: the list return type is a single atomic change across every
   web consumer, so the two test files that build list fixtures cannot be deferred without
   leaving the web typecheck red. No new dependency edge.

4. **Approvals queue carries the name and the reversal flag.** `approvals.service.ts` gains
   `reversed` on `ApprovalsQueueItem`, populates `employeeName` from the row instead of
   hardcoded `null`, and corrects the stale doc comment claiming the API exposes no name;
   `approvals.service.test.ts`, `ApprovalsPage.tsx` (render the name, render
   `displayLeaveStatus` for both pending and decided rows, delete the "employee names require an
   API change" note) and `ApprovalsPage.test.tsx`. 4 files.

5. **Leave list page renders the display status.** `LeaveListPage.tsx` renders
   `displayLeaveStatus(request.status, request.reversed)` in place of `request.status`;
   `LeaveListPage.test.tsx` covers a reversed row rendering `CANCELLED` and a non-reversed row
   rendering its own status unchanged. 2 files. `LeaveDetailPage` is deliberately NOT touched:
   `GET /leaves/:id` is unchanged, so the detail page keeps showing the original's own
   `APPROVED` status.

<!-- gestalt:architecture feature=1b37ebdc-09b8-4e2e-895a-f33dee6d755a END -->