# PLAN.md

## Phase 1: Label mapping in web-leave + the stored-status surface (detail page)

Add the ONE home for human-readable leave-status labels in the web leave module, and switch the one consumer that labels the STORED status (the detail page) to it. Approximately 5 files (3 modified, 1 new, 1 modified test).

1. Modify `web/src/modules/leave/leave.display.ts` (existing — read it first; it already holds `displayLeaveStatus(status, reversed)`, which stays UNCHANGED). Add beside it: a module-local, exhaustive backing constant `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` — DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' — and the exported canonical symbol `leaveStatusLabel(status: LeaveStatus): string`, a pure, total function over `LeaveStatus` that reads the Record (the Record gives compile-time totality; the function is the render-time entry point). Import `LeaveStatus` from `../../shared/types/index`. No service method, no interface, no I/O — this file remains the module's single home for status display.

2. Modify `web/src/modules/leave/index.ts` (existing barrel): export `leaveStatusLabel` beside the existing `displayLeaveStatus` export so pages import through the barrel only.

3. Create `web/src/modules/leave/leave.display.test.ts` (NEW, Vitest — the web SPA uses Vitest, not Jest): unit test covering all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed case: `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`.

4. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` (existing): render `leaveStatusLabel(request.status)` — the STORED status, since GET /leaves/:id carries no reversal info and stays unchanged. Import `leaveStatusLabel` from `../../modules/leave/index` (the barrel). No label spelled in the page.

5. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` (existing): the 'Status: SUBMITTED' assertion becomes 'Status: Submitted'.

This phase depends on the EXISTING `web/src/shared/types/index.ts` (the `LeaveStatus` enum — UNCHANGED by this feature; read it before generating any code that references its values). It does NOT create any shared-types file and does NOT touch the API, stored status, or the `?status=` filter.

## Phase 2: Reversal-aware surfaces label through the mapping (leave list + approvals)

Switch the two surfaces that must apply `displayLeaveStatus` FIRST and label its result to the phase-1 mapping. Approximately 4 files (2 modified pages, 2 modified tests). No new module, no new export, no new dependency edge.

This phase depends on `web/src/modules/leave/index.ts` and `web/src/modules/leave/leave.display.ts` from Phase 1 — read both before generating any code that references `leaveStatusLabel` or `displayLeaveStatus`; the function and its labels are defined there, not here. Also read the EXISTING `web/src/shared/types/index.ts` for `LeaveStatus` (UNCHANGED).

1. Modify `web/src/presentation/pages/LeaveListPage.tsx` (existing): render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows 'Cancelled', never 'Approved'. Import `leaveStatusLabel` from `../../modules/leave/index` (the barrel, alongside the existing `displayLeaveStatus` import). No label spelled in the page.

2. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` (existing): update the assertions from raw enum text to the labels the page now shows ('Cancelled', 'Rejected', …), including the reversed-row case showing 'Cancelled'.

3. Modify `web/src/presentation/pages/ApprovalsPage.tsx` (existing): BOTH its queue rows — `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` — and its decided rows — `leaveStatusLabel(displayLeaveStatus(view.status, false))` — render through the mapping. The decided asymmetry holds: a decision response can never be a reversal row, so decided rows pass `false` and the page must not synthesize `reversed` from `reversesRequestId`. No label spelled in the page.

4. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` (existing): update the queue/decided assertions to the labels ('Submitted', 'Approved', 'Rejected', 'Cancelled').

Every API response, the stored status and the `?status=` filter (which filters on the stored enum) are unchanged — this is a web presentation change only.
