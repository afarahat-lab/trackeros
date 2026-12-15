# PLAN.md

## Phase 1: Leave-status label mapping in web-leave + leave list renders labels

Add the human-readable status label surface to the web leave module and make the leave list render it. Approximately 5 files.

EXISTING FILES TO READ FIRST (this phase edits them in place): web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. Also read web/src/shared/types/index.ts for the canonical LeaveStatus enum (DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED) — it is UNCHANGED by this feature.

1. web/src/modules/leave/leave.display.ts — KEEP displayLeaveStatus(status, reversed) exactly as it is (the reversed → CANCELLED rule, unchanged). ADD beside it: a private module-level constant LEAVE_STATUS_LABELS typed Record<LeaveStatus, string> with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' — compile-time exhaustive, so a sixth value added to LeaveStatus fails to compile. Its public face is the exported function leaveStatusLabel(status: LeaveStatus): string returning LEAVE_STATUS_LABELS[status] — mirroring how displayLeaveStatus is the public face of the reversal rule. This file is the ONE home of the status display surface; no label may be spelled anywhere else.

2. web/src/modules/leave/index.ts — extend the existing export of './leave.display' to also export leaveStatusLabel beside displayLeaveStatus. This barrel is the module's public surface; pages import through it.

3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (test framework for web/ is Vitest per HARNESS.json) covering all five labels and the reversed case: leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. The existing displayLeaveStatus tests in web/src/modules/leave/leave.service.test.ts stay put and must still pass unchanged — do not move or edit them.

4. web/src/presentation/pages/LeaveListPage.tsx — import leaveStatusLabel from '../../modules/leave/index' and change the row status render from displayLeaveStatus(request.status, request.reversed) to leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)). No label literal in the page.

5. web/src/presentation/pages/LeaveListPage.test.tsx — update the status assertions to the labels: the reversed APPROVED row shows 'Cancelled' (and not 'Approved' or 'APPROVED'); the non-reversed REJECTED row shows 'Rejected'; the in-place CANCELLED row shows 'Cancelled'.

This is a web presentation change only: no API response, no stored status, no LeaveRequestView/LeaveRequestListItem field, and no ?status= filter changes.

## Phase 2: Approvals page and leave detail page render labels

Make the remaining two status-rendering pages use the Phase 1 label surface. Approximately 4 files, all in web/src/presentation-pages (web/src/presentation/pages/).

DEPENDS ON PHASE 1 — read these files from Phase 1 before generating any code that references their symbols: web/src/modules/leave/leave.display.ts (defines leaveStatusLabel and the private LEAVE_STATUS_LABELS record) and web/src/modules/leave/index.ts (the barrel that exports leaveStatusLabel beside displayLeaveStatus). Do not re-declare or re-implement the mapping here.

1. web/src/presentation/pages/ApprovalsPage.tsx — import leaveStatusLabel from '../../modules/leave/index'. Queue rows change from displayLeaveStatus(item.status, item.reversed) to leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)); decided rows change from displayLeaveStatus(view.status, false) to leaveStatusLabel(displayLeaveStatus(view.status, false)). Both row kinds render through the SAME composition; no label literal is spelled in the page.

2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the status assertions to labels: the reversed pending row shows 'Cancelled' (not 'CANCELLED'); the decided approve row shows 'Approved'; the decided reject row shows 'Rejected'.

3. web/src/presentation/pages/LeaveDetailPage.tsx — change the Status line from {request.status} to leaveStatusLabel(request.status): the STORED status only. This page has NO reversal information — GET /leaves/:id carries no `reversed` and stays unchanged, and reversesRequestId non-null means the row IS a reversal, never that it was reversed — so displayLeaveStatus must NOT be called here. Import leaveStatusLabel from '../../modules/leave/index'.

4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the status assertion from 'Status: SUBMITTED' to 'Status: Submitted' (and assert the stored-status label wherever a status is asserted).

This is a web presentation change only: no API response, no stored status, no LeaveRequestView field, and no ?status= filter changes.
