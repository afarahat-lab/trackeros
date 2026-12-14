{
  "phases": [
    {
      "index": 0,
      "title": "Leave-status label map in web-leave — declared, exported, unit-tested, consumed by LeaveListPage",
      "scope": "Create the ONE home for human-readable leave-status labels beside the existing projection, export it through the web-leave module index, unit-test it, and convert the first consumer page. Approximately 5 files.\n\n1. EXTEND web/src/modules/leave/leave.display.ts (existing — read it first; it already owns displayLeaveStatus, the reversed→CANCELLED projection). Add beside it, in the same file:\n   - `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` — exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. Typed as Record<LeaveStatus, string> so it is exhaustive over all five values: a future LeaveStatus member without a label is a compile-time error, never a silent raw-enum fallback.\n   - `leaveStatusLabel(status: LeaveStatus): string` — pure, total, stateless accessor backed by LEAVE_STATUS_LABELS. No I/O, no state, never persisted, never crosses the API boundary.\n   Import LeaveStatus from '../../shared/types/index' exactly as the file already does. Do NOT touch displayLeaveStatus's logic.\n\n2. EXTEND web/src/modules/leave/index.ts (existing public entry point): export both display functions — add `leaveStatusLabel` (and `LEAVE_STATUS_LABELS`) to the existing `export { displayLeaveStatus } from './leave.display'` line, so the accessor is exported here BEFORE any page consumes it.\n\n3. CREATE web/src/modules/leave/leave.display.test.ts (NEW, Vitest — colocated like the existing web/src/modules/leave/leave.actions.test.ts): cover all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed composition case `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.\n\n4. UPDATE web/src/presentation/pages/LeaveListPage.tsx (existing): import leaveStatusLabel from '../../modules/leave/index' and render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` where the row currently renders the raw `displayLeaveStatus(request.status, request.reversed)`. The page spells no label literal itself — every status string comes from the web-leave display surface.\n\n5. UPDATE web/src/presentation/pages/LeaveListPage.test.tsx (existing): the 'renders CANCELLED for a reversed row' test now asserts the row shows 'Cancelled' and not 'APPROVED'; the other status assertions ('renders a non-reversed row…', 'renders CANCELLED for a request cancelled in place') assert the labels 'Rejected' / 'Cancelled' instead of raw enum values.\n\nThis phase depends on existing files — read them before generating: web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem with `reversed`/`reversedAt` — UNCHANGED by this feature), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. No API response, stored status, or `?status=` filter changes.",
      "dependencies": [],
      "architecture": "Phase 1 of the authoritative two-phase set. Builds the web-leave module's new label surface (LEAVE_STATUS_LABELS + leaveStatusLabel in leave.display.ts, exported via index.ts, unit-tested in leave.display.test.ts) and its first consumer, LeaveListPage. Touches exactly 2 modules (web-leave, web-presentation-pages) — within the 2-module cap — and 5 files — within the 5-file cap. The label map is total over LeaveStatus via Record<LeaveStatus, string>; the composition rule leaveStatusLabel(displayLeaveStatus(status, reversed)) is proven end-to-end on the leave list, where a reversed request shows 'Cancelled'.",
      "acceptance": [
        "web/src/modules/leave/leave.display.ts declares LEAVE_STATUS_LABELS: Record<LeaveStatus, string> with exactly the five mappings DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', plus the pure accessor leaveStatusLabel(status: LeaveStatus): string, beside the unchanged displayLeaveStatus",
        "web/src/modules/leave/index.ts exports leaveStatusLabel (and LEAVE_STATUS_LABELS) before any page consumes it",
        "web/src/modules/leave/leave.display.test.ts (Vitest) covers all five labels and the reversed composition case leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed row shows 'Cancelled'; the page spells no label literal itself",
        "LeaveListPage.test.tsx asserts the labels it now shows; web Vitest suite and tsc --noEmit pass in CI",
        "No API response, stored status, or ?status= filter changes — web presentation only"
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
      "title": "Label the approvals queue and decided rows, and the leave detail page",
      "scope": "Convert the two remaining consumer pages to the Phase 1 label accessor. Approximately 4 files, in one pass because they are independent of each other.\n\nThis phase depends on web/src/modules/leave/index.ts from Phase 1 — read it before generating any code that references leaveStatusLabel; it exports the accessor (and LEAVE_STATUS_LABELS) beside displayLeaveStatus. Also read web/src/shared/types/index.ts (LeaveStatus, LeaveRequestView, LeaveRequestListItem — all UNCHANGED).\n\n1. UPDATE web/src/presentation/pages/ApprovalsPage.tsx (existing): import leaveStatusLabel from '../../modules/leave/index' (the file already imports displayLeaveStatus from there).\n   - Queue rows (kind 'pending'): render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` where the cell currently renders the raw `displayLeaveStatus(item.status, item.reversed)`.\n   - Decided rows (kind 'decided'): render `leaveStatusLabel(displayLeaveStatus(view.status, false))` — the stored status, reversed = false, exactly as the cell passes today.\n   The page spells no label literal itself — every status string comes from the web-leave display surface.\n\n2. UPDATE web/src/presentation/pages/ApprovalsPage.test.tsx (existing): every assertion on a rendered raw enum value (e.g. LeaveStatus.SUBMITTED in a queue row, the decided row's status) now asserts the label it shows ('Submitted', 'Approved', 'Rejected', …). Keep the existing queue/decided/empty-state structure intact.\n\n3. UPDATE web/src/presentation/pages/LeaveDetailPage.tsx (existing): render `Status: {leaveStatusLabel(request.status)}` where the page currently renders the raw `request.status`. The detail page labels the STORED status — LeaveRequestView carries no `reversed` field and GET /leaves/:id stays unchanged, so no displayLeaveStatus call is added here. Import leaveStatusLabel from '../../modules/leave/index'.\n\n4. UPDATE web/src/presentation/pages/LeaveDetailPage.test.tsx (existing): assertions on the raw status enum now assert the label ('Submitted', 'Approved', …), including after an action re-fetch reflects the new status as its label.\n\nNo API, wire, or stored-status change in either file; the `?status=` filter still filters on the stored enum. DashboardPage, RequestLeavePage and LoginPage are untouched.",
      "dependencies": [
        "Leave-status label map in web-leave — declared, exported, unit-tested, consumed by LeaveListPage"
      ],
      "architecture": "Phase 2 of the authoritative two-phase set — the LAST consumers of the Phase 1 export, in one pass because they are independent of each other. Touches exactly 1 module (web-presentation-pages) and 4 files — within both caps. ApprovalsPage labels its queue rows through the reversed-aware composition and its decided rows through the stored status (reversed = false); LeaveDetailPage labels the stored status because GET /leaves/:id carries no `reversed` and stays unchanged. Completes the feature rule: every page renders a status through leaveStatusLabel and spells no label itself.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)); decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)) — the stored status",
        "LeaveDetailPage renders leaveStatusLabel(request.status) — the STORED status; GET /leaves/:id and LeaveRequestView stay unchanged (no `reversed`)",
        "Neither page spells a label literal itself — every status string comes from the web-leave display surface exported by web/src/modules/leave/index.ts",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the labels the pages now show; web Vitest suite and tsc --noEmit pass in CI",
        "No API response, stored status, or ?status= filter changes — web presentation only"
      ],
      "reads_files": [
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