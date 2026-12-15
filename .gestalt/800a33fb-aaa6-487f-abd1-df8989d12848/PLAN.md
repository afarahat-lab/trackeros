{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Leave-status label mapping in web-leave, rendered by the leave list",
      "scope": "Dependency root. Extend the EXISTING web/src/modules/leave/leave.display.ts (read it first): beside the existing displayLeaveStatus(status, reversed), add the module-private LEAVE_STATUS_LABELS record typed Record<LeaveStatus, string> with exactly DRAFT -> \"Draft\", SUBMITTED -> \"Submitted\", APPROVED -> \"Approved\", REJECTED -> \"Rejected\", CANCELLED -> \"Cancelled\" — exhaustive over LeaveStatus imported from web/src/shared/types/index.ts, so a sixth LeaveStatus value without a label is a compile error. Export the new public surface: the total pure function leaveStatusLabel(status: LeaveStatus): string that looks the label up from LEAVE_STATUS_LABELS. This is the ONE home for status label text; no service method is added (display concern, not a transport concern) — ILeaveService/LeaveService and IBalanceService/BalanceService are UNCHANGED. Update the EXISTING web/src/modules/leave/index.ts to re-export leaveStatusLabel alongside displayLeaveStatus (and the existing canApproveLeave, getAvailableLeaveActions, validateLeaveRequestInput, ILeaveService/LeaveService, IBalanceService/BalanceService exports). Create web/src/modules/leave/leave.display.test.ts — a NEW co-located Vitest unit test following the pattern of web/src/modules/leave/leave.actions.test.ts — asserting all five LeaveStatus values label correctly plus the reversed composition leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. Then render it in the leave list: update the EXISTING web/src/presentation/pages/LeaveListPage.tsx so each row's status renders as leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) — a reversed row shows \"Cancelled\" — with no label string spelled inline in the page. Update the EXISTING web/src/presentation/pages/LeaveListPage.test.tsx: change the raw-enum assertions (LeaveStatus.CANCELLED / LeaveStatus.REJECTED / etc.) to the label text (\"Submitted\", \"Approved\", \"Rejected\", \"Cancelled\"), keeping the assertions that a reversed row shows \"Cancelled\" and a non-reversed row shows its own status's label. This phase depends on the EXISTING web/src/shared/types/index.ts (LeaveStatus, LeaveRequestListItem with read-only `reversed`) — read it before generating code that references its types; it is unchanged. Approximately 5 files.",
      "dependencies": [],
      "architecture": "Implements the architecture's web-leave extension: LeaveStatusLabelMap lives beside displayLeaveStatus in web/src/modules/leave/leave.display.ts as the module-private LEAVE_STATUS_LABELS record (exhaustive Record<LeaveStatus, string>); its public surface through web/src/modules/leave/index.ts is the exported pure function leaveStatusLabel(status). LabelledLeaveStatus is realized only as the composition expression leaveStatusLabel(displayLeaveStatus(status, reversed)) — no new nominal type. web-shared-types is unchanged. First half of web-presentation-pages: LeaveListPage renders the composition; its test asserts label text.",
      "acceptance": [
        "leaveStatusLabel is exported from web/src/modules/leave/index.ts and returns \"Draft\" / \"Submitted\" / \"Approved\" / \"Rejected\" / \"Cancelled\" for the five LeaveStatus values",
        "LEAVE_STATUS_LABELS stays module-private in web/src/modules/leave/leave.display.ts and is typed Record<LeaveStatus, string> (exhaustive — a sixth LeaveStatus value is a compile error)",
        "web/src/modules/leave/leave.display.test.ts (Vitest) covers all five values plus leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders each row via leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed row shows \"Cancelled\"; no label string is spelled inline in the page",
        "web/src/presentation/pages/LeaveListPage.test.tsx asserts label text instead of raw enum values",
        "No API response, stored status, or ?status= filter changes; web/src/shared/types/index.ts and the leave services are untouched",
        "web/ lint (ESLint), typecheck (tsc --noEmit) and Vitest unit tests pass in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.actions.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/shared/types/index.ts"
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
      "title": "Phase 2 — Detail and approvals pages render the label",
      "scope": "This phase depends on Phase 1's web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts — read both before generating any code that references leaveStatusLabel; index.ts already re-exports it beside displayLeaveStatus. No new module code is written in this phase. Update the EXISTING web/src/presentation/pages/LeaveDetailPage.tsx: the Status line renders leaveStatusLabel(request.status) — the STORED status only, because GET /leaves/:id carries no `reversed` and stays unchanged; do NOT add a displayLeaveStatus composition or reversal handling here. Update the EXISTING web/src/presentation/pages/LeaveDetailPage.test.tsx: the 'Status: SUBMITTED'-style raw-enum assertion becomes the label text (e.g. \"Submitted\"). Update the EXISTING web/src/presentation/pages/ApprovalsPage.tsx: queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)) — exactly the composition the page already applies — with no label string spelled inline in the page. Update the EXISTING web/src/presentation/pages/ApprovalsPage.test.tsx: the SUBMITTED/APPROVED/REJECTED assertions become \"Submitted\"/\"Approved\"/\"Rejected\". web/src/modules/approvals/ is UNCHANGED: IApprovalsService/ApprovalsService keep getQueue() and decide(requestId, action), and ApprovalsQueueItem keeps its read-only `reversed` projection field, which the page feeds through displayLeaveStatus before labelling. DashboardPage, LoginPage, RequestLeavePage and their tests are UNCHANGED (they render no leave status). Approximately 4 files.",
      "dependencies": [
        "Phase 1 — Leave-status label mapping in web-leave, rendered by the leave list"
      ],
      "architecture": "Completes web-presentation-pages per the architecture: LeaveDetailPage.tsx renders leaveStatusLabel(request.status) on the stored status (GET /leaves/:id carries no `reversed` and stays unchanged); ApprovalsPage.tsx renders queue rows as leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows as leaveStatusLabel(displayLeaveStatus(view.status, false)); the three existing Vitest page tests assert label text instead of raw enums. web-approvals is unchanged — ApprovalsQueueItem keeps its read-only `reversed`, which the page feeds through displayLeaveStatus before labelling.",
      "acceptance": [
        "LeaveDetailPage's Status line renders leaveStatusLabel(request.status) — the stored status, with no reversal composition and no change to GET /leaves/:id usage",
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)); no label string is spelled inline in the page",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx and web/src/presentation/pages/ApprovalsPage.test.tsx assert label text (\"Submitted\", \"Approved\", \"Rejected\", \"Cancelled\") instead of raw enum values",
        "web/src/modules/approvals/ (IApprovalsService/ApprovalsService, ApprovalsQueueItem, index.ts) is byte-unchanged",
        "DashboardPage, LoginPage, RequestLeavePage and their tests are untouched",
        "web/ lint (ESLint), typecheck (tsc --noEmit) and Vitest unit tests pass in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    }
  ]
}