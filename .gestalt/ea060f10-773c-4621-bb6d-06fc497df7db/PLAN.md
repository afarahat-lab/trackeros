{
  "phases": [
    {
      "index": 0,
      "title": "Leave-status label mapping and the leave list",
      "scope": "Add the ONE canonical status-label mapping beside the existing display rule in the web leave module, then wire its first consumer (the leave list). Approximately 5 files.\n\n1. web/src/modules/leave/leave.display.ts — ADD `labelLeaveStatus(status: LeaveStatus): string` beside the existing `displayLeaveStatus(status, reversed)` (do not touch displayLeaveStatus). Total over all five LeaveStatus values: DRAFT -> \"Draft\", SUBMITTED -> \"Submitted\", APPROVED -> \"Approved\", REJECTED -> \"Rejected\", CANCELLED -> \"Cancelled\". It labels the RESULT of the reversal projection: callers compose `labelLeaveStatus(displayLeaveStatus(status, reversed))`. Pure, stateless, no label stored anywhere.\n2. web/src/modules/leave/index.ts — export `labelLeaveStatus` beside the existing `displayLeaveStatus` export (the ONLY export change to this file).\n3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test beside the source, matching the web/src/modules/leave/leave.actions.test.ts convention: cover all five labels and the reversed composition `labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.\n4. web/src/presentation/pages/LeaveListPage.tsx — change line 53 from the bare `displayLeaveStatus(request.status, request.reversed)` to `labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))`, importing labelLeaveStatus from '../../modules/leave/index'. A reversed row (status APPROVED, reversed true) now shows \"Cancelled\". No label string is spelled in the page.\n5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing assertions that expect raw enum text (e.g. `LeaveStatus.CANCELLED`, `LeaveStatus.REJECTED`) to expect the labels (\"Cancelled\", \"Rejected\", \"Submitted\"); keep the reversed-row case asserting \"Cancelled\" and NOT \"Approved\".\n\nThis phase depends on the EXISTING web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem with its `reversed: boolean` field) — read it before generating any code that references these types. No API change, no wire-type change, no label field added to any type, `?status=` filter untouched.",
      "dependencies": [],
      "architecture": "Establishes LeaveStatusLabel (canonical accessor `labelLeaveStatus(status: LeaveStatus): string`) in web-leave's leave.display.ts beside displayLeaveStatus, exported through the module index, proven by a new unit test covering all five values plus the reversed composition; then wires the first consumer, LeaveListPage, so the binding acceptance criterion — a reversed request on the leave list shows \"Cancelled\" — is met in the same phase. Touches web-leave and web-presentation-pages (2 modules, within the cap).",
      "acceptance": [
        "labelLeaveStatus exists in web/src/modules/leave/leave.display.ts beside displayLeaveStatus and maps all five LeaveStatus values to exactly Draft/Submitted/Approved/Rejected/Cancelled",
        "labelLeaveStatus is exported from web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts covers all five labels and labelLeaveStatus(displayLeaveStatus(APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders labelLeaveStatus(displayLeaveStatus(request.status, request.reversed)) and a reversed row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts labels, not raw enum values",
        "No API, wire-type, or stored-status change; Vitest suite passes"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.actions.test.ts",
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
      "title": "Approvals page and leave detail page render labels",
      "scope": "Wire the remaining two consumers of the phase-1 label mapping. Approximately 4 files, all under web-presentation-pages; no new module, service, or API change.\n\nThis phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read both before generating any code that references `labelLeaveStatus` (it is exported from the module index beside displayLeaveStatus). Also read the existing web/src/shared/types/index.ts for LeaveStatus, LeaveRequestView and ApprovalsQueueItem.\n\n1. web/src/presentation/pages/ApprovalsPage.tsx — queue rows (line ~141): wrap the existing `displayLeaveStatus(item.status, item.reversed)` in `labelLeaveStatus(...)`; decided rows (line ~123): wrap the existing `displayLeaveStatus(view.status, false)` expression in `labelLeaveStatus(...)`. Import labelLeaveStatus from '../../modules/leave/index'. No label string is spelled in the page.\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing status assertions to expect the labels (\"Submitted\" for queue rows, \"Approved\"/\"Rejected\" for decided rows) instead of raw enum values.\n3. web/src/presentation/pages/LeaveDetailPage.tsx — change line 104 from the raw `{request.status}` to `labelLeaveStatus(displayLeaveStatus(request.status, false))` over the STORED status: GET /leaves/:id carries no reversal information and stays unchanged, so `reversed` is always false here. Import labelLeaveStatus from '../../modules/leave/index'.\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the existing status assertion to expect the label (e.g. \"Submitted\") instead of the raw enum value.\n\nThe `?status=` filter, every API response, and the stored status are unchanged; this is a render-time presentation change only.",
      "dependencies": [
        "Leave-status label mapping and the leave list"
      ],
      "architecture": "The remaining two consumers of the phase-1 mapping. Bound forcing the split: the at-most-5-files-per-phase rule (HARNESS.json planner.maxFilesPerPhase: 5) — the feature touches 9 files, phase 1 already carries 5, and the remaining 4 cannot join it without breaching the bound. Dependency-ordered after phase 1, whose exported labelLeaveStatus these pages call. Queue rows and decided rows label their existing displayLeaveStatus result; the detail page labels the STORED status (GET /leaves/:id carries no reversal information and stays unchanged). Touches only web-presentation-pages (1 module, within the cap).",
      "acceptance": [
        "ApprovalsPage queue rows render labelLeaveStatus(displayLeaveStatus(item.status, item.reversed)) and decided rows render labelLeaveStatus over their existing displayLeaveStatus(view.status, false) expression",
        "No label string is spelled in ApprovalsPage.tsx or LeaveDetailPage.tsx — both obtain labels only via the phase-1 export",
        "LeaveDetailPage renders labelLeaveStatus(displayLeaveStatus(request.status, false)) over the STORED status; GET /leaves/:id is unchanged",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert labels, not raw enum values",
        "No API, wire-type, or stored-status change; Vitest suite passes"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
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