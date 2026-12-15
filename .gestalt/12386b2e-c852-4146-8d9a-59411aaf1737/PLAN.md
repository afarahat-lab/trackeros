{
  "phases": [
    {
      "index": 0,
      "title": "Leave-status label mapping in web-leave + leave list renders labels",
      "scope": "Add the human-readable status label surface to the web leave module and make the leave list render it. Approximately 5 files.\n\nEXISTING FILES TO READ FIRST (this phase edits them in place): web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. Also read web/src/shared/types/index.ts for the canonical LeaveStatus enum (DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED) — it is UNCHANGED by this feature.\n\n1. web/src/modules/leave/leave.display.ts — KEEP displayLeaveStatus(status, reversed) exactly as it is (the reversed → CANCELLED rule, unchanged). ADD beside it: a private module-level constant LEAVE_STATUS_LABELS typed Record<LeaveStatus, string> with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' — compile-time exhaustive, so a sixth value added to LeaveStatus fails to compile. Its public face is the exported function leaveStatusLabel(status: LeaveStatus): string returning LEAVE_STATUS_LABELS[status] — mirroring how displayLeaveStatus is the public face of the reversal rule. This file is the ONE home of the status display surface; no label may be spelled anywhere else.\n\n2. web/src/modules/leave/index.ts — extend the existing export of './leave.display' to also export leaveStatusLabel beside displayLeaveStatus. This barrel is the module's public surface; pages import through it.\n\n3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (test framework for web/ is Vitest per HARNESS.json) covering all five labels and the reversed case: leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. The existing displayLeaveStatus tests in web/src/modules/leave/leave.service.test.ts stay put and must still pass unchanged — do not move or edit them.\n\n4. web/src/presentation/pages/LeaveListPage.tsx — import leaveStatusLabel from '../../modules/leave/index' and change the row status render from displayLeaveStatus(request.status, request.reversed) to leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)). No label literal in the page.\n\n5. web/src/presentation/pages/LeaveListPage.test.tsx — update the status assertions to the labels: the reversed APPROVED row shows 'Cancelled' (and not 'Approved' or 'APPROVED'); the non-reversed REJECTED row shows 'Rejected'; the in-place CANCELLED row shows 'Cancelled'.\n\nThis is a web presentation change only: no API response, no stored status, no LeaveRequestView/LeaveRequestListItem field, and no ?status= filter changes.",
      "dependencies": [],
      "architecture": "The label mapping lives in ONE place: web/src/modules/leave/leave.display.ts, side by side with the existing displayLeaveStatus. The private total record LEAVE_STATUS_LABELS: Record<LeaveStatus, string> makes a sixth LeaveStatus value a compile error; its public face is the exported leaveStatusLabel(status). The module barrel (web/src/modules/leave/index.ts) exports leaveStatusLabel beside displayLeaveStatus, and every page renders a status through the composition leaveStatusLabel(displayLeaveStatus(status, reversed)) — the reversal rule applied first, its result labelled. web-shared-types (web/src/shared/types/) is untouched: LeaveStatus, LeaveRequestView and LeaveRequestListItem keep their exact shapes, and `reversed` stays a list-only projection field that never reaches LeaveRequestView or GET /leaves/:id.",
      "acceptance": [
        "leaveStatusLabel returns 'Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled' for each of the five LeaveStatus values",
        "LEAVE_STATUS_LABELS is a private module-level Record<LeaveStatus, string> in web/src/modules/leave/leave.display.ts, so adding a sixth LeaveStatus value fails to compile",
        "displayLeaveStatus in web/src/modules/leave/leave.display.ts is unchanged (reversed → CANCELLED rule intact)",
        "web/src/modules/leave/index.ts exports leaveStatusLabel beside displayLeaveStatus",
        "web/src/modules/leave/leave.display.test.ts covers all five labels plus leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders the label; a reversed row shows 'Cancelled'; the existing displayLeaveStatus tests in web/src/modules/leave/leave.service.test.ts pass unchanged",
        "No API response, stored status, LeaveRequestView/LeaveRequestListItem shape, or ?status= filter changes",
        "web/ passes tsc --noEmit, ESLint and the Vitest suite in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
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
      "title": "Approvals page and leave detail page render labels",
      "scope": "Make the remaining two status-rendering pages use the Phase 1 label surface. Approximately 4 files, all in web/src/presentation-pages (web/src/presentation/pages/).\n\nDEPENDS ON PHASE 1 — read these files from Phase 1 before generating any code that references their symbols: web/src/modules/leave/leave.display.ts (defines leaveStatusLabel and the private LEAVE_STATUS_LABELS record) and web/src/modules/leave/index.ts (the barrel that exports leaveStatusLabel beside displayLeaveStatus). Do not re-declare or re-implement the mapping here.\n\n1. web/src/presentation/pages/ApprovalsPage.tsx — import leaveStatusLabel from '../../modules/leave/index'. Queue rows change from displayLeaveStatus(item.status, item.reversed) to leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)); decided rows change from displayLeaveStatus(view.status, false) to leaveStatusLabel(displayLeaveStatus(view.status, false)). Both row kinds render through the SAME composition; no label literal is spelled in the page.\n\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the status assertions to labels: the reversed pending row shows 'Cancelled' (not 'CANCELLED'); the decided approve row shows 'Approved'; the decided reject row shows 'Rejected'.\n\n3. web/src/presentation/pages/LeaveDetailPage.tsx — change the Status line from {request.status} to leaveStatusLabel(request.status): the STORED status only. This page has NO reversal information — GET /leaves/:id carries no `reversed` and stays unchanged, and reversesRequestId non-null means the row IS a reversal, never that it was reversed — so displayLeaveStatus must NOT be called here. Import leaveStatusLabel from '../../modules/leave/index'.\n\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the status assertion from 'Status: SUBMITTED' to 'Status: Submitted' (and assert the stored-status label wherever a status is asserted).\n\nThis is a web presentation change only: no API response, no stored status, no LeaveRequestView field, and no ?status= filter changes.",
      "dependencies": [
        "Leave-status label mapping in web-leave + leave list renders labels"
      ],
      "architecture": "web-presentation-pages (web/src/presentation/pages/) consumes the Phase 1 barrel export. ApprovalsPage renders BOTH its queue rows and its decided rows through the same composition leaveStatusLabel(displayLeaveStatus(status, reversed)) — the queue row carries the list read's `reversed` flag, the decided row passes false because a LeaveRequestView carries no reversal information. LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status alone: GET /leaves/:id carries no `reversed` and stays unchanged, so no displayLeaveStatus on this page. No page spells a label literal; web-shared-types stays untouched.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)) — one composition, no label literal in the page",
        "ApprovalsPage.test.tsx asserts 'Cancelled' for the reversed pending row, 'Approved' for the decided approve row and 'Rejected' for the decided reject row",
        "LeaveDetailPage renders leaveStatusLabel(request.status) — the STORED status — with no displayLeaveStatus call on this page",
        "LeaveDetailPage.test.tsx asserts 'Status: Submitted' instead of 'Status: SUBMITTED'",
        "GET /leaves/:id, every API response, the stored status and the ?status= filter are unchanged",
        "web/ passes tsc --noEmit, ESLint and the Vitest suite in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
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