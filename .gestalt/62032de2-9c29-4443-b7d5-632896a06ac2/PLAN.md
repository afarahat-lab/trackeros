# PLAN.md

## Phase 1: Label mapping in web-leave + LeaveListPage renders labels

Add the single human-readable label mapping to the web leave module, then make the leave list page render it. Approximately 5 files (3 modified, 2 new/rewritten in place).

(1) Modify web/src/modules/leave/leave.display.ts — read it first; it already owns displayLeaveStatus(status, reversed) and must stay unchanged. ADD beside it: a module-private `const LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' — total over LeaveStatus, exactly one entry per value, compile-time exhaustive (satisfies Record<LeaveStatus, string> with no index signature or fallback), no runtime fallback to the raw enum — and export `export function leaveStatusLabel(status: LeaveStatus): string` returning the entry. The Record stays module-private: only the total function is exported (the domain's LeaveStatusLabelMap is this function's private backing, NOT a second exported symbol). The label is render-only: never persisted, never sent to any API, never written back into a view's status field. Import LeaveStatus from '../../shared/types/index' as the file already does.

(2) Modify web/src/modules/leave/index.ts — read it first; add `export { displayLeaveStatus, leaveStatusLabel } from './leave.display';` (extend the existing displayLeaveStatus export line) so pages import through the module barrel, the only import path they use.

(3) Create web/src/modules/leave/leave.display.test.ts — Vitest unit test (web root uses Vitest, not Jest) covering ALL FIVE LeaveStatus values (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') plus the reversed case: `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.

(4) Modify web/src/presentation/pages/LeaveListPage.tsx — read it first; it currently renders the raw enum via `{displayLeaveStatus(request.status, request.reversed)}`. Change it to render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` so a reversed APPROVED row shows "Cancelled". Import leaveStatusLabel from '../../modules/leave/index' (the barrel). No other change: the row's stored status, the API response and the ?status= filter are untouched.

(5) Modify web/src/presentation/pages/LeaveListPage.test.tsx — read it first; swap the raw-enum assertions for labels: the reversed-row test ('renders CANCELLED for a reversed row') now expects 'Cancelled' and NOT 'Approved'; the non-reversed REJECTED test expects 'Rejected'; the cancelled-in-place test expects 'Cancelled'; keep the structural assertions (links, single row) intact.

This phase depends on existing files only — no prior phase. Read web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem) before generating any code that references them.

## Phase 2: LeaveDetailPage and ApprovalsPage render labels

Make the remaining two pages render human-readable labels through the mapping built in Phase 1. Approximately 4 files, all modifications — no new module, no new type.

This phase depends on Phase 1's web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts — read both before generating any code that references leaveStatusLabel; do NOT re-declare or re-implement the mapping here, and do not spell a label in any page.

(1) Modify web/src/presentation/pages/LeaveDetailPage.tsx — read it first; it currently renders the raw enum via `<p>Status: {request.status}</p>`. Change it to render `leaveStatusLabel(request.status)` — the STORED status only. Do NOT wrap it in displayLeaveStatus and do NOT infer reversal from `reversesRequestId`: GET /leaves/:id carries no `reversed` and stays unchanged, and a reversal row's stored status is already CANCELLED, so it renders "Cancelled" correctly. Import leaveStatusLabel from '../../modules/leave/index' (the barrel). No other change: actions, error handling and the post-action re-fetch are untouched.

(2) Modify web/src/presentation/pages/LeaveDetailPage.test.tsx — read it first; update the status assertions from raw enums to labels: the post-submit test now expects 'Status: Submitted' instead of 'Status: SUBMITTED'; add/adjust an assertion that a stored CANCELLED view renders 'Status: Cancelled'.

(3) Modify web/src/presentation/pages/ApprovalsPage.tsx — read it first; it renders the raw enum in two places. BOTH must go through the composition: the decided row's `{displayLeaveStatus(view.status, false)}` becomes `leaveStatusLabel(displayLeaveStatus(view.status, false))`, and the pending row's `{displayLeaveStatus(item.status, item.reversed)}` becomes `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`. Import leaveStatusLabel from '../../modules/leave/index'. The page spells no label itself.

(4) Modify web/src/presentation/pages/ApprovalsPage.test.tsx — read it first; swap the raw-enum assertions for labels: 'renders a reversed pending row as CANCELLED' now expects 'Cancelled' and NOT 'Submitted'; the approve-decision test now expects 'Approved'; the reject-decision test now expects 'Rejected'; keep the structural assertions (buttons, no re-fetch, name retention) intact.

Completion of this phase satisfies the feature's done-when: all three pages (LeaveListPage from Phase 1, plus these two) render the label rather than the enum, each with its existing test updated to assert the label it now shows.
