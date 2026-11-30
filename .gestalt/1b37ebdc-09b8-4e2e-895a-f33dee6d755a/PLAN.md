# PLAN.md

## Phase 1: Phase 1 — Employee display-name capability (backend)

Add the employee-owned display-name policy that the leave service will call in Phase 2.

1) src/modules/employee/employee.service.interface.ts — add exactly ONE member to `IEmployeeService`: `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`. The display name is `firstName + ' ' + lastName`, composed ONLY here (the employee module owns the naming policy).

2) src/modules/employee/employee.service.ts — implement `getEmployeeNamesByIds` over the EXISTING `IEmployeeRepository.findById` (src/modules/employee/employee.repository.interface.ts). Do NOT add a repository method, do NOT add SQL, do NOT join `employees` anywhere. Ids that cannot be resolved are OMITTED from the returned Map (never a thrown NotFoundError, never an empty-string name). An empty input array resolves to an empty Map.

3) The interface member and the four existing `IEmployeeService` fakes MUST land in the SAME phase — a required interface member with no implementation leaves `tsc` red and the phase cannot pass CI. Add the minimal type-satisfying member and NOTHING else to:
   - tests/unit/modules/auth/auth.service.test.ts
   - tests/unit/modules/employee/employee.routes.test.ts
   - tests/unit/modules/balance/balance.service.test.ts
   - tests/unit/modules/leave/leave.service.test.ts

Test expectations for this phase are exactly those four fake updates (Jest); no new test file is created here — the new method is exercised end-to-end by Phase 2's leave.service tests. Approximately 6 files total (deliberately above the 5-file planner cap because the interface member and its four fakes are one atomic typecheck unit).

## Phase 2: Phase 2 — Reversal-aware GET /leaves read (backend)

Make `GET /leaves` return one row per request.

1) src/modules/leave/leave.model.ts — declare `LeaveRequestListItem` with the exact canonical fields: the full `LeaveRequest` shape (id, employeeId, leaveTypeCode, startDate, endDate, requestedDays, reason, status, approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId) PLUS `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null`. Do not rename, split, add or drop any `LeaveRequest` field. `LeaveRequest` itself is UNCHANGED.

2) src/modules/leave/leave.repository.ts — `ILeaveRepository.findByQuery` now returns `Promise<LeaveRequestListItem[]>`. Rewrite its SQL: add `WHERE lr.reverses_request_id IS NULL` (the reversal exclusion lives HERE, in the row read — no `SUM` of leave days is added anywhere), `LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id` selecting `rev.id` and `rev.cancelled_at`, and qualify EVERY column with the `lr` alias because the self-join makes bare column names ambiguous. Map `reversed = rev.id !== null`, `reversedAt = rev.cancelled_at ? rev.cancelled_at.toISOString() : null` (ISO-8601 UTC; null when not reversed, and possibly null even when reversed is true), `employeeName = null` (the repository never joins `employees`). Keep the existing status/leaveTypeCode/date-range/employeeIds filters, `ORDER BY start_date DESC`, and LIMIT/OFFSET counting REQUESTS (the `reverses_request_id` UNIQUE index makes the self-join 1:1). The `status` filter keeps STORED-status semantics: `?status=CANCELLED` returns only in-place cancellations; a reversed request is returned by `?status=APPROVED`.

3) src/modules/leave/leave.service.ts — `ILeaveService.list` and `LeaveService.list` now return `Promise<LeaveRequestListItem[]>`. Keep the existing role scoping (EMPLOYEE self, MANAGER self + direct reports, ADMIN all) and then attach `employeeName` by calling `this.employeeService.getEmployeeNamesByIds` over the DISTINCT employeeIds of the returned rows; rows whose id the lookup omits keep `employeeName = null`. This is a read path: no `uow.withTransaction`, no `PoolClient` forwarding. `getById` and `getHistory` are unchanged.

4) src/modules/leave/index.ts — export `LeaveRequestListItem`.

5) src/modules/leave/leave.routes.ts is UNCHANGED — the handler already sends the service result verbatim.

6) tests/unit/modules/leave/leave.service.test.ts — `FakeLeaveRepository.findByQuery` return type becomes `LeaveRequestListItem[]`; add Jest list tests: a reversed original row carries `reversed: true` and `reversedAt`; a reversal row is absent from the result; `employeeName` is attached from the fake employee service; `employeeName` is null when the lookup omits the id.

This phase depends on Phase 1's `getEmployeeNamesByIds` in src/modules/employee/employee.service.interface.ts — read it before generating any code that calls it. Approximately 5 files.

## Phase 3: Phase 3 — Web wire contract and the one display rule

Wire the new list shape through the web root and add the ONE display rule.

1) web/src/shared/types/index.ts — add `LeaveRequestListItem extends LeaveRequestView` with `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null` (the same canonical name the backend uses). `LeaveRequestView` itself is UNCHANGED: it stays the shape of `GET /leaves/:id` and of every mutation response (create/submit/approve/reject/cancel), none of which carry reversed / reversedAt / employeeName.

2) web/src/infrastructure/api/api-client.ts — `IApiClient.getLeaves()` and `ApiClient.getLeaves()` become `Promise<LeaveRequestListItem[]>`. No new method, no new endpoint; this remains the ONLY transport to the API.

3) web/src/modules/leave/leave.service.ts — `ILeaveService.list()` and `LeaveService.list()` become `Promise<LeaveRequestListItem[]>`. Every other method keeps returning `LeaveRequestView`.

4) web/src/modules/leave/leave.display.ts (NEW) — export `displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus`: returns `LeaveStatus.CANCELLED` when `reversed` is true, otherwise the row's own status. Pure projection of (status, reversed) onto the raw `LeaveStatus` enum; it relabels nothing, mutates nothing, and is the ONLY place this rule is expressed.

5) web/src/modules/leave/index.ts — export `displayLeaveStatus`.

6) web/src/modules/leave/leave.service.test.ts and web/src/modules/approvals/approvals.service.test.ts — their list fixtures become `LeaveRequestListItem` (the list return type is one atomic change across every web consumer, so these two cannot be deferred without leaving the web typecheck red). Add Vitest tests for `displayLeaveStatus` in web/src/modules/leave/leave.service.test.ts: reversed true -> CANCELLED; reversed false -> the row's own status, including APPROVED and CANCELLED unchanged.

This phase depends on Phase 2's `LeaveRequestListItem` field shape (src/modules/leave/leave.model.ts) — read it before generating the web type. Approximately 7 files.

## Phase 4: Phase 4 — Approvals queue carries the name and the reversal flag

Populate the approvals queue with the name and the reversal flag, and render both.

1) web/src/modules/approvals/approvals.service.ts — `ApprovalsQueueItem` gains `reversed: boolean` (exact canonical field name; the full shape is requestId, employeeId, employeeName, reversed, leaveTypeCode, startDate, endDate, status). `employeeName` is populated from the `LeaveRequestListItem` row returned by `leaveService.list()` instead of being hardcoded `null`, and stays `string | null`. Membership is UNCHANGED: `status === SUBMITTED && employeeId !== viewer.id`. Correct the stale doc comment claiming the API exposes no endpoint returning another employee's name.

2) web/src/presentation/pages/ApprovalsPage.tsx — render the employee display name instead of `employeeId.slice(0, 8)` for pending rows; when `employeeName` is null fall back to today's rendering — the truncated `employeeId` (monospace, `employeeId.slice(0, 8)`) — so the cell is never blank. Render `displayLeaveStatus(item.status, item.reversed)` for pending rows and `displayLeaveStatus(view.status, false)` for decided rows. When a pending row is replaced by the decided `LeaveRequestView` returned by `decide`, carry the pending item's `employeeName` onto the decided row (presentation-only — the approve/reject responses are NOT extended and no API change is made). Delete the 'employee names require an API change' note.

3) web/src/modules/approvals/approvals.service.test.ts and web/src/presentation/pages/ApprovalsPage.test.tsx — update for the new `ApprovalsQueueItem` shape and the new rendering: a named row shows the name; a null-name row shows the truncated id; a reversed pending row shows CANCELLED; a decided row keeps the pending item's name.

This phase depends on Phase 3: read web/src/modules/leave/leave.display.ts (`displayLeaveStatus`) and web/src/shared/types/index.ts (`LeaveRequestListItem`) before generating any code that references them. Approximately 4 files.

## Phase 5: Phase 5 — Leave list page renders the display status

Render the display status in the leave list.

1) web/src/presentation/pages/LeaveListPage.tsx — the list state becomes `LeaveRequestListItem[]` (from Phase 3) and each row renders `displayLeaveStatus(request.status, request.reversed)` in place of `request.status`. The rendered value is the raw `LeaveStatus` enum, exactly the way every other status renders today: no human-readable labels, no relabelling, no new formatting. The page calls the rule from web-leave and does not re-express it.

2) web/src/presentation/pages/LeaveListPage.test.tsx — a reversed row renders `CANCELLED`; a non-reversed row renders its own status unchanged; a request cancelled in place still renders `CANCELLED`; a reversed request appears exactly once in the list.

LeaveDetailPage is deliberately NOT touched: `GET /leaves/:id` is unchanged, so the detail page keeps showing the original's own APPROVED status.

This phase depends on Phase 3: read web/src/modules/leave/leave.display.ts (`displayLeaveStatus`) and web/src/shared/types/index.ts (`LeaveRequestListItem`) before generating any code that references them. Approximately 2 files.
