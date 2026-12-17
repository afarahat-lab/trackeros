# PLAN.md

## Phase 1: Phase 1 — One label mapping beside displayLeaveStatus, proven on the leave list

Create the ONE home for human-readable leave status labels beside the existing display rule, and switch the leave list to it. This phase depends on existing files — read them before generating any code: web/src/modules/leave/leave.display.ts (holds displayLeaveStatus, the reversed → CANCELLED projection — do NOT change its behaviour), web/src/modules/leave/index.ts (the module's declared public entry point), web/src/shared/types/index.ts (the UNCHANGED LeaveStatus enum: DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED), and web/src/presentation/pages/LeaveListPage.tsx + LeaveListPage.test.tsx.

Approximately 5 files (3 created/extended in web-leave, 2 in web-presentation-pages):

1. web/src/modules/leave/leave.display.ts — ADD, beside the untouched displayLeaveStatus: `export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' (Record typing makes totality over the five values compile-enforced), and `export function labelLeaveStatus(status: LeaveStatus): string` — pure, total, stateless, returning LEAVE_STATUS_LABELS[status]. These are the CANONICAL names; do not spell 'leaveStatusLabel'. Import LeaveStatus from '../../shared/types/index' as the file already does.

2. web/src/modules/leave/index.ts — ADD barrel exports of labelLeaveStatus and LEAVE_STATUS_LABELS beside the existing `export { displayLeaveStatus } from './leave.display';`. Pages import from this index, never from the file.

3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test beside the source (same beside-the-source pattern as web/src/modules/leave/leave.actions.test.ts): assert all five labels, plus the reversed composition `labelLeaveStatus(displayLeaveStatus(anyStatus, true)) === 'Cancelled'` for every LeaveStatus value. Existing displayLeaveStatus tests in web/src/modules/leave/leave.service.test.ts stay untouched.

4. web/src/presentation/pages/LeaveListPage.tsx — extend the existing import from '../../modules/leave/index' (line 3) with labelLeaveStatus and render line 53 as `{labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))}`. The page spells no label itself.

5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing assertions to labels: 'renders CANCELLED for a reversed row' (line 91) asserts 'Cancelled' and not 'Approved'; the non-reversed REJECTED row asserts 'Rejected'; the cancelled-in-place row asserts 'Cancelled'.

No API response, no stored status and no ?status= filter changes — web presentation only.

## Phase 2: Phase 2 — Label the approvals queue and the detail page

Switch the two remaining status render sites to the Phase 1 label mapping. This phase depends on Phase 1 — read web/src/modules/leave/index.ts (which now barrel-exports labelLeaveStatus) and web/src/modules/leave/leave.display.ts (which defines labelLeaveStatus and displayLeaveStatus) before generating any code that references them. Also read the four files being changed: web/src/presentation/pages/ApprovalsPage.tsx, ApprovalsPage.test.tsx, LeaveDetailPage.tsx, LeaveDetailPage.test.tsx.

Approximately 4 files, all in web-presentation-pages:

1. web/src/presentation/pages/ApprovalsPage.tsx — extend the existing import from '../../modules/leave/index' (line 9) with labelLeaveStatus and route BOTH render sites through the same composed call: queue rows (line 141) become `{labelLeaveStatus(displayLeaveStatus(item.status, item.reversed))}` and decided rows (line 123) become `{labelLeaveStatus(displayLeaveStatus(view.status, false))}`. No page spells a label itself.

2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing assertions to labels: 'renders a reversed pending row as CANCELLED' (line 142) asserts 'Cancelled' and not 'Submitted'; the decided-row assertions for APPROVED (line 186) and REJECTED (line 211) assert 'Approved' and 'Rejected'.

3. web/src/presentation/pages/LeaveDetailPage.tsx — import labelLeaveStatus from '../../modules/leave/index' and render line 104 as `<p>Status: {labelLeaveStatus(request.status)}</p>` — the STORED status only, with NO reversal projection, because GET /leaves/:id carries no `reversed` field and stays unchanged. The `request.status` passed to getAvailableLeaveActions (line 94) keeps the raw enum: action availability is a function of the stored status, not the label.

4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the 'Status: SUBMITTED' assertion (line 259) to 'Status: Submitted'.

DashboardPage, LoginPage and RequestLeavePage are untouched (no status render). No API response, no stored status and no ?status= filter changes — web presentation only.
