# PLAN.md

## Phase 1: Leave-status label map in web-leave — declared, exported, unit-tested, consumed by LeaveListPage

Create the ONE home for human-readable leave-status labels beside the existing projection, export it through the web-leave module index, unit-test it, and convert the first consumer page. Approximately 5 files.

1. EXTEND web/src/modules/leave/leave.display.ts (existing — read it first; it already owns displayLeaveStatus, the reversed→CANCELLED projection). Add beside it, in the same file:
   - `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` — exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. Typed as Record<LeaveStatus, string> so it is exhaustive over all five values: a future LeaveStatus member without a label is a compile-time error, never a silent raw-enum fallback.
   - `leaveStatusLabel(status: LeaveStatus): string` — pure, total, stateless accessor backed by LEAVE_STATUS_LABELS. No I/O, no state, never persisted, never crosses the API boundary.
   Import LeaveStatus from '../../shared/types/index' exactly as the file already does. Do NOT touch displayLeaveStatus's logic.

2. EXTEND web/src/modules/leave/index.ts (existing public entry point): export both display functions — add `leaveStatusLabel` (and `LEAVE_STATUS_LABELS`) to the existing `export { displayLeaveStatus } from './leave.display'` line, so the accessor is exported here BEFORE any page consumes it.

3. CREATE web/src/modules/leave/leave.display.test.ts (NEW, Vitest — colocated like the existing web/src/modules/leave/leave.actions.test.ts): cover all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed composition case `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.

4. UPDATE web/src/presentation/pages/LeaveListPage.tsx (existing): import leaveStatusLabel from '../../modules/leave/index' and render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` where the row currently renders the raw `displayLeaveStatus(request.status, request.reversed)`. The page spells no label literal itself — every status string comes from the web-leave display surface.

5. UPDATE web/src/presentation/pages/LeaveListPage.test.tsx (existing): the 'renders CANCELLED for a reversed row' test now asserts the row shows 'Cancelled' and not 'APPROVED'; the other status assertions ('renders a non-reversed row…', 'renders CANCELLED for a request cancelled in place') assert the labels 'Rejected' / 'Cancelled' instead of raw enum values.

This phase depends on existing files — read them before generating: web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem with `reversed`/`reversedAt` — UNCHANGED by this feature), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. No API response, stored status, or `?status=` filter changes.

## Phase 2: Label the approvals queue and decided rows, and the leave detail page

Convert the two remaining consumer pages to the Phase 1 label accessor. Approximately 4 files, in one pass because they are independent of each other.

This phase depends on web/src/modules/leave/index.ts from Phase 1 — read it before generating any code that references leaveStatusLabel; it exports the accessor (and LEAVE_STATUS_LABELS) beside displayLeaveStatus. Also read web/src/shared/types/index.ts (LeaveStatus, LeaveRequestView, LeaveRequestListItem — all UNCHANGED).

1. UPDATE web/src/presentation/pages/ApprovalsPage.tsx (existing): import leaveStatusLabel from '../../modules/leave/index' (the file already imports displayLeaveStatus from there).
   - Queue rows (kind 'pending'): render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` where the cell currently renders the raw `displayLeaveStatus(item.status, item.reversed)`.
   - Decided rows (kind 'decided'): render `leaveStatusLabel(displayLeaveStatus(view.status, false))` — the stored status, reversed = false, exactly as the cell passes today.
   The page spells no label literal itself — every status string comes from the web-leave display surface.

2. UPDATE web/src/presentation/pages/ApprovalsPage.test.tsx (existing): every assertion on a rendered raw enum value (e.g. LeaveStatus.SUBMITTED in a queue row, the decided row's status) now asserts the label it shows ('Submitted', 'Approved', 'Rejected', …). Keep the existing queue/decided/empty-state structure intact.

3. UPDATE web/src/presentation/pages/LeaveDetailPage.tsx (existing): render `Status: {leaveStatusLabel(request.status)}` where the page currently renders the raw `request.status`. The detail page labels the STORED status — LeaveRequestView carries no `reversed` field and GET /leaves/:id stays unchanged, so no displayLeaveStatus call is added here. Import leaveStatusLabel from '../../modules/leave/index'.

4. UPDATE web/src/presentation/pages/LeaveDetailPage.test.tsx (existing): assertions on the raw status enum now assert the label ('Submitted', 'Approved', …), including after an action re-fetch reflects the new status as its label.

No API, wire, or stored-status change in either file; the `?status=` filter still filters on the stored enum. DashboardPage, RequestLeavePage and LoginPage are untouched.
