{
  "phases": [
    {
      "index": 0,
      "title": "Label mapping in web-leave (one home, exhaustive unit test) + leave list renders it",
      "scope": "Establish the single home for status labels in the web leave module, then wire the first consumer. (1) Modify web/src/modules/leave/leave.display.ts — read it first; it currently holds displayLeaveStatus(status, reversed), which stays UNCHANGED. Add leaveStatusLabel(status: LeaveStatus): string as a total function over the enum, backed by an exhaustive Record<LeaveStatus, string> constant (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') so a missing key is a compile error; import LeaveStatus from '../../shared/types/index' as the file already does. (2) Modify web/src/modules/leave/index.ts to export leaveStatusLabel beside the existing displayLeaveStatus export — this module barrel is the only import path pages use. (3) Create web/src/modules/leave/leave.display.test.ts, a NEW Vitest unit test (colocated, matching the existing *.test.ts convention in this module) covering all five labels plus the reversed case: leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. (4) Modify web/src/presentation/pages/LeaveListPage.tsx — read it first; it currently renders the raw enum via displayLeaveStatus(request.status, request.reversed). Change the row to render leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)), importing leaveStatusLabel from '../../modules/leave/index' (the same import it already uses for displayLeaveStatus and ILeaveService). (5) Update web/src/presentation/pages/LeaveListPage.test.tsx — read it first; its assertions use the raw enum (e.g. expect(row).toHaveTextContent(LeaveStatus.CANCELLED)). Update them to assert the labels: a reversed APPROVED row shows 'Cancelled' (and not 'Approved'), a non-reversed REJECTED row shows 'Rejected', an in-place CANCELLED row shows 'Cancelled'. This phase depends on existing files only — no file from a later phase. Approximately 5 files (2 modified in web-leave, 1 new test in web-leave, 1 modified page + 1 modified test in web-presentation-pages).",
      "dependencies": [],
      "architecture": "web-leave owns the ONE home for status display: web/src/modules/leave/leave.display.ts keeps the existing displayLeaveStatus(status, reversed) unchanged and gains NEW leaveStatusLabel(status) — the total function DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', backed by an exhaustive Record<LeaveStatus, string> so exhaustiveness is compiler-enforced. web/src/modules/leave/index.ts exports leaveStatusLabel beside displayLeaveStatus and is the only import path pages use. web-presentation-pages owns LeaveListPage, which renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) — a reversed row shows 'Cancelled'. LeaveStatus stays the STORED enum in web/src/shared/types/ (unchanged); reversed/reversedAt stay render-time-only projection data. No service method is added; no API response, stored status, or ?status= filter changes.",
      "acceptance": [
        "leaveStatusLabel maps all five LeaveStatus values: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'",
        "leaveStatusLabel is backed by an exhaustive Record<LeaveStatus, string> so a missing key is a compile error under strict TypeScript",
        "New Vitest unit test web/src/modules/leave/leave.display.test.ts covers all five labels and the reversed case leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "web/src/modules/leave/index.ts exports leaveStatusLabel beside displayLeaveStatus; no page imports from leave.display.ts directly",
        "LeaveListPage renders the label, not the enum: a reversed APPROVED row shows 'Cancelled', a non-reversed REJECTED row shows 'Rejected', an in-place CANCELLED row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts the human-readable labels and passes under Vitest; lint (ESLint) + typecheck (tsc --noEmit) + unit tests pass in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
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
      "title": "Approvals and detail pages render the label",
      "scope": "Wire the remaining two consumers to the label mapping built in Phase 1. This phase depends on web/src/modules/leave/index.ts and web/src/modules/leave/leave.display.ts from Phase 1 — read both before generating any code that references leaveStatusLabel or displayLeaveStatus; leaveStatusLabel is already exported from the module barrel, so no web-leave file is modified here. (1) Modify web/src/presentation/pages/ApprovalsPage.tsx — read it first; it currently renders the raw enum via displayLeaveStatus in two places. Change the pending/queue row to render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and the decided row to render leaveStatusLabel(displayLeaveStatus(view.status, false)), importing leaveStatusLabel from '../../modules/leave/index' (the same import it already uses for displayLeaveStatus). (2) Update web/src/presentation/pages/ApprovalsPage.test.tsx — read it first; assertions like expect(await screen.findByText(LeaveStatus.CANCELLED)) use the raw enum. Update them to the labels: a reversed pending row shows 'Cancelled' (and not 'Submitted'), an approved decision shows 'Approved', a rejected decision shows 'Rejected'. (3) Modify web/src/presentation/pages/LeaveDetailPage.tsx — read it first; it renders the raw enum at 'Status: {request.status}'. Change it to 'Status: {leaveStatusLabel(request.status)}', importing leaveStatusLabel from '../../modules/leave/index'. Do NOT wrap it in displayLeaveStatus: GET /leaves/:id carries no reversal information and stays unchanged, so the STORED status is what gets labelled. Leave the actionLabels record (Submit/Cancel/Approve/Reject buttons) untouched — it is action vocabulary, not status labels. (4) Update web/src/presentation/pages/LeaveDetailPage.test.tsx — read it first; the assertion expect(screen.getByText('Status: SUBMITTED')) must become 'Status: Submitted'. Approximately 4 files, all in web/src/presentation/pages/ (2 modified pages + 2 updated tests).",
      "dependencies": [
        "Label mapping in web-leave (one home, exhaustive unit test) + leave list renders it"
      ],
      "architecture": "web-presentation-pages owns the remaining two consumers. ApprovalsPage labels queue rows via displayLeaveStatus(item.status, item.reversed) and decided rows via displayLeaveStatus(view.status, false), each result passed through leaveStatusLabel imported from the web-leave module barrel (web/src/modules/leave/index.ts — the only import path). LeaveDetailPage labels the STORED request.status directly through leaveStatusLabel with no displayLeaveStatus call, because GET /leaves/:id carries no reversal information and stays unchanged. The no-local-labels rule holds: no page spells a status label itself; actionLabels (Submit/Cancel/Approve/Reject buttons) is action vocabulary, not status labels, and stays untouched. LeaveStatus stays the STORED enum; reversed/reversedAt stay render-time-only projection data; no service method, API response, or ?status= filter changes.",
      "acceptance": [
        "ApprovalsPage labels queue rows via leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) — a reversed pending row shows 'Cancelled'",
        "ApprovalsPage labels decided rows via leaveStatusLabel(displayLeaveStatus(view.status, false)) — an approved decision shows 'Approved', a rejected one 'Rejected'",
        "LeaveDetailPage labels the STORED request.status directly via leaveStatusLabel(request.status) with NO displayLeaveStatus call — GET /leaves/:id carries no reversal information and stays unchanged",
        "No page spells a status label itself; actionLabels (Submit/Cancel/Approve/Reject buttons) is action vocabulary, not status labels, and stays untouched",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the human-readable labels (e.g. 'Status: Submitted' instead of 'Status: SUBMITTED') and pass under Vitest",
        "lint (ESLint) + typecheck (tsc --noEmit) + unit tests pass in CI; no API response, stored status, or ?status= filter changed"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.ts",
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