# PLAN.md

## Phase 1: Leave-status label mapping and the leave list

Add the ONE canonical status-label mapping beside the existing display rule in the web leave module, then wire its first consumer (the leave list). Approximately 5 files.

1. web/src/modules/leave/leave.display.ts — ADD `labelLeaveStatus(status: LeaveStatus): string` beside the existing `displayLeaveStatus(status, reversed)` (do not touch displayLeaveStatus). Total over all five LeaveStatus values: DRAFT -> "Draft", SUBMITTED -> "Submitted", APPROVED -> "Approved", REJECTED -> "Rejected", CANCELLED -> "Cancelled". It labels the RESULT of the reversal projection: callers compose `labelLeaveStatus(displayLeaveStatus(status, reversed))`. Pure, stateless, no label stored anywhere.
2. web/src/modules/leave/index.ts — export `labelLeaveStatus` beside the existing `displayLeaveStatus` export (the ONLY export change to this file).
3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test beside the source, matching the web/src/modules/leave/leave.actions.test.ts convention: cover all five labels and the reversed composition `labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.
4. web/src/presentation/pages/LeaveListPage.tsx — change line 53 from the bare `displayLeaveStatus(request.status, request.reversed)` to `labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))`, importing labelLeaveStatus from '../../modules/leave/index'. A reversed row (status APPROVED, reversed true) now shows "Cancelled". No label string is spelled in the page.
5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing assertions that expect raw enum text (e.g. `LeaveStatus.CANCELLED`, `LeaveStatus.REJECTED`) to expect the labels ("Cancelled", "Rejected", "Submitted"); keep the reversed-row case asserting "Cancelled" and NOT "Approved".

This phase depends on the EXISTING web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem with its `reversed: boolean` field) — read it before generating any code that references these types. No API change, no wire-type change, no label field added to any type, `?status=` filter untouched.

## Phase 2: Approvals page and leave detail page render labels

Wire the remaining two consumers of the phase-1 label mapping. Approximately 4 files, all under web-presentation-pages; no new module, service, or API change.

This phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read both before generating any code that references `labelLeaveStatus` (it is exported from the module index beside displayLeaveStatus). Also read the existing web/src/shared/types/index.ts for LeaveStatus, LeaveRequestView and ApprovalsQueueItem.

1. web/src/presentation/pages/ApprovalsPage.tsx — queue rows (line ~141): wrap the existing `displayLeaveStatus(item.status, item.reversed)` in `labelLeaveStatus(...)`; decided rows (line ~123): wrap the existing `displayLeaveStatus(view.status, false)` expression in `labelLeaveStatus(...)`. Import labelLeaveStatus from '../../modules/leave/index'. No label string is spelled in the page.
2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing status assertions to expect the labels ("Submitted" for queue rows, "Approved"/"Rejected" for decided rows) instead of raw enum values.
3. web/src/presentation/pages/LeaveDetailPage.tsx — change line 104 from the raw `{request.status}` to `labelLeaveStatus(displayLeaveStatus(request.status, false))` over the STORED status: GET /leaves/:id carries no reversal information and stays unchanged, so `reversed` is always false here. Import labelLeaveStatus from '../../modules/leave/index'.
4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the existing status assertion to expect the label (e.g. "Submitted") instead of the raw enum value.

The `?status=` filter, every API response, and the stored status are unchanged; this is a render-time presentation change only.
