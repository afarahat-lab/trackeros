# PLAN.md

## Phase 1: Label mapping in web-leave + first consumer (leave list)

Establish the single LeaveStatus→label mapping in web-leave and wire the first consumer (leave list). Approximately 5 files.

1. web/src/modules/leave/leave.display.ts — KEEP the existing displayLeaveStatus(status, reversed) exactly as is. ADD the NEW pure function `leaveStatusLabel(status: LeaveStatus): string` beside it, backed by a module-level exhaustive `Record<LeaveStatus, string>` with exactly five pairs: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. The Record must be typed `Record<LeaveStatus, string>` (imported from web/src/shared/types/index.ts) so a future enum value without a label is a compile error — total over LeaveStatus, no fallback, no locale/browser dependence. It consumes a LeaveStatus and produces display text only; it never mutates a stored status, never appears in an API request/response, and never feeds the ?status= filter.

2. web/src/modules/leave/index.ts — re-export `leaveStatusLabel` beside the existing `displayLeaveStatus` export. This module barrel is the ONLY path pages may import leaveStatusLabel through.

3. web/src/modules/leave/leave.display.test.ts (NEW, Vitest, colocated like the existing leave.actions.test.ts) — unit test covering all five labels ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') plus the reversed composition case: `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.

4. web/src/presentation/pages/LeaveListPage.tsx — render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` (display rule first, label second), importing leaveStatusLabel from '../../modules/leave/index'. A reversed list row shows 'Cancelled'. NO API, fetch, or ?status= filter change; `request.status` stays the STORED enum value.

5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing test to assert the label each row now shows (e.g. 'Submitted', not 'SUBMITTED'), including a reversed row rendering 'Cancelled'.

This phase depends on the EXISTING web/src/shared/types/index.ts — read it before generating any code that references LeaveStatus, LeaveRequestView or LeaveRequestListItem (LeaveRequestListItem carries `reversed: boolean` as render-time-only projection input).

## Phase 2: Render labels on the remaining pages (approvals, detail)

Convert the two remaining status render sites to the Phase 1 mapping. Purely mechanical; approximately 4 files, no new module.

1. web/src/presentation/pages/ApprovalsPage.tsx — BOTH render sites go through the label mapping (display rule first, label second): the queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` and the decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))`. Import leaveStatusLabel from '../../modules/leave/index' (the module barrel — the only permitted import path). No page spells a label itself; no API, fetch, or filter change.

2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing test to assert the labels the queue rows and decided rows now show (e.g. 'Submitted' in the queue, 'Approved'/'Rejected' on decided rows), not raw enum values.

3. web/src/presentation/pages/LeaveDetailPage.tsx — render `leaveStatusLabel(request.status)` on the STORED status, replacing the raw `{request.status}`. The detail page has NO reversal information: it must NOT construct a reversed flag and must NOT call displayLeaveStatus, because GET /leaves/:id carries no `reversed` and stays unchanged. Import leaveStatusLabel from '../../modules/leave/index'.

4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the existing test to assert the label (e.g. 'Approved', not 'APPROVED').

This phase depends on Phase 1's web/src/modules/leave/leave.display.ts — read it before generating any code that references leaveStatusLabel — and on web/src/modules/leave/index.ts, which re-exports it. It also reads the EXISTING web/src/shared/types/index.ts for LeaveStatus and LeaveRequestView. No API response, stored status, or ?status= filter change on any page.
