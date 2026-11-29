{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Backend: reversal-aware list row in the leave repository",
      "scope": "Backend only (`src/`). Make `GET /leaves` return ONE row per request, carrying the derived reversal pair and the requester's display name. Two modules are touched — `leave` (`src/modules/leave/`) and `employee` (`src/modules/employee/`) — which is within the 2-module cap.\n\nFiles (approximately 7):\n1. `src/modules/leave/leave.model.ts` — add the `LeaveRequestListItem` interface with EXACTLY these fields, in this order: id, employeeId, employeeName, leaveTypeCode, startDate, endDate, requestedDays, reason, status, approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId, reversed, reversedAt. `reversed: boolean`; `reversedAt: string | null` (the REVERSAL row's `cancelled_at` as an ISO-8601 UTC string, `null` when the request is not reversed). Leave `LeaveRequest` and `CreateLeaveRequestInput` byte-identical — TR1 adds no field to the persisted entity.\n2. `src/modules/leave/leave.repository.ts` — change `ILeaveRepository.findByQuery` / `PgLeaveRequestRepository.findByQuery` to return the list-row projection: `LeaveRequestListItem` minus `employeeName`, typed `Omit<LeaveRequestListItem, 'employeeName'>`. The SQL becomes a self-LEFT-JOIN: `FROM leave_requests lr LEFT JOIN leave_requests rev ON rev.reverses_request_id = lr.id WHERE lr.reverses_request_id IS NULL`, projecting `(rev.id IS NOT NULL) AS reversed` and `rev.cancelled_at AS reversed_at` (mapped with `.toISOString()`, `null` when absent). That `WHERE lr.reverses_request_id IS NULL` IS the reversal-exclusion rule and it lives HERE and nowhere else. Qualify every existing filter (status, leaveTypeCode, startDateFrom/To, endDateFrom/To, employeeIds) and the `ORDER BY start_date DESC` with the `lr.` alias. Do NOT join `employees` — the display name is not this repository's business (binding owner rule 2026-11-29 #4: the naming policy lives in the employee module, not in the leave repository's SQL). `create`, `findById`, `update`, `findByReversesRequestId` are unchanged.\n3. `src/modules/employee/employee.service.interface.ts` and 4. `src/modules/employee/employee.service.ts` — add the employee-owned display-name helper `getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>` to `IEmployeeService` and implement it in `EmployeeService`, returning `firstName + ' ' + lastName` per id. The naming policy lives in the employee module and nowhere else. Implement it with the EXISTING `IEmployeeRepository.findById` (no repository change, so no ripple into the employee tests).\n5. `src/modules/leave/leave.service.ts` — `ILeaveService.list` / `LeaveService.list` now return `Promise<LeaveRequestListItem[]>`. Keep the existing role-scoped visibility EXACTLY as it is (EMPLOYEE → own only; MANAGER → own plus direct reports via `getEmployeesByManagerId`, one level, not transitive; ADMIN → all). After `repository.findByQuery(query)` returns, collect the DISTINCT `employeeId`s and call `this.employeeService.getEmployeeNamesByIds(ids)` ONCE, then attach `employeeName` to each row — no per-row fetch. `getById`, `getHistory`, `create`, `submit`, `approve`, `reject`, `cancel` are unchanged: `GET /leaves/:id` deliberately does NOT carry `reversed`/`reversedAt`/`employeeName`.\n6. `src/modules/leave/index.ts` — export `LeaveRequestListItem` from `./leave.model` alongside the existing exports.\n7. `tests/unit/modules/leave/leave.service.test.ts` — update `FakeLeaveRepository.findByQuery` to the new return type and `FakeEmployeeService` to implement `getEmployeeNamesByIds`; add unit tests asserting (a) `list` returns one row per request with `reversed`/`reversedAt`/`employeeName` attached, (b) `reversed` is true iff a reversal row exists and `reversedAt` is that row's `cancelled_at` as an ISO-8601 UTC string — and may be `null` even when `reversed` is true, (c) the employee helper is called once with the distinct ids, (d) the existing role-scoped visibility is unchanged.\n\nNo route change: `src/modules/leave/leave.routes.ts` already returns whatever `leaveService.list` returns — read it, do not edit it. `GET /leaves/:id` and `GET /leaves/:id/history` are unchanged, and the reversal row stays in the database and in the audit trail (GP-008). This phase adds NO `SUM` of leave days anywhere.",
      "dependencies": [],
      "architecture": "Module boundaries are binding for file placement: `LeaveRequest`, `LeaveRequestListItem`, `ILeaveRepository`, `PgLeaveRequestRepository`, `ILeaveService`, `LeaveService` and the reversal-exclusion rule in `PgLeaveRequestRepository.findByQuery` are owned by the `leave` module at `src/modules/leave/`; `Employee`, `IEmployeeRepository`, `PgEmployeeRepository`, `IEmployeeService`, `EmployeeService` and the `employees` table with its `first_name`/`last_name` columns are owned by the `employee` module at `src/modules/employee/`. Every file above is created under its owning module's declared path — nothing is relocated into `src/shared/types/`. `reversesRequestId` stays on the leave-owned `LeaveRequest`/`LeaveRequestListItem` and is NOT promoted to `src/shared/types/`. Dependency direction is unchanged: `leave -> employee` already exists in the dependency map; no new edge is added. The employee display name is derived by the employee-owned helper the leave service calls (binding owner rule 2026-11-29 #4) — the leave repository's SQL never reads the `employees` table.",
      "acceptance": [
        "`GET /leaves` returns exactly one row per request: a row whose `reversesRequestId` is non-null (a GP-008 reversal row) never appears in the result.",
        "Every returned row carries `reversed: boolean` and `reversedAt: string | null`; `reversed` is true iff a reversal row exists for that request, and `reversedAt` is that reversal row's `cancelled_at` as an ISO-8601 UTC string — `null` when no reversal row exists, and legitimately `null` even when `reversed` is true.",
        "Every returned row carries `employeeName` equal to `firstName + ' ' + lastName`, derived by the employee-owned helper `IEmployeeService.getEmployeeNamesByIds` — the leave repository's SQL contains no join to `employees`.",
        "The original APPROVED row's own `status` is unchanged by the projection (GP-008): a cancelled-after-approval request still reads APPROVED, with `reversed: true`.",
        "`GET /leaves/:id` and `GET /leaves/:id/history` are byte-identical to before — no `reversed`, `reversedAt` or `employeeName` on the single-request read, and the reversal row is still present in the trail.",
        "Role-scoped visibility is unchanged: EMPLOYEE sees only their own requests, MANAGER their own plus direct reports (one level), ADMIN all.",
        "No `SUM` of leave days is added anywhere; the reversal exclusion exists only in `PgLeaveRequestRepository.findByQuery`.",
        "`npm run build` and `npx jest` pass, including the updated `tests/unit/modules/leave/leave.service.test.ts`."
      ],
      "reads_files": [
        "src/modules/leave/leave.model.ts",
        "src/modules/leave/leave.repository.ts",
        "src/modules/leave/leave.service.ts",
        "src/modules/leave/leave.routes.ts",
        "src/modules/leave/index.ts",
        "src/modules/employee/employee.service.interface.ts",
        "src/modules/employee/employee.service.ts",
        "src/modules/employee/employee.repository.interface.ts",
        "src/modules/employee/index.ts",
        "src/shared/types/index.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ],
      "writes_files": [
        "src/modules/leave/leave.model.ts",
        "src/modules/leave/leave.repository.ts",
        "src/modules/leave/leave.service.ts",
        "src/modules/leave/index.ts",
        "src/modules/employee/employee.service.interface.ts",
        "src/modules/employee/employee.service.ts",
        "tests/unit/modules/leave/leave.service.test.ts"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Web: wire type, transport and the one display rule",
      "scope": "Web root only (`web/`). Land the wire type, the transport signature and the ONE display rule BEFORE any page consumes them, so both pages later consume one implementation rather than each growing its own.\n\nPrimary files (approximately 5):\n1. `web/src/shared/types/index.ts` — add `LeaveRequestListItem` with EXACTLY these fields: id, employeeId, employeeName, leaveTypeCode, startDate, endDate, requestedDays, reason, status, approverId, approvalComment, submittedAt, decidedAt, cancelledBy, cancelledAt, reversesRequestId, reversed, reversedAt. `reversed: boolean`; `reversedAt: string | null` (the ISO-8601 UTC string exactly as it crosses the wire — do not convert it to a `Date`). Leave `LeaveRequestView` byte-identical: it deliberately does NOT carry `reversed`/`reversedAt`/`employeeName`.\n2. `web/src/infrastructure/api/api-client.ts` — `IApiClient.getLeaves` and `ApiClient.getLeaves` now return `Promise<LeaveRequestListItem[]>`. `getLeave`, `createLeave`, `submitLeave`, `approveLeave`, `rejectLeave`, `cancelLeave` keep returning `LeaveRequestView` — unchanged.\n3. `web/src/modules/leave/leave.service.ts` — `ILeaveService.list` and `LeaveService.list` now return `Promise<LeaveRequestListItem[]>`; still a verbatim delegation to `apiClient.getLeaves()`.\n4. `web/src/modules/leave/leave.status.ts` (NEW) — export `getLeaveStatusLabel(status: LeaveStatus, reversed: boolean): LeaveStatus`, the ONE display rule: return `LeaveStatus.CANCELLED` when `reversed` is true, otherwise return `status` verbatim. Owner ruling 2026-11-29: a reversed row displays as the CANCELLED status rendered exactly like every other status renders today (the raw enum); an in-place CANCELLED request is unchanged; NO status is relabelled and no human-readable label is introduced. The derived per-row display state is `LeaveRowDisplayState { label }` carrying that value — derived per render, never persisted.\n5. `web/src/modules/leave/index.ts` — re-export `getLeaveStatusLabel` (and the `LeaveRowDisplayState` type) alongside the existing exports.\n\nTests this phase must also carry (the signature change forces the two fixture updates, and the rule needs its own coverage):\n- `web/src/modules/leave/leave.status.test.ts` (NEW) — unit tests for the rule: `reversed: true` → `LeaveStatus.CANCELLED`; `reversed: false` → the status verbatim, including an in-place `CANCELLED` row.\n- `web/src/modules/leave/leave.service.test.ts` — its `vi.fn<IApiClient['getLeaves']>` mock currently resolves `LeaveRequestView[]`; update it to `LeaveRequestListItem[]` so `cd web && npx tsc --noEmit` stays green.\n- `web/src/modules/approvals/approvals.service.test.ts` — its `vi.fn<ILeaveService['list']>` mock currently resolves `LeaveRequestView[]`; update the fixture to `LeaveRequestListItem[]` for the same reason. This is a mechanical type fix only — the queue's behaviour is Phase 3's.\n\nDo NOT touch `web/src/presentation/pages/LeaveListPage.tsx` or `web/src/presentation/pages/ApprovalsPage.tsx` in this phase — both are Phase 4.",
      "dependencies": [
        "Phase 1 — Backend: reversal-aware list row in the leave repository"
      ],
      "architecture": "Module boundaries are binding for file placement: `LeaveRequestListItem`, `LeaveRequestView`, `EmployeeProfile`, `LeaveStatus`, `LeaveTypeCode` and `EmployeeRole` are owned by `web-shared-types` at `web/src/shared/types/`; `IApiClient`, `ApiClient`, `ApiError`, `ITokenStorage`, `TokenStorage` by `web-infrastructure-api` at `web/src/infrastructure/api/`; `ILeaveService`, `LeaveService` and `getLeaveStatusLabel` (the ONE display rule) by `web-leave` at `web/src/modules/leave/`. Every file above sits under its owning module's declared path. Dependency direction is unchanged and must not be short-circuited: `web-leave -> web-infrastructure-api -> web-shared-types`; the web modules reach the API through `web-infrastructure-api` and nothing else. `getLeaveStatusLabel` is the single home of the \"a reversed request displays as CANCELLED\" rule — no page may grow its own copy.",
      "acceptance": [
        "`web/src/shared/types/index.ts` exports `LeaveRequestListItem` with exactly the canonical field set, and `LeaveRequestView` is unchanged (no `reversed`, `reversedAt` or `employeeName` on it).",
        "`IApiClient.getLeaves` / `ApiClient.getLeaves` and `ILeaveService.list` / `LeaveService.list` all return `LeaveRequestListItem[]`; every other transport and service method still returns `LeaveRequestView`.",
        "`getLeaveStatusLabel(status, reversed)` returns `LeaveStatus.CANCELLED` when `reversed` is true and `status` verbatim otherwise — the raw enum, no relabelling, no human-readable label; an in-place CANCELLED row is unchanged.",
        "`getLeaveStatusLabel` is exported from `web/src/modules/leave/index.ts` and is the only implementation of the rule in the web root.",
        "`cd web && npx tsc --noEmit` passes (the two typed test fixtures are updated in this same phase) and `cd web && npm run test` passes.",
        "No page under `web/src/presentation/pages/` is modified in this phase."
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/infrastructure/api/api-client.ts",
        "web/src/infrastructure/api/index.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.actions.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx"
      ],
      "writes_files": [
        "web/src/shared/types/index.ts",
        "web/src/infrastructure/api/api-client.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/leave.status.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.status.test.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/modules/approvals/approvals.service.test.ts"
      ]
    },
    {
      "index": 2,
      "title": "Phase 3 — Web: approvals queue carries the employee name",
      "scope": "Web root only (`web/`). The approvals queue row carries the employee's display name instead of a truncated id.\n\nFiles (approximately 2, plus one mechanical fixture fix):\n1. `web/src/modules/approvals/approvals.service.ts` — change `ApprovalsQueueItem.employeeName` from `string | null` to `string` and populate it in `ApprovalsService.getQueue()` from the API row (`view.employeeName`) instead of hard-coding `null`. Keep the queue membership rule EXACTLY as it is: `status === LeaveStatus.SUBMITTED && employeeId !== profile.id` (the backend already scopes `GET /leaves` by role; the queue applies SUBMITTED + not-self client-side). Keep `decide()` delegating verbatim to `leaveService.approve`/`reject`. Update the stale doc comment that claims the API exposes no employee name.\n2. `web/src/modules/approvals/approvals.service.test.ts` — replace the assertions that currently expect `employeeName` to be `null` with assertions that the name is taken from the API row; keep the SUBMITTED/non-own membership tests and the `decide` delegation tests as they are.\nPlus the mechanical fixture fix this type change forces: `web/src/presentation/pages/ApprovalsPage.test.tsx`'s `buildQueueItem` fixture currently sets `employeeName: null`, which no longer typechecks — set it to a real name string in this phase. Phase 4 rewrites that file's assertions (the truncated-id and note tests); do not do that here.\n\nThis phase depends on `web/src/shared/types/index.ts` (the `LeaveRequestListItem` type added in Phase 2) and on `web/src/modules/leave/leave.service.ts` (whose `list()` now returns `LeaveRequestListItem[]` in Phase 2) — read both before generating any code that references their types. Do NOT change the queue membership rule, do NOT re-implement the display rule, and do NOT touch `web/src/presentation/pages/ApprovalsPage.tsx` (Phase 4).",
      "dependencies": [
        "Phase 2 — Web: wire type, transport and the one display rule"
      ],
      "architecture": "Module boundaries are binding for file placement: `IApprovalsService`, `ApprovalsService`, `ApprovalsQueueItem` and the queue-membership rule (SUBMITTED and not-self) are owned by `web-approvals` at `web/src/modules/approvals/`; `ApprovalsPage` is owned by `web-presentation-pages` at `web/src/presentation/pages/`. The name travels with the row from the API rather than being fetched per row by the client, so `web-approvals` gains no new dependency: it still reaches the API only through `web-leave` (`ILeaveService.list`) and `web-employee` (`IEmployeeService.getMe`), never `web-infrastructure-api` directly. `ApprovalsQueueItem` stays a derived, never-persisted read model in the approvals module — it is not promoted to `web/src/shared/types/`.",
      "acceptance": [
        "`ApprovalsQueueItem.employeeName` is `string` (not `string | null`) and `ApprovalsService.getQueue()` populates it from the API row's `employeeName` — no hard-coded `null` remains.",
        "Queue membership is unchanged: `status === LeaveStatus.SUBMITTED && employeeId !== profile.id`, with the viewer's identity/role from `employeeService.getMe()` (the JWT is never decoded in the browser).",
        "`decide()` still delegates verbatim to `leaveService.approve`/`reject` and returns the resulting `LeaveRequestView` unchanged.",
        "`web/src/modules/approvals/approvals.service.test.ts` asserts the name comes from the API row instead of asserting `null`.",
        "`cd web && npx tsc --noEmit` passes (the `ApprovalsPage` test fixture is fixed in this same phase) and `cd web && npm run test` passes.",
        "`web/src/presentation/pages/ApprovalsPage.tsx` is not modified in this phase."
      ],
      "reads_files": [
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/modules/approvals/index.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/approvals.service.test.ts",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    },
    {
      "index": 3,
      "title": "Phase 4 — Web: both pages render through the one display rule",
      "scope": "Web root only (`web/`). Both pages that render a leave-request row today consume the ONE display rule from Phase 2 and the name from Phase 3.\n\nFiles (approximately 4):\n1. `web/src/presentation/pages/LeaveListPage.tsx` — type the list state as `LeaveRequestListItem[]` and render each row's status through `getLeaveStatusLabel(request.status, request.reversed)`, imported from `../../modules/leave/index` — never `request.status` directly, and never a second copy of the rule. A reversed row therefore renders `CANCELLED`, exactly the way every other status renders today (the raw enum); an in-place CANCELLED row is unchanged and no status is relabelled.\n2. `web/src/presentation/pages/LeaveListPage.test.tsx` — update the fixtures to `LeaveRequestListItem` and add a test that a row with `reversed: true` renders `CANCELLED` while its own `status` is `APPROVED`, plus a test that a non-reversed row renders its status verbatim.\n3. `web/src/presentation/pages/ApprovalsPage.tsx` — render `item.employeeName` instead of `item.employeeId.slice(0, 8)` (drop the monospace-truncated-id cell), carry the name onto the decided row (the `QueueRow` decided variant gains `employeeName`, taken from the pending item, because the post-decision `LeaveRequestView` has no name), render the row's status through the same `getLeaveStatusLabel` rule, and delete the `employee names require an API change` note.\n4. `web/src/presentation/pages/ApprovalsPage.test.tsx` — replace the tests that currently assert the truncated monospace id and the note; assert the employee name is rendered and the note is gone. Keep the loading / empty / error / decide-replaces-the-row tests.\n\nThis phase depends on `web/src/modules/leave/leave.status.ts` and `web/src/modules/leave/index.ts` (Phase 2 — read them before generating) and on `web/src/modules/approvals/approvals.service.ts` (Phase 3, whose `ApprovalsQueueItem.employeeName` is now `string`). Do NOT re-implement the display rule in either page, do NOT change the approvals queue membership (SUBMITTED and not-self), and do NOT touch `DashboardPage` — the dashboard renders leave balances, not requests, and is out of scope.",
      "dependencies": [
        "Phase 2 — Web: wire type, transport and the one display rule",
        "Phase 3 — Web: approvals queue carries the employee name"
      ],
      "architecture": "Module boundaries are binding for file placement: `LeaveListPage` and `ApprovalsPage` are owned by `web-presentation-pages` at `web/src/presentation/pages/`; `getLeaveStatusLabel` (the ONE display rule) is owned by `web-leave` at `web/src/modules/leave/`; `ApprovalsQueueItem` and the queue-membership rule by `web-approvals` at `web/src/modules/approvals/`. Both pages consume the rule from `web-leave` — neither re-implements it, and neither branches on `EmployeeRole` (an owned decision of `leave`/`web-leave`). Dependency direction is unchanged: `web-presentation-pages -> web-leave`, `web-presentation-pages -> web-approvals`, `web-presentation-pages -> web-shared-types`. The dashboard renders leave BALANCES, not requests, and is out of scope.",
      "acceptance": [
        "`LeaveListPage` renders each row's status through `getLeaveStatusLabel(request.status, request.reversed)` — a reversed row shows `CANCELLED` while its own `status` is still `APPROVED`, and an in-place CANCELLED row is unchanged.",
        "`ApprovalsPage` renders `item.employeeName` instead of `item.employeeId.slice(0, 8)`; no truncated employee id is rendered anywhere.",
        "The decided row in `ApprovalsPage` keeps the employee name (the `QueueRow` decided variant carries `employeeName` taken from the pending item) and renders its status through the same rule.",
        "The `employee names require an API change` note is gone from `ApprovalsPage`.",
        "Neither page contains a second copy of the display rule — both import `getLeaveStatusLabel` from `web/src/modules/leave/index.ts`.",
        "`cd web && npx tsc --noEmit` passes and `cd web && npm run test` passes, including the updated page tests.",
        "The approvals queue membership (SUBMITTED and not-self) and the dashboard (balances, not requests) are untouched."
      ],
      "reads_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/modules/leave/leave.status.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.service.ts",
        "web/src/modules/approvals/approvals.service.ts",
        "web/src/modules/approvals/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/shared/date/index.ts"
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