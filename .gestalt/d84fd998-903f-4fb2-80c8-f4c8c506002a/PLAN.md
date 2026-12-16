# PLAN.md

## Phase 1: Phase 1 — Backend reversal-aware list read (GET /leaves contract)

Ratify and complete the backend reversal-aware list read (approximately 5 files: 4 existing leave-module sources verified against the contract, 1 test file extended). The slice is already implemented in code — this phase verifies it field-by-field and fills the one coverage gap (route-level tests).

READ AND RATIFY (correct any drift in place, no redesign):
1. src/modules/leave/leave.model.ts — `LeaveRequestListItem` must be exactly the canonical 18-field shape: id, employeeId, employeeName (string | null), leaveTypeCode, startDate, endDate, requestedDays, reason, status (the STORED LeaveStatus), approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId (always null on list rows), reversed (boolean), reversedAt (string | null). Module-local to leave — never promoted to src/shared/types/.
2. src/modules/leave/leave.repository.ts — `ILeaveRepository.findByQuery` is the ONE list row read: excludes reversal rows (`lr.reverses_request_id IS NULL`), LEFT JOINs `leave_requests rev ON rev.reverses_request_id = lr.id` to derive `reversed` (rev.id non-null) and `reversedAt` (the REVERSAL row's cancelled_at as ISO-8601 UTC, null when not reversed); the `?status=` filter matches the STORED `lr.status`; ORDER BY `lr.start_date DESC`; LIMIT/OFFSET count requests, not rows-including-reversals. No SUM of leave days anywhere — the reversal exclusion lives only here.
3. src/modules/leave/leave.service.ts — `ILeaveService.list(actor, params)`: role-scoped visibility (EMPLOYEE self, MANAGER self + direct reports one level, ADMIN all) then employeeName enrichment via `IEmployeeService.getEmployeeNamesByIds` over the DISTINCT employeeIds of the returned rows; unresolved id maps to null; read-only, opens no transaction, forwards no PoolClient.
4. src/modules/leave/leave.routes.ts — GET /leaves handler is resolveActor + parseQuery only: no business logic, no SQL, no role branch. getById, getHistory and the cancel/reversal write path are UNCHANGED (GP-008 immutability).

WRITE — extend tests/unit/modules/leave/leave.routes.test.ts with route-level Jest coverage: (a) GET /leaves returns ONE row per request — a cancelled-after-approval request appears exactly once with reversed: true, reversedAt as an ISO-8601 UTC string, employeeName present, and its STORED status still APPROVED; (b) `?status=CANCELLED` matches only the stored value (a reversed request is returned by `?status=APPROVED`); (c) the reversal row is still reachable via GET /leaves/:id/history (200 with the CANCEL entry whose entityId is the ORIGINAL request id); (d) an empty list is 200 []. Also read tests/unit/modules/leave/leave.service.test.ts and confirm its existing service-level coverage ('returns one row per request with the reversal projection on the original') still passes unchanged.

This phase depends on existing files only: src/shared/types/index.ts (LeaveStatus, LeaveTypeCode, LeaveRequestQueryParams, requestedDays), src/shared/errors/index.ts, src/shared/db/connection.ts.

## Phase 2: Phase 2 — Employee batched display-name lookup (findNamesByIds)

Add the batched display-name lookup that replaces the N+1 findById loop in EmployeeService.getEmployeeNamesByIds (approximately 4 files: 2 repository files, 1 service file, 1 test file).

This phase depends on Phase 1 — read src/modules/leave/leave.service.ts first: its `list()` enrichment is the consumer of `IEmployeeService.getEmployeeNamesByIds`, and tests/unit/modules/leave/leave.service.test.ts pins the signature the leave module's fake already implements (`getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`). Read both before generating any code that touches the signature.

WRITE:
1. src/modules/employee/employee.repository.interface.ts — extend `IEmployeeRepository` with `findNamesByIds(ids: string[], client?: PoolClient): Promise<Array<{ id: string; firstName: string; lastName: string }>>` (NEW this feature). Keep the optional trailing PoolClient convention so the read can join a caller's transaction if one ever exists.
2. src/modules/employee/employee.repository.ts — implement `PgEmployeeRepository.findNamesByIds`: ONE batched `SELECT id, first_name, last_name FROM employees WHERE id = ANY($1)` served by the employees PRIMARY KEY; short-circuits to an empty array on an empty ids array (no query); ids matching no employee are simply absent from the result. Project ONLY { id, firstName, lastName } — passwordHash and every other column stay out (GP-004). Reuse the existing `db(client?)` accessor; do not open a transaction.
3. src/modules/employee/employee.service.ts — swap the current N+1 `findById` loop inside `getEmployeeNamesByIds` for the batched repository read. The SERVICE, not the repository, composes the display name: `firstName + ' ' + lastName` (the one display-name policy, signature unchanged). An id the repository did not resolve is simply absent from the returned Map — the leave module maps that to null.
4. tests/unit/modules/employee.service.test.ts — the existing `FakeEmployeeRepository` implements `IEmployeeRepository`, so it MUST gain `findNamesByIds` or the strict TypeScript build breaks. Add Jest coverage: (a) names resolve for existing ids in one batched call; (b) unknown ids are absent from the Map (no error); (c) an empty ids array short-circuits without touching the repository; (d) the composed name is exactly `firstName + ' ' + lastName`.

Do NOT touch the leave module in this phase — src/modules/leave/leave.service.ts already consumes the interface method by its unchanged signature.

## Phase 3: Phase 3 — Web wire contract, the one display rule, approvals name

Ratify the web wire contract and the ONE display rule, and verify the approvals queue copies the employee name (approximately 4 files: 1 shared-types file, 1 web-leave display file, 1 web-approvals service file, 1 web-approvals test file).

This phase depends on Phase 1 — the backend wire shape these types mirror is defined by src/modules/leave/leave.model.ts (`LeaveRequestListItem`) — and on Phase 2 — employeeName is resolved server-side in ONE batched lookup (src/modules/employee/employee.repository.ts). Read both before generating.

WRITE (verify each against the contract; correct any drift in place):
1. web/src/shared/types/index.ts — `LeaveRequestListItem extends LeaveRequestView` must add exactly `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null`, and nothing else. `LeaveRequestView` is UNCHANGED: it keeps `reversesRequestId` (GP-008 wire honesty) and the STORED status; the reversed -> CANCELLED relabel is a client display projection, never applied to the stored status. Placed in shared-types because web-leave, web-approvals and web-presentation-pages all import it.
2. web/src/modules/leave/leave.display.ts — `displayLeaveStatus(status, reversed)` is the ONE display rule: `reversed ? LeaveStatus.CANCELLED : status`. It projects onto the raw LeaveStatus enum, relabels nothing, introduces no new value. Verify it is exported from the module barrel web/src/modules/leave/index.ts so LeaveListPage and ApprovalsPage share it (no second copy, same discipline as getAvailableLeaveActions) — if the barrel export is missing, add it.
3. web/src/modules/leave/leave.service.ts — `ILeaveService.list()` stays a transport-only read through web-infrastructure-api (`apiClient.getLeaves`), returning `LeaveRequestListItem` rows verbatim; NO client-side reversal inference. web/src/infrastructure/api/api-client.ts already types getLeaves as `Promise<LeaveRequestListItem[]>` — no change expected.
4. web/src/modules/approvals/approvals.service.ts — `ApprovalsQueueItem` is exactly { requestId, employeeId, employeeName, reversed, leaveTypeCode, startDate, endDate, status }; `IApprovalsService.getQueue()` keeps its membership (status SUBMITTED and employeeId !== viewer.id from employeeService.getMe()) and copies employeeName and reversed from the `LeaveRequestListItem` row instead of leaving the name null; `IApprovalsService.decide(requestId, action)` delegates verbatim to web-leave approve/reject — it reaches the API only through web-leave, never web-infrastructure-api directly.
5. web/src/modules/approvals/approvals.service.test.ts — verify/extend Vitest coverage: the name and the reversal flag are copied from the source row; a null employeeName is preserved as null; queue membership is unchanged (SUBMITTED + not-self).

Vitest is the web test runner (owner decision, 2026-11-20) — no Jest in web/.

## Phase 4: Phase 4 — Pages render one row per request with names

Ratify the two row-rendering surfaces so a cancelled-after-approval request appears exactly once, shown as Cancelled, and the approvals queue shows names rather than truncated ids (approximately 4 files: 2 page components, 2 Vitest test files).

This phase depends on Phase 3 — read web/src/shared/types/index.ts (`LeaveRequestListItem`) and web/src/modules/leave/leave.display.ts plus its barrel export web/src/modules/leave/index.ts (`displayLeaveStatus`, the ONE display rule) before generating. Do not re-declare or second-copy the display rule.

WRITE (verify each against the contract; correct any drift in place):
1. web/src/presentation/pages/LeaveListPage.tsx — renders ONE row per request from `ILeaveService.list()`; the status cell is `displayLeaveStatus(view.status, view.reversed)`, so a cancelled-after-approval request appears exactly once, shown as Cancelled. No page-level reversal filtering and no local status relabeling — the page consumes the one display rule from web-leave.
2. web/src/presentation/pages/LeaveListPage.test.tsx — verify/extend Vitest coverage: a reversed row (reversed: true, stored status APPROVED) renders exactly one row displaying CANCELLED; a non-reversed row renders its stored status; the list makes no extra request-filtering call.
3. web/src/presentation/pages/ApprovalsPage.tsx — queue rows render `employeeName` (the truncated `employeeId` appears ONLY as the fallback when the name is null) and `displayLeaveStatus(item.status, item.reversed)`; the post-decision row keeps the name the pending row displayed. No page-level reversal filtering and no local relabeling.
4. web/src/presentation/pages/ApprovalsPage.test.tsx — verify/extend Vitest coverage: a queue row with a resolved name renders the name and not the truncated id; a null employeeName falls back to the truncated employeeId; a reversed pending row renders CANCELLED via the shared display rule.

Out of scope: the dashboard (it renders leave BALANCES, not requests), LeaveDetailPage (the single-request read is unchanged and keeps the row's own status), and any change to web-approvals or web-leave services — those were ratified in Phase 3.
