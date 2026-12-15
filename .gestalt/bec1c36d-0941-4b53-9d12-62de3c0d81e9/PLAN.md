# PLAN.md

## Phase 1: Phase 1 — Label mapping in web-leave + leave list renders it

Add the canonical status-label mapping to the web leave module and make the leave list the first surface to render through it. Approximately 5 files (3 modified, 2 created/rewritten in place).

1. MODIFY web/src/modules/leave/leave.display.ts — read it first; it already owns displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus, which stays UNCHANGED. Add beside it the NEW canonical mapping and lookup, exactly as the architecture names them: a compile-time-exhaustive `Record<LeaveStatus, string>` with exactly one entry per LeaveStatus value — DRAFT -> 'Draft', SUBMITTED -> 'Submitted', APPROVED -> 'Approved', REJECTED -> 'Rejected', CANCELLED -> 'Cancelled' — and the single canonical pure lookup `leaveStatusLabel(status: LeaveStatus): string`, total over every LeaveStatus value, with NO fallback and NO default branch (the Record's exhaustiveness is the guarantee). This file is the ONLY place a status-label literal exists in the web root. Import LeaveStatus from the EXACT existing path '../../shared/types/index' as the file already does — never from a generic shared location.

2. MODIFY web/src/modules/leave/index.ts — read it first; it already exports displayLeaveStatus from './leave.display'. Add `leaveStatusLabel` to that same export line so the mapping leaves the module only through its public entry point, alongside displayLeaveStatus.

3. CREATE web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (web tests are Vitest, not Jest). Cover ALL FIVE LeaveStatus values through leaveStatusLabel (asserting 'Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') AND the reversed case: `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))` === 'Cancelled' — display first, then label.

4. MODIFY web/src/presentation/pages/LeaveListPage.tsx — read it first; it renders the raw enum today. Render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing both functions from the module barrel '../../modules/leave/index' (or the existing import site for displayLeaveStatus). `request` is a LeaveRequestListItem from web/src/shared/types/index.ts, which carries `reversed`/`reversedAt`; `reversed` is read-only projection data, never written back to any stored field. A reversed row must show 'Cancelled'. The page spells NO label literal itself.

5. MODIFY web/src/presentation/pages/LeaveListPage.test.tsx — read it first; it asserts raw enum text (e.g. toHaveTextContent(LeaveStatus.CANCELLED)). Update to assert the LABELS: a reversed APPROVED row shows 'Cancelled', a non-reversed row shows its label (e.g. 'Rejected' for REJECTED, 'Submitted' for SUBMITTED). Keep Vitest + Testing Library style.

This phase depends on EXISTING files only — read each before generating: web/src/shared/types/index.ts (owns LeaveStatus, LeaveRequestListItem, LeaveRequestView — all UNCHANGED by this feature), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. No API request or response, no stored status, and the `?status=` filter (which filters on the stored enum) are unchanged. Deliverable outcome: the leave list renders human-readable labels, including 'Cancelled' for a reversed row, with the mapping unit-tested in one place.

## Phase 2: Phase 2 — Approvals page (queue + decided rows) and detail page render the label

Route the remaining two surfaces through the label mapping delivered in Phase 1. Approximately 4 files (4 modified, 0 created).

This phase depends on Phase 1 — read web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 BEFORE generating any code: they define and barrel-export `leaveStatusLabel(status: LeaveStatus): string` beside the unchanged `displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus`. Import both from the module barrel '../../modules/leave/index' (or the pages' existing import site for displayLeaveStatus). Also read web/src/shared/types/index.ts (owns LeaveStatus and LeaveRequestView — both UNCHANGED) before generating.

1. MODIFY web/src/presentation/pages/ApprovalsPage.tsx — read it first; it renders raw enum values today. Queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` — `item` is an ApprovalsQueueItem from web/src/modules/approvals/, which carries `reversed: boolean` as read-only projection data. Decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` — the decided LeaveRequestView carries no `reversed`, so the projection input is false. The page spells NO label literal itself.

2. MODIFY web/src/presentation/pages/ApprovalsPage.test.tsx — read it first; it asserts raw enum text (findByText(LeaveStatus.CANCELLED), LeaveStatus.APPROVED, LeaveStatus.REJECTED). Flip those assertions to the LABEL strings: a decided-cancelled row shows 'Cancelled', an approved row shows 'Approved', a rejected row shows 'Rejected', and queue rows show 'Submitted'. Keep Vitest + Testing Library style.

3. MODIFY web/src/presentation/pages/LeaveDetailPage.tsx — read it first; line ~104 renders `<p>Status: {request.status}</p>`. Change it to render `leaveStatusLabel(displayLeaveStatus(request.status, false))`: the detail page labels the STORED status, because GET /leaves/:id carries no `reversed` and stays unchanged — never invent reversal data the API does not provide.

4. MODIFY web/src/presentation/pages/LeaveDetailPage.test.tsx — read it first; update the status assertions from raw enum text (e.g. 'Status: SUBMITTED') to the labels (e.g. 'Status: Submitted', 'Status: Draft'). Keep Vitest + Testing Library style.

No API request or response, no stored status, and the `?status=` filter are unchanged; this is a web presentation change only. Deliverable outcome: every place a leave status renders today — leave list (Phase 1), approvals queue rows and decided rows, and the leave detail page — shows the human-readable label, each through the single canonical mapping.
