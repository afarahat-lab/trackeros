{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Backend reversal-aware list read (GET /leaves contract)",
      "scope": "Ratify and complete the backend reversal-aware list read (approximately 5 files: 4 existing leave-module sources verified against the contract, 1 test file extended). The slice is already implemented in code — this phase verifies it field-by-field and fills the one coverage gap (route-level tests).\n\nREAD AND RATIFY (correct any drift in place, no redesign):\n1. src/modules/leave/leave.model.ts — `LeaveRequestListItem` must be exactly the canonical 18-field shape: id, employeeId, employeeName (string | null), leaveTypeCode, startDate, endDate, requestedDays, reason, status (the STORED LeaveStatus), approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId (always null on list rows), reversed (boolean), reversedAt (string | null). Module-local to leave — never promoted to src/shared/types/.\n2. src/modules/leave/leave.repository.ts — `ILeaveRepository.findByQuery` is the ONE list row read: excludes reversal rows (`lr.reverses_request_id IS NULL`), LEFT JOINs `leave_requests rev ON rev.reverses_request_id = lr.id` to derive `reversed` (rev.id non-null) and `reversedAt` (the REVERSAL row's cancelled_at as ISO-8601 UTC, null when not reversed); the `?status=` filter matches the STORED `lr.status`; ORDER BY `lr.start_date DESC`; LIMIT/OFFSET count requests, not rows-including-reversals. No SUM of leave days anywhere — the reversal exclusion lives only here.\n3. src/modules/leave/leave.service.ts — `ILeaveService.list(actor, params)`: role-scoped visibility (EMPLOYEE self, MANAGER self + direct reports one level, ADMIN all) then employeeName enrichment via `IEmployeeService.getEmployeeNamesByIds` over the DISTINCT employeeIds of the returned rows; unresolved id maps to null; read-only, opens no transaction, forwards no PoolClient.\n4. src/modules/leave/leave.routes.ts — GET /leaves handler is resolveActor + parseQuery only: no business logic, no SQL, no role branch. getById, getHistory and the cancel/reversal write path are UNCHANGED (GP-008 immutability).\n\nWRITE — extend tests/unit/modules/leave/leave.routes.test.ts with route-level Jest coverage: (a) GET /leaves returns ONE row per request — a cancelled-after-approval request appears exactly once with reversed: true, reversedAt as an ISO-8601 UTC string, employeeName present, and its STORED status still APPROVED; (b) `?status=CANCELLED` matches only the stored value (a reversed request is returned by `?status=APPROVED`); (c) the reversal row is still reachable via GET /leaves/:id/history (200 with the CANCEL entry whose entityId is the ORIGINAL request id); (d) an empty list is 200 []. Also read tests/unit/modules/leave/leave.service.test.ts and confirm its existing service-level coverage ('returns one row per request with the reversal projection on the original') still passes unchanged.\n\nThis phase depends on existing files only: src/shared/types/index.ts (LeaveStatus, LeaveTypeCode, LeaveRequestQueryParams, requestedDays), src/shared/errors/index.ts, src/shared/db/connection.ts.",
      "dependencies": [],
      "architecture": "The leave module (src/modules/leave/) owns the GET /leaves wire contract: LeaveRequestListItem in leave.model.ts (module-local, same placement rule as reversesRequestId under GP-008), ILeaveRepository.findByQuery as the ONE list row read with the reversal exclusion and self-join, ILeaveService.list with role-scoped visibility plus employeeName enrichment via IEmployeeService.getEmployeeNamesByIds, and the GET /leaves route doing resolveActor + parseQuery only. The status filter matches the STORED status; ORDER BY start_date DESC; LIMIT/OFFSET page requests. getById, getHistory and the cancel/reversal write path are unchanged and out of scope.",
      "acceptance": [
        "GET /leaves returns one row per request: reversal rows (reverses_request_id IS NOT NULL) are excluded in findByQuery, and each row carries reversed and reversedAt (the reversal row's cancelled_at, ISO-8601 UTC, null when not reversed)",
        "The stored status is never rewritten by reversal-awareness: a reversed request's row still reads APPROVED and ?status= filters match the stored value",
        "Role-scoped visibility unchanged (EMPLOYEE self, MANAGER self + direct reports one level, ADMIN all); employeeName is null when the lookup cannot resolve the id, never an error",
        "GET /leaves/:id and GET /leaves/:id/history are unchanged; the reversal row stays in the database and in the audit trail (GP-008)",
        "No SUM of leave days anywhere; the reversal exclusion lives only in ILeaveRepository.findByQuery",
        "The read path opens no transaction and forwards no PoolClient; Jest suite (tests/unit/modules/leave/) passes in CI"
      ],
      "reads_files": [
        "src/modules/leave/leave.model.ts",
        "src/modules/leave/leave.repository.ts",
        "src/modules/leave/leave.service.ts",
        "src/modules/leave/leave.routes.ts",
        "src/shared/types/index.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ],
      "writes_files": [
        "tests/unit/modules/leave/leave.routes.test.ts"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Employee batched display-name lookup (findNamesByIds)",
      "scope": "Add the batched display-name lookup that replaces the N+1 findById loop in EmployeeService.getEmployeeNamesByIds (approximately 4 files: 2 repository files, 1 service file, 1 test file).\n\nThis phase depends on Phase 1 — read src/modules/leave/leave.service.ts first: its `list()` enrichment is the consumer of `IEmployeeService.getEmployeeNamesByIds`, and tests/unit/modules/leave/leave.service.test.ts pins the signature the leave module's fake already implements (`getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>`). Read both before generating any code that touches the signature.\n\nWRITE:\n1. src/modules/employee/employee.repository.interface.ts — extend `IEmployeeRepository` with `findNamesByIds(ids: string[], client?: PoolClient): Promise<Array<{ id: string; firstName: string; lastName: string }>>` (NEW this feature). Keep the optional trailing PoolClient convention so the read can join a caller's transaction if one ever exists.\n2. src/modules/employee/employee.repository.ts — implement `PgEmployeeRepository.findNamesByIds`: ONE batched `SELECT id, first_name, last_name FROM employees WHERE id = ANY($1)` served by the employees PRIMARY KEY; short-circuits to an empty array on an empty ids array (no query); ids matching no employee are simply absent from the result. Project ONLY { id, firstName, lastName } — passwordHash and every other column stay out (GP-004). Reuse the existing `db(client?)` accessor; do not open a transaction.\n3. src/modules/employee/employee.service.ts — swap the current N+1 `findById` loop inside `getEmployeeNamesByIds` for the batched repository read. The SERVICE, not the repository, composes the display name: `firstName + ' ' + lastName` (the one display-name policy, signature unchanged). An id the repository did not resolve is simply absent from the returned Map — the leave module maps that to null.\n4. tests/unit/modules/employee.service.test.ts — the existing `FakeEmployeeRepository` implements `IEmployeeRepository`, so it MUST gain `findNamesByIds` or the strict TypeScript build breaks. Add Jest coverage: (a) names resolve for existing ids in one batched call; (b) unknown ids are absent from the Map (no error); (c) an empty ids array short-circuits without touching the repository; (d) the composed name is exactly `firstName + ' ' + lastName`.\n\nDo NOT touch the leave module in this phase — src/modules/leave/leave.service.ts already consumes the interface method by its unchanged signature.",
      "dependencies": [
        "Phase 1 — Backend reversal-aware list read (GET /leaves contract)"
      ],
      "architecture": "The employee module (src/modules/employee/) owns IEmployeeService.getEmployeeNamesByIds — the display-name policy (firstName + ' ' + lastName), signature unchanged — and the NEW IEmployeeRepository.findNamesByIds / PgEmployeeRepository.findNamesByIds: one batched WHERE id = ANY($1) query served by the employees PRIMARY KEY, projecting ONLY { id, firstName, lastName } (passwordHash and every other column stay out, GP-004); short-circuits to empty on an empty ids array; ids matching no employee are simply absent. EmployeeService.getEmployeeNamesByIds swaps the current N+1 findById loop for the batched repository read; the service, not the repository, composes the display name, and the leave module never composes a name (unresolved id maps to null).",
      "acceptance": [
        "IEmployeeRepository.findNamesByIds / PgEmployeeRepository.findNamesByIds exist in src/modules/employee/ and issue ONE batched WHERE id = ANY($1) query served by the employees primary key",
        "The projection is ONLY { id, firstName, lastName } — passwordHash and every other column stay out (GP-004)",
        "An empty ids array short-circuits to an empty result with no query; ids matching no employee are simply absent",
        "EmployeeService.getEmployeeNamesByIds keeps its exact signature and composes firstName + ' ' + lastName in the service, replacing the N+1 findById loop",
        "The leave module never composes a name: unresolved ids map to null in LeaveService.list",
        "Jest suite passes, including the extended tests/unit/modules/employee.service.test.ts and the unchanged tests/unit/modules/leave/leave.service.test.ts"
      ],
      "reads_files": [
        "src/modules/leave/leave.service.ts",
        "tests/unit/modules/leave/leave.service.test.ts",
        "src/modules/employee/employee.repository.interface.ts",
        "src/modules/employee/employee.repository.ts",
        "src/modules/employee/employee.service.ts",
        "tests/unit/modules/employee.service.test.ts"
      ],
      "writes_files": [
        "src/modules/employee/employee.repository.interface.ts",
        "src/modules/employee/employee.repository.ts",
        "src/modules/employee/employee.service.ts",
        "tests/unit/modules/employee.service.test.ts"
      ]
    },
    {
      "index": 2,
      "title": "Phase 3 — Web wire contract, the one display rule, approvals name",
      "scope": "Ratify the web wire contract and the ONE display rule, and verify the approvals queue copies the employee name (approximately 4 files: 1 shared-types file, 1 web-leave display file, 1 web-approvals service file, 1 web-approvals test file).\n\nThis phase depends on Phase 1 — the backend wire shape these types mirror is defined by src/modules/leave/leave.model.ts (`LeaveRequestListItem`) — and on Phase 2 — employeeName is resolved server-side in ONE batched lookup (src/modules/employee/employee.repository.ts). Read both before generating.\n\nWRITE (verify each against the contract; correct any drift in place):\n1. web/src/shared/types/index.ts — `LeaveRequestListItem extends LeaveRequestView` must add exactly `employeeName: string | null`, `reversed: boolean`, `reversedAt: string | null`, and nothing else. `LeaveRequestView` is UNCHANGED: it keeps `reversesRequestId` (GP-008 wire honesty) and the STORED status; the reversed -> CANCELLED relabel is a client display projection, never applied to the stored status. Placed in shared-types because web-leave, web-approvals and web-presentation-pages all import it.\n2. web/src/modules/leave/leave.display.ts — `displayLeaveStatus(status, reversed)` is the ONE display rule: `reversed ? LeaveStatus.CANCELLED : status`. It projects onto the raw LeaveStatus enum, relabels nothing, introduces no new value. Verify it is exported from the module barrel web/src/modules/leave/index.ts so LeaveListPage and ApprovalsPage share it (no second copy, same discipline as getAvailableLeaveActions) — if the barrel export is missing, add it.\n3. web/src/modules/leave/leave.service.ts — `ILeaveService.list()` stays a transport-only read through web-infrastructure-api (`apiClient.getLeaves`), returning `LeaveRequestListItem` rows verbatim; NO client-side reversal inference. web/src/infrastructure/api/api-client.ts already types getLeaves as `Promise<LeaveRequestListItem[]>` — no change expected.\n4. web/src/modules/approvals/approvals.service.ts — `ApprovalsQueueItem` is exactly { requestId, employeeId, employeeName, reversed, leaveTypeCode, startDate, endDate, status }; `IApprovalsService.getQueue()` keeps its membership (status SUBMITTED and employeeId !== viewer.id from employeeService.getMe()) and copies employeeName and reversed from the `LeaveRequestListItem` row instead of leaving the name null; `IApprovalsService.decide(requestId, action)` delegates verbatim to web-leave approve/reject — it reaches the API only through web-leave, never web-infrastructure-api directly.\n5. web/src/modules/approvals/approvals.service.test.ts — verify/extend Vitest coverage: the name and the reversal flag are copied from the source row; a null employeeName is preserved as null; queue membership is unchanged (SUBMITTED + not-self).\n\nVitest is the web test runner (owner decision, 2026-11-20) — no Jest in web/.",
      "dependencies": [
        "Phase 1 — Backend reversal-aware list read (GET /leaves contract)",
        "Phase 2 — Employee batched display-name lookup (findNamesByIds)"
      ],
      "architecture": "web-shared-types (web/src/shared/types/) owns LeaveRequestListItem extends LeaveRequestView — the cross-module list-row wire contract (employeeName: string | null, reversed: boolean, reversedAt: string | null) — because web-leave, web-approvals and web-presentation-pages all import it; LeaveRequestView is unchanged. web-leave (web/src/modules/leave/) owns ILeaveService.list() — transport-only read through web-infrastructure-api, rows verbatim, no client-side reversal inference — and displayLeaveStatus(status, reversed) in leave.display.ts, the ONE display rule, exported from the module barrel. web-approvals (web/src/modules/approvals/) owns ApprovalsQueueItem, IApprovalsService.getQueue() (membership unchanged: SUBMITTED and not-self; copies employeeName and reversed from the list row) and IApprovalsService.decide(requestId, action) delegating verbatim to web-leave.",
      "acceptance": [
        "web/src/shared/types/index.ts declares LeaveRequestListItem extends LeaveRequestView with exactly employeeName (string | null), reversed (boolean), reversedAt (string | null); LeaveRequestView keeps reversesRequestId and the stored status",
        "displayLeaveStatus(status, reversed) exists in exactly one home, web/src/modules/leave/leave.display.ts, is exported from the web-leave barrel, and returns CANCELLED iff reversed, else the stored status",
        "web-leave list() performs no client-side reversal inference and returns apiClient.getLeaves() rows verbatim",
        "ApprovalsQueueItem carries employeeName and reversed copied from the LeaveRequestListItem row; queue membership is unchanged (SUBMITTED and employeeId !== viewer.id); decide() reaches the API only through web-leave",
        "Vitest suite passes, including web/src/modules/approvals/approvals.service.test.ts"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/infrastructure/api/api-client.ts",
        "src/modules/leave/leave.model.ts",
        "src/modules/employee/employee.repository.ts"
      ],
      "writes_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/approvals.service.test.ts"
      ]
    },
    {
      "index": 3,
      "title": "Phase 4 — Pages render one row per request with names",
      "scope": "Ratify the two row-rendering surfaces so a cancelled-after-approval request appears exactly once, shown as Cancelled, and the approvals queue shows names rather than truncated ids (approximately 4 files: 2 page components, 2 Vitest test files).\n\nThis phase depends on Phase 3 — read web/src/shared/types/index.ts (`LeaveRequestListItem`) and web/src/modules/leave/leave.display.ts plus its barrel export web/src/modules/leave/index.ts (`displayLeaveStatus`, the ONE display rule) before generating. Do not re-declare or second-copy the display rule.\n\nWRITE (verify each against the contract; correct any drift in place):\n1. web/src/presentation/pages/LeaveListPage.tsx — renders ONE row per request from `ILeaveService.list()`; the status cell is `displayLeaveStatus(view.status, view.reversed)`, so a cancelled-after-approval request appears exactly once, shown as Cancelled. No page-level reversal filtering and no local status relabeling — the page consumes the one display rule from web-leave.\n2. web/src/presentation/pages/LeaveListPage.test.tsx — verify/extend Vitest coverage: a reversed row (reversed: true, stored status APPROVED) renders exactly one row displaying CANCELLED; a non-reversed row renders its stored status; the list makes no extra request-filtering call.\n3. web/src/presentation/pages/ApprovalsPage.tsx — queue rows render `employeeName` (the truncated `employeeId` appears ONLY as the fallback when the name is null) and `displayLeaveStatus(item.status, item.reversed)`; the post-decision row keeps the name the pending row displayed. No page-level reversal filtering and no local relabeling.\n4. web/src/presentation/pages/ApprovalsPage.test.tsx — verify/extend Vitest coverage: a queue row with a resolved name renders the name and not the truncated id; a null employeeName falls back to the truncated employeeId; a reversed pending row renders CANCELLED via the shared display rule.\n\nOut of scope: the dashboard (it renders leave BALANCES, not requests), LeaveDetailPage (the single-request read is unchanged and keeps the row's own status), and any change to web-approvals or web-leave services — those were ratified in Phase 3.",
      "dependencies": [
        "Phase 3 — Web wire contract, the one display rule, approvals name"
      ],
      "architecture": "web-presentation-pages (web/src/presentation/pages/) owns LeaveListPage — one row per request, status cell displayLeaveStatus(view.status, view.reversed), so a cancelled-after-approval request appears exactly once, shown as Cancelled — and ApprovalsPage — employeeName rendered (truncated employeeId only as fallback when null) and displayLeaveStatus(item.status, item.reversed) for queue rows. No page-level reversal filtering and no local status relabeling: both pages consume the one display rule from web-leave. The dashboard (balances, not requests) is out of scope.",
      "acceptance": [
        "A cancelled-after-approval request appears exactly once in the leave list page, shown as Cancelled, via displayLeaveStatus(view.status, view.reversed)",
        "The approvals queue renders employeeName; the truncated employeeId appears only as the fallback when the name is null",
        "ApprovalsPage queue rows render their status through displayLeaveStatus(item.status, item.reversed) — no local relabeling",
        "No page filters reversal rows and no page keeps a second copy of the display rule; the dashboard is untouched",
        "Vitest suite passes, including web/src/presentation/pages/LeaveListPage.test.tsx and web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    }
  ]
}