{
  "phases": [
    {
      "index": 0,
      "title": "Label map in web-leave beside displayLeaveStatus, rendered by LeaveListPage",
      "scope": "Add the ONE total LeaveStatus→label map to the web-leave module and render it from the leave list page. Approximately 5 files.\n\n1. web/src/modules/leave/leave.display.ts — ADD the new export `leaveStatusLabel(status: LeaveStatus): string` BESIDE the existing `displayLeaveStatus` (do not change `displayLeaveStatus` in any way). Implement it as an exhaustive `Record<LeaveStatus, string>` lookup, total over all five members, no more, no fewer, with no fallback value: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. Import `LeaveStatus` from the EXACT existing path `../../shared/types/index` (web/src/shared/types/index.ts) — this feature adds NO new type to shared types. Presentation vocabulary only: never persisted, never sent to or received from the API, never written into a status field, never used as a filter value.\n2. web/src/modules/leave/index.ts — re-export `leaveStatusLabel` beside the existing `displayLeaveStatus` export so pages import it through the module's public entry point.\n3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (web tests run under Vitest, not Jest): assert all five LeaveStatus values map to their exact labels, plus the reversed case — `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))` returns 'Cancelled' (displayLeaveStatus applied first, its result labelled).\n4. web/src/presentation/pages/LeaveListPage.tsx — change line 53 to render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` instead of the bare `displayLeaveStatus(...)` call; import `leaveStatusLabel` from '../../modules/leave/index' (the existing import at line 3 already pulls `displayLeaveStatus` from there). A reversed row must show 'Cancelled'. No label literal may be spelled in the page and no raw LeaveStatus value may reach the DOM.\n5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing Vitest tests to assert the human-readable labels ('Submitted', 'Approved', 'Cancelled', …) instead of raw enum values; keep/extend the existing assertion that a reversed row does not show 'APPROVED' and now shows 'Cancelled'.\n\nThis phase depends on these EXISTING files — read them before generating: web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem with its `reversed` flag), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. Unchanged and out of scope: leave.service.ts, leave.actions.ts, leave.validation.ts, balance.service.ts and their tests — no service interface gains a method; no API response, stored status, or `?status=` filter changes.",
      "dependencies": [],
      "architecture": "web-leave gains `leaveStatusLabel` in leave.display.ts beside the unchanged `displayLeaveStatus`, re-exported from index.ts, unit-tested total over all five LeaveStatus values plus the reversed case; LeaveListPage renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` so a reversed row shows 'Cancelled'. web-shared-types is unchanged (LeaveStatus, LeaveRequestListItem already exist there).",
      "acceptance": [
        "leaveStatusLabel is declared in web/src/modules/leave/leave.display.ts beside displayLeaveStatus, as an exhaustive Record<LeaveStatus, string> mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' with no fallback",
        "leaveStatusLabel is re-exported from web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts covers all five LeaveStatus values and the reversed case (displayLeaveStatus applied first, its result labelled → 'Cancelled')",
        "LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts the human-readable labels and no raw enum value reaches the DOM",
        "displayLeaveStatus, all services (leave.service.ts, leave.actions.ts, leave.validation.ts, balance.service.ts), shared types and every API response are unchanged",
        "Vitest suite, typecheck and lint pass in CI"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ]
    },
    {
      "index": 1,
      "title": "ApprovalsPage (queue and decided rows) and LeaveDetailPage render the label",
      "scope": "Render the Phase 1 label map from the remaining two pages. Approximately 4 files, all under web/src/presentation/pages/ (the web-presentation-pages module). No new types, no new module, no new dependency edge — this phase only consumes Phase 1's export through the existing web-presentation-pages → web-leave edge.\n\n1. web/src/presentation/pages/ApprovalsPage.tsx — label BOTH row kinds through the web-leave map: the queue rows (line 141) become `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` (ApprovalsQueueItem carries the `reversed` projection flag), and the decided rows (line 123) become `leaveStatusLabel(displayLeaveStatus(view.status, false))` — the LeaveRequestView's own STORED status, which carries no `reversed` field. Import `leaveStatusLabel` from '../../modules/leave/index' (the existing import at line 9 already pulls `displayLeaveStatus` from there). No label literal spelled in the page, no raw LeaveStatus value in the DOM.\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing Vitest tests to assert the labels the rows now show ('Submitted' in the queue, the decided row's stored-status label, 'Cancelled' for a reversed queue item) instead of raw enum values.\n3. web/src/presentation/pages/LeaveDetailPage.tsx — change line 104 from `Status: {request.status}` to `Status: {leaveStatusLabel(request.status)}` — the STORED status only, because GET /leaves/:id carries no reversal data and stays unchanged (LeaveRequestView has no `reversed` field; do not pass one). Import `leaveStatusLabel` from '../../modules/leave/index'.\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the existing Vitest assertion at line 259 (`'Status: SUBMITTED'`) and its siblings to assert the labels ('Status: Submitted', 'Status: Draft', etc.).\n\nThis phase depends on Phase 1's export — read web/src/modules/leave/index.ts and web/src/modules/leave/leave.display.ts (which define `leaveStatusLabel` and the unchanged `displayLeaveStatus`) before generating any code that references them. It also depends on these EXISTING files — read them first: web/src/shared/types/index.ts (LeaveStatus, LeaveRequestView, LeaveRequestListItem, ApprovalsQueueItem shapes), web/src/presentation/pages/ApprovalsPage.tsx, web/src/presentation/pages/ApprovalsPage.test.tsx, web/src/presentation/pages/LeaveDetailPage.tsx, web/src/presentation/pages/LeaveDetailPage.test.tsx. Unchanged and out of scope: every API response, the stored status, the `?status=` filter, web/src/modules/approvals/, and all services.",
      "dependencies": [
        "Label map in web-leave beside displayLeaveStatus, rendered by LeaveListPage"
      ],
      "architecture": "Consumes Phase 1's `leaveStatusLabel` export from web/src/modules/leave/index.ts via the existing web-presentation-pages → web-leave edge. ApprovalsPage labels queue rows through `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` and decided rows through the view's own stored status; LeaveDetailPage labels the STORED status (GET /leaves/:id carries no reversal data and stays unchanged). Each page's existing test is updated to assert the label it now shows. No page spells a label literal and no page renders a raw LeaveStatus value.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)); a reversed queue item shows 'Cancelled'",
        "ApprovalsPage decided rows render the label of the LeaveRequestView's own stored status",
        "LeaveDetailPage renders 'Status: <label>' from the STORED status only, with no reversal input",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the human-readable labels ('Submitted', 'Cancelled', 'Status: Submitted', …) instead of raw enum values",
        "No page spells a label literal and no raw LeaveStatus value reaches the DOM on any of the three pages",
        "All APIs, stored statuses, the ?status= filter, web/src/modules/approvals/ and all services are unchanged",
        "Vitest suite, typecheck and lint pass in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ]
    }
  ]
}