# PLAN.md

## Phase 1: Phase 1 — Label mapping in web-leave, exported and unit-tested, rendered by the leave list

Add the ONE human-readable label mapping to the web leave module and re-point its first consumer, the leave list. Approximately 5 files (3 modified, 2 of them in web-leave; 1 new test; 1 page + its test modified).

1. Modify `web/src/modules/leave/leave.display.ts` (EXISTS — read it first): beside the UNCHANGED `displayLeaveStatus(status, reversed)`, add `leaveStatusLabel(status: LeaveStatus): string` — a pure, total accessor whose input is the DISPLAYED status (the result of `displayLeaveStatus`), never a (status, reversed) pair. Back it with a `Record<LeaveStatus, string>` mapping (the LeaveStatusLabel mapping), exhaustive over the enum so totality is a compile-time property, never a runtime fallback: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. Do not touch `displayLeaveStatus`.
2. Modify `web/src/modules/leave/index.ts` (EXISTS): re-export `leaveStatusLabel` beside the existing `displayLeaveStatus` export, so pages import both through the module's public entry point.
3. Create `web/src/modules/leave/leave.display.test.ts` (NEW, Vitest — the web test runner): assert all five `LeaveStatus` values map to their label, plus the reversed case — `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.
4. Modify `web/src/presentation/pages/LeaveListPage.tsx` (EXISTS): render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` where the raw displayed enum renders today (line ~53); import `leaveStatusLabel` through `../../modules/leave/index` alongside the existing `displayLeaveStatus` import. A reversed row now shows 'Cancelled'. The page spells no label itself.
5. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` (EXISTS): update assertions to the human-readable label (e.g. 'Submitted') instead of the raw enum ('SUBMITTED'), and cover the reversed row showing 'Cancelled'.

This phase depends on the EXISTING `web/src/shared/types/index.ts` — read it before generating any code that references `LeaveStatus`; the enum is UNCHANGED by this feature (no value added, removed, or aliased) and the label strings are NOT placed there (a label is presentation wording owned by the display rule's module). No API, DB, service, or shared-types change; no new dependency edge.

## Phase 2: Phase 2 — Approvals queue/decided rows and the leave detail page render through the same mapping

Re-point the two remaining surfaces that render a leave status through the Phase 1 mapping. Approximately 4 files (2 pages + their 2 existing tests, all in web-presentation-pages). No new page, component, service, or dependency edge.

1. Modify `web/src/presentation/pages/ApprovalsPage.tsx` (EXISTS — read it first): wrap BOTH existing `displayLeaveStatus` calls in `leaveStatusLabel` — queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` (line ~141), decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` (line ~123). Import `leaveStatusLabel` through `../../modules/leave/index` alongside the existing `displayLeaveStatus` import. No label is spelled in the page.
2. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` (EXISTS): replace the raw `{request.status}` (line ~104) with `leaveStatusLabel(request.status)` — the STORED status, because `GET /leaves/:id` carries no reversal flag and its wire contract stays unchanged. Import `leaveStatusLabel` through `../../modules/leave/index`.
3. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` (EXISTS): assert the human-readable label ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows) instead of raw enum text.
4. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` (EXISTS): assert the human-readable label (e.g. 'Submitted') instead of the raw enum ('SUBMITTED').

This phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` (which defines `leaveStatusLabel`) and `web/src/modules/leave/index.ts` (which re-exports it) — read both before generating any code that references the mapping. It also reads the EXISTING `web/src/shared/types/index.ts` for `LeaveStatus` (unchanged). DashboardPage, RequestLeavePage, LoginPage, the guards wiring and the App router are EXISTING and UNCHANGED — no leave status renders there today. No API, DB, service, or shared-types change.
