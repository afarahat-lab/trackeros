{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Employee display-name capability (backend)",
      "scope": "Add the employee-owned display-name policy that the leave service will call in Phase 2.\n\n1) src/modules/employee/employee.service.interface.ts — add exactly ONE member to `IEmployeeService`: `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`. The display name is `firstName + ' ' + lastName`, composed ONLY here (the employee module owns the naming policy).\n\n2) src/modules/employee/employee.service.ts — implement `getEmployeeNamesByIds` over the EXISTING `IEmployeeRepository.findById` (src/modules/employee/employee.repository.interface.ts). Do NOT add a repository method, do NOT add SQL, do NOT join `employees` anywhere. Ids that cannot be resolved are OMITTED from the returned Map (never a thrown NotFoundError, never an empty-string name). An empty input array resolves to an empty Map.\n\n3) The interface member and the four existing `IEmployeeService` fakes MUST land in the SAME phase — a required interface member with no implementation leaves `tsc` red and the phase cannot pass CI. Add the minimal type-satisfying member and NOTHING else to:\n   - tests/unit/modules/auth/auth.service.test.ts\n   - tests/unit/modules/employee/employee.routes.test.ts\n   - tests/unit/modules/balance/balance.service.test.ts\n   - tests/unit/modules/leave/leave.service.test.ts\n\nTest expectations for this phase are exactly those four fake updates (Jest); no new test file is created here — the new method is exercised end-to-end by Phase 2's leave.service tests. Approximately 6 files total (deliberately above the 5-file planner cap because the interface member and its four fakes are one atomic typecheck unit).",
      "dependencies": [],
      "architecture": "Module boundaries: `employee` (src/modules/employee) owns `Employee`, `IEmployeeRepository / PgEmployeeRepository`, `IEmployeeService / EmployeeService`, and `getEmployeeNamesByIds — the display-name policy (firstName + ' ' + lastName)`. The display name is derived by an employee-owned helper that the leave service calls; the leave repository's SQL does not join `employees`. Adding that required member to `IEmployeeService` gives each of the four test fakes that implement it the minimal type-satisfying member in the same phase, and nothing else in those tests changes. No new repository method and no new index is required — `getEmployeeNamesByIds` resolves each requested id through the existing `IEmployeeRepository.findById`.",
      "acceptance": [
        "`IEmployeeService` in src/modules/employee/employee.service.interface.ts declares exactly one new member: `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`.",
        "`EmployeeService.getEmployeeNamesByIds` returns `firstName + ' ' + lastName` for every id it can resolve, omits unresolvable ids, and returns an empty Map for an empty input — it adds no repository method and no SQL.",
        "All four fakes (tests/unit/modules/auth/auth.service.test.ts, tests/unit/modules/employee/employee.routes.test.ts, tests/unit/modules/balance/balance.service.test.ts, tests/unit/modules/leave/leave.service.test.ts) satisfy the interface and no other assertion in those files changed.",
        "`npm run build` (tsc --noEmit) and `npx jest` pass; no `any` is introduced."
      ],
      "reads_files": [
        "src/modules/employee/employee.service.interface.ts",
        "src/modules/employee/employee.service.ts",
        "src/modules/employee/employee.repository.interface.ts",
        "src/modules/employee/employee.model.ts",
        "src/modules/employee/index.ts",
        "tests/unit/modules/auth/auth.service.test.ts",
        "tests/unit/modules/employee/employee.routes.test.ts",
        "tests/unit/modules/balance/balance.service.test.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ],
      "writes_files": [
        "src/modules/employee/employee.service.interface.ts",
        "src/modules/employee/employee.service.ts",
        "tests/unit/modules/auth/auth.service.test.ts",
        "tests/unit/modules/employee/employee.routes.test.ts",
        "tests/unit/modules/balance/balance.service.test.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Reversal-aware GET /leaves read (backend)",
      "scope": "Make `GET /leaves` return one row per request.\n\n1) src/modules/leave/leave.model.ts — declare `LeaveRequestListItem` with the exact canonical fields: the full `LeaveRequest` shape (id, employeeId, leaveTypeCode, startDate, endDate, requestedDays, reason, status, approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId) PLUS `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null`. Do not rename, split, add or drop any `LeaveRequest` field. `LeaveRequest` itself is UNCHANGED.\n\n2) src/modules/leave/leave.repository.ts — `ILeaveRepository.findByQuery` now returns `Promise<LeaveRequestListItem[]>`. Rewrite its SQL: add `WHERE lr.reverses_request_id IS NULL` (the reversal exclusion lives HERE, in the row read — no `SUM` of leave days is added anywhere), `LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id` selecting `rev.id` and `rev.cancelled_at`, and qualify EVERY column with the `lr` alias because the self-join makes bare column names ambiguous. Map `reversed = rev.id !== null`, `reversedAt = rev.cancelled_at ? rev.cancelled_at.toISOString() : null` (ISO-8601 UTC; null when not reversed, and possibly null even when reversed is true), `employeeName = null` (the repository never joins `employees`). Keep the existing status/leaveTypeCode/date-range/employeeIds filters, `ORDER BY start_date DESC`, and LIMIT/OFFSET counting REQUESTS (the `reverses_request_id` UNIQUE index makes the self-join 1:1). The `status` filter keeps STORED-status semantics: `?status=CANCELLED` returns only in-place cancellations; a reversed request is returned by `?status=APPROVED`.\n\n3) src/modules/leave/leave.service.ts — `ILeaveService.list` and `LeaveService.list` now return `Promise<LeaveRequestListItem[]>`. Keep the existing role scoping (EMPLOYEE self, MANAGER self + direct reports, ADMIN all) and then attach `employeeName` by calling `this.employeeService.getEmployeeNamesByIds` over the DISTINCT employeeIds of the returned rows; rows whose id the lookup omits keep `employeeName = null`. This is a read path: no `uow.withTransaction`, no `PoolClient` forwarding. `getById` and `getHistory` are unchanged.\n\n4) src/modules/leave/index.ts — export `LeaveRequestListItem`.\n\n5) src/modules/leave/leave.routes.ts is UNCHANGED — the handler already sends the service result verbatim.\n\n6) tests/unit/modules/leave/leave.service.test.ts — `FakeLeaveRepository.findByQuery` return type becomes `LeaveRequestListItem[]`; add Jest list tests: a reversed original row carries `reversed: true` and `reversedAt`; a reversal row is absent from the result; `employeeName` is attached from the fake employee service; `employeeName` is null when the lookup omits the id.\n\nThis phase depends on Phase 1's `getEmployeeNamesByIds` in src/modules/employee/employee.service.interface.ts — read it before generating any code that calls it. Approximately 5 files.",
      "dependencies": [
        "Phase 1 — Employee display-name capability (backend)"
      ],
      "architecture": "Module boundaries: `leave` (src/modules/leave) owns `LeaveRequest`, `LeaveRequestReversal (domain role)`, `LeaveRequestListItem`, `ILeaveRepository / PgLeaveRequestRepository`, `ILeaveService / LeaveService`, `leaveRoutes`, `createLeaveService()`, `the reversal exclusion in findByQuery`, `the employeeName attachment in LeaveService.list`, and `the leave visibility rule (LeaveService.getById)`. `LeaveRequestListItem` is declared in src/modules/leave/leave.model.ts and mirrored on the wire by web/src/shared/types/index.ts. `reversesRequestId` stays in src/modules/leave/leave.model.ts and is NOT promoted to src/shared/types/. The reversal exclusion lives in the repository's row read (`findByQuery`) — this feature adds NO `SUM` of leave days anywhere. The `status` filter keeps STORED-status semantics (owner decision 2026-11-30): `?status=CANCELLED` returns only in-place cancellations; a reversed request is found under `?status=APPROVED`. leave.routes.ts is unchanged — the handler already sends the service result verbatim.",
      "acceptance": [
        "`GET /leaves` returns exactly one row per request: a reversal row (`reverses_request_id` non-null) is never returned, and its original row carries `reversed: true` plus `reversedAt` = the reversal row's `cancelled_at` as an ISO-8601 UTC string.",
        "`reversedAt` is `null` when the request is not reversed, and may be `null` even when `reversed` is true; the original's own `status` is unchanged (GP-008).",
        "Every returned row carries `employeeName` from `IEmployeeService.getEmployeeNamesByIds` (null when the lookup omits the id); the repository's SQL never joins `employees`.",
        "`?status=CANCELLED` returns only in-place cancellations and `?status=APPROVED` returns a reversed request — the filter means the STORED status.",
        "`GET /leaves/:id` and `GET /leaves/:id/history` are byte-for-byte unchanged; the reversal row stays in the database and in the trail.",
        "No `SUM` of leave days is added anywhere; `npm run build` and `npx jest` pass."
      ],
      "reads_files": [
        "src/modules/leave/leave.model.ts",
        "src/modules/leave/leave.repository.ts",
        "src/modules/leave/leave.service.ts",
        "src/modules/leave/leave.routes.ts",
        "src/modules/leave/index.ts",
        "src/shared/types/index.ts",
        "src/modules/employee/employee.service.interface.ts",
        "src/modules/employee/employee.service.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ],
      "writes_files": [
        "src/modules/leave/leave.model.ts",
        "src/modules/leave/leave.repository.ts",
        "src/modules/leave/leave.service.ts",
        "src/modules/leave/index.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ]
    },
    {
      "index": 2,
      "title": "Phase 3 — Web wire contract and the one display rule",
      "scope": "Wire the new list shape through the web root and add the ONE display rule.\n\n1) web/src/shared/types/index.ts — add `LeaveRequestListItem extends LeaveRequestView` with `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null` (the same canonical name the backend uses). `LeaveRequestView` itself is UNCHANGED: it stays the shape of `GET /leaves/:id` and of every mutation response (create/submit/approve/reject/cancel), none of which carry reversed / reversedAt / employeeName.\n\n2) web/src/infrastructure/api/api-client.ts — `IApiClient.getLeaves()` and `ApiClient.getLeaves()` become `Promise<LeaveRequestListItem[]>`. No new method, no new endpoint; this remains the ONLY transport to the API.\n\n3) web/src/modules/leave/leave.service.ts — `ILeaveService.list()` and `LeaveService.list()` become `Promise<LeaveRequestListItem[]>`. Every other method keeps returning `LeaveRequestView`.\n\n4) web/src/modules/leave/leave.display.ts (NEW) — export `displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus`: returns `LeaveStatus.CANCELLED` when `reversed` is true, otherwise the row's own status. Pure projection of (status, reversed) onto the raw `LeaveStatus` enum; it relabels nothing, mutates nothing, and is the ONLY place this rule is expressed.\n\n5) web/src/modules/leave/index.ts — export `displayLeaveStatus`.\n\n6) web/src/modules/leave/leave.service.test.ts and web/src/modules/approvals/approvals.service.test.ts — their list fixtures become `LeaveRequestListItem` (the list return type is one atomic change across every web consumer, so these two cannot be deferred without leaving the web typecheck red). Add Vitest tests for `displayLeaveStatus` in web/src/modules/leave/leave.service.test.ts: reversed true -> CANCELLED; reversed false -> the row's own status, including APPROVED and CANCELLED unchanged.\n\nThis phase depends on Phase 2's `LeaveRequestListItem` field shape (src/modules/leave/leave.model.ts) — read it before generating the web type. Approximately 7 files.",
      "dependencies": [
        "Phase 2 — Reversal-aware GET /leaves read (backend)"
      ],
      "architecture": "Module boundaries: `web-shared-types` (web/src/shared/types) owns `LeaveRequestListItem` (same canonical name as the backend) alongside the unchanged `LeaveRequestView`; `web-infrastructure-api` (web/src/infrastructure/api) owns `IApiClient / ApiClient (the ONLY transport to the API)`; `web-leave` (web/src/modules/leave) owns `ILeaveService / LeaveService (list, getById, create, submit, approve, reject, cancel)` and `displayLeaveStatus — the ONE display rule`. Dependency direction is unchanged: web-leave and web-approvals already import web-shared-types, and web-presentation-pages already imports web-leave. No new dependency edge is added. `LeaveRequestView` remains the shape of GET /leaves/:id and of every mutation response, none of which carry reversed / reversedAt / employeeName — the list path uses the separate `LeaveRequestListItem` projection so the single-read shape is not made to lie.",
      "acceptance": [
        "`LeaveRequestListItem` exists in web/src/shared/types/index.ts with `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null`, and `LeaveRequestView` is unchanged.",
        "`IApiClient.getLeaves()` / `ApiClient.getLeaves()` and `ILeaveService.list()` / `LeaveService.list()` return `Promise<LeaveRequestListItem[]>`; no new transport method is added.",
        "`displayLeaveStatus(status, reversed)` returns `LeaveStatus.CANCELLED` when `reversed` is true and the row's own status otherwise — it is the only place the rule is expressed, relabels nothing, and mutates nothing.",
        "`displayLeaveStatus` is exported from web/src/modules/leave/index.ts.",
        "The list fixtures in web/src/modules/leave/leave.service.test.ts and web/src/modules/approvals/approvals.service.test.ts are `LeaveRequestListItem`; `npm run build` (tsc --noEmit) and `vitest run` pass in web/."
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/infrastructure/api/api-client.ts",
        "web/src/infrastructure/api/index.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/modules/approvals/approvals.service.ts"
      ],
      "writes_files": [
        "web/src/shared/types/index.ts",
        "web/src/infrastructure/api/api-client.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/modules/approvals/approvals.service.test.ts"
      ]
    },
    {
      "index": 3,
      "title": "Phase 4 — Approvals queue carries the name and the reversal flag",
      "scope": "Populate the approvals queue with the name and the reversal flag, and render both.\n\n1) web/src/modules/approvals/approvals.service.ts — `ApprovalsQueueItem` gains `reversed: boolean` (exact canonical field name; the full shape is requestId, employeeId, employeeName, reversed, leaveTypeCode, startDate, endDate, status). `employeeName` is populated from the `LeaveRequestListItem` row returned by `leaveService.list()` instead of being hardcoded `null`, and stays `string | null`. Membership is UNCHANGED: `status === SUBMITTED && employeeId !== viewer.id`. Correct the stale doc comment claiming the API exposes no endpoint returning another employee's name.\n\n2) web/src/presentation/pages/ApprovalsPage.tsx — render the employee display name instead of `employeeId.slice(0, 8)` for pending rows; when `employeeName` is null fall back to today's rendering — the truncated `employeeId` (monospace, `employeeId.slice(0, 8)`) — so the cell is never blank. Render `displayLeaveStatus(item.status, item.reversed)` for pending rows and `displayLeaveStatus(view.status, false)` for decided rows. When a pending row is replaced by the decided `LeaveRequestView` returned by `decide`, carry the pending item's `employeeName` onto the decided row (presentation-only — the approve/reject responses are NOT extended and no API change is made). Delete the 'employee names require an API change' note.\n\n3) web/src/modules/approvals/approvals.service.test.ts and web/src/presentation/pages/ApprovalsPage.test.tsx — update for the new `ApprovalsQueueItem` shape and the new rendering: a named row shows the name; a null-name row shows the truncated id; a reversed pending row shows CANCELLED; a decided row keeps the pending item's name.\n\nThis phase depends on Phase 3: read web/src/modules/leave/leave.display.ts (`displayLeaveStatus`) and web/src/shared/types/index.ts (`LeaveRequestListItem`) before generating any code that references them. Approximately 4 files.",
      "dependencies": [
        "Phase 3 — Web wire contract and the one display rule"
      ],
      "architecture": "Module boundaries: `web-approvals` (web/src/modules/approvals) owns `IApprovalsService / ApprovalsService`, `ApprovalsQueueItem`, and `queue membership (SUBMITTED + not-self)`; `web-presentation-pages` (web/src/presentation/pages) owns `ApprovalsPage (renders the employee display name and displayLeaveStatus)`. `web-approvals` deliberately does NOT reach `web-infrastructure-api` directly — it goes through the `web-leave` and `web-employee` services. The display rule is not re-expressed here: ApprovalsPage calls `displayLeaveStatus` from web-leave. Owner decision 2026-11-30 (BINDING): when `employeeName` is null the queue falls back to today's rendering — the truncated `employeeId` (monospace, `employeeId.slice(0, 8)`) — so the cell is never blank; and when ApprovalsPage replaces a pending row with the decided `LeaveRequestView` it carries the pending item's `employeeName` onto the decided row, with no API change.",
      "acceptance": [
        "`ApprovalsQueueItem` carries `reversed: boolean` and a populated `employeeName: string | null`; membership is unchanged (status === SUBMITTED && employeeId !== viewer.id).",
        "The queue renders the employee display name for a pending row, and falls back to the truncated `employeeId` (monospace, `employeeId.slice(0, 8)`) when `employeeName` is null — the cell is never blank.",
        "A pending row renders `displayLeaveStatus(item.status, item.reversed)`; a decided row renders `displayLeaveStatus(view.status, false)` and carries the pending item's `employeeName` onto the decided row (presentation-only — the approve/reject responses are not extended).",
        "The 'employee names require an API change' note is removed and the stale doc comment claiming the API exposes no name is corrected.",
        "`vitest run` passes in web/ and `tsc --noEmit` is clean."
      ],
      "reads_files": [
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/index.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts"
      ],
      "writes_files": [
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    },
    {
      "index": 4,
      "title": "Phase 5 — Leave list page renders the display status",
      "scope": "Render the display status in the leave list.\n\n1) web/src/presentation/pages/LeaveListPage.tsx — the list state becomes `LeaveRequestListItem[]` (from Phase 3) and each row renders `displayLeaveStatus(request.status, request.reversed)` in place of `request.status`. The rendered value is the raw `LeaveStatus` enum, exactly the way every other status renders today: no human-readable labels, no relabelling, no new formatting. The page calls the rule from web-leave and does not re-express it.\n\n2) web/src/presentation/pages/LeaveListPage.test.tsx — a reversed row renders `CANCELLED`; a non-reversed row renders its own status unchanged; a request cancelled in place still renders `CANCELLED`; a reversed request appears exactly once in the list.\n\nLeaveDetailPage is deliberately NOT touched: `GET /leaves/:id` is unchanged, so the detail page keeps showing the original's own APPROVED status.\n\nThis phase depends on Phase 3: read web/src/modules/leave/leave.display.ts (`displayLeaveStatus`) and web/src/shared/types/index.ts (`LeaveRequestListItem`) before generating any code that references them. Approximately 2 files.",
      "dependencies": [
        "Phase 3 — Web wire contract and the one display rule"
      ],
      "architecture": "Module boundaries: `web-presentation-pages` (web/src/presentation/pages) owns `LeaveListPage (renders displayLeaveStatus(row.status, row.reversed))`. The display rule itself is owned by `web-leave` (web/src/modules/leave) as `displayLeaveStatus — the ONE display rule`; the page calls it and does not re-express it. `web-presentation-pages` already depends on `web-leave` and `web-shared-types`, so no new dependency edge is added. The list row shape is `LeaveRequestListItem` from web-shared-types (Phase 3). LeaveDetailPage is deliberately NOT touched: GET /leaves/:id is unchanged, so the detail page keeps showing the original's own APPROVED status.",
      "acceptance": [
        "LeaveListPage renders `displayLeaveStatus(request.status, request.reversed)` in place of `request.status` — the raw enum, exactly as every other status renders today.",
        "A reversed request appears exactly once in the list and is shown as `CANCELLED`; a request cancelled in place still renders `CANCELLED`; a non-reversed row renders its own status unchanged.",
        "No human-readable status labels are introduced and no status is relabelled.",
        "LeaveDetailPage is untouched — `GET /leaves/:id` is unchanged, so the detail page keeps showing the original's own APPROVED status.",
        "`vitest run` passes in web/ and `tsc --noEmit` is clean."
      ],
      "reads_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ]
    }
  ]
}