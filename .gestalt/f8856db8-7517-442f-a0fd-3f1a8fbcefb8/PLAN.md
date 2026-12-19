# PLAN.md

## Phase 1: Leave-status label mapping in web-leave + LeaveListPage renders it

Land the single home for the status labels, then its first consumer. Approximately 5 files (3 modified, 1 created, 1 test updated).

1. MODIFY web/src/modules/leave/leave.display.ts — keep the existing `displayLeaveStatus(status, reversed)` function EXACTLY as it is (unchanged), and add beside it the NEW export `leaveStatusLabel`: a total `Record<LeaveStatus, string>` mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. The export IS the Record — pages consume it by bracket indexing (`leaveStatusLabel[status]`), never by calling it. Totality over all five `LeaveStatus` values is compiler-enforced by the Record type. Import `LeaveStatus` from '../../shared/types/index' as the file already does. Do NOT put the mapping in web/src/shared/types/ — web-shared-types explicitly does not own the label mapping; its one home is beside `displayLeaveStatus` in web-leave.

2. MODIFY web/src/modules/leave/index.ts — add `export { displayLeaveStatus, leaveStatusLabel } from './leave.display';` so `leaveStatusLabel` is re-exported beside `displayLeaveStatus`. The module index is the ONLY import path pages may use.

3. CREATE web/src/modules/leave/leave.display.test.ts (NEW, Vitest — web tests use Vitest, not Jest) — unit test covering ALL FIVE `LeaveStatus` values through `leaveStatusLabel` ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') plus the reversed composition: `expect(leaveStatusLabel[displayLeaveStatus(LeaveStatus.APPROVED, true)]).toBe('Cancelled')`. Import both functions from './leave.display' (or the index) and `LeaveStatus` from '../../shared/types/index'.

4. MODIFY web/src/presentation/pages/LeaveListPage.tsx — replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `{leaveStatusLabel[displayLeaveStatus(request.status, request.reversed)]}`; import `leaveStatusLabel` alongside `displayLeaveStatus` from '../../modules/leave/index' (the module index — never from leave.display.ts directly). The page spells NO label literal itself.

5. MODIFY web/src/presentation/pages/LeaveListPage.test.tsx — update the three status assertions from raw enum text to labels: the reversed APPROVED row asserts 'Cancelled' (and NOT 'Approved'); the non-reversed REJECTED row asserts 'Rejected' (and NOT 'Cancelled'); the in-place CANCELLED row asserts 'Cancelled'. Keep every other test unchanged.

This phase alone satisfies two of the three done-criteria: a reversed request on the leave list shows 'Cancelled', and the mapping has a unit test covering all five values plus the reversed case.

## Phase 2: ApprovalsPage and LeaveDetailPage render the label

Wire the remaining two status-rendering surfaces to the Phase 1 export. Approximately 4 files (2 pages modified, 2 tests updated). No new module, service, API call or transport change.

This phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read them before generating any code that references `leaveStatusLabel` or `displayLeaveStatus`; do not re-declare or re-export the mapping anywhere else.

1. MODIFY web/src/presentation/pages/ApprovalsPage.tsx — the queue (pending) row currently renders `{displayLeaveStatus(item.status, item.reversed)}`; change it to `{leaveStatusLabel[displayLeaveStatus(item.status, item.reversed)]}`. The decided row currently renders `{displayLeaveStatus(view.status, false)}`; change it to `{leaveStatusLabel[displayLeaveStatus(view.status, false)]}` — the decided row carries no reversal information, so `reversed` is `false` by construction. Extend the existing import from '../../modules/leave/index' to include `leaveStatusLabel` beside `displayLeaveStatus` (module index only — never from leave.display.ts directly). The page spells NO label literal itself.

2. MODIFY web/src/presentation/pages/ApprovalsPage.test.tsx — update the three status assertions from raw enum text to the labels the page now shows: the decided CANCELLED row asserts 'Cancelled' (and NOT 'Submitted'), the decided APPROVED row asserts 'Approved', and the decided REJECTED row asserts 'Rejected'. Keep the queue fixtures, decision flow and every other test unchanged.

3. MODIFY web/src/presentation/pages/LeaveDetailPage.tsx — the detail page renders the STORED status directly (`<p>Status: {request.status}</p>`); change it to `<p>Status: {leaveStatusLabel[request.status]}</p>`. NO reversal projection is applied here: GET /leaves/:id carries no `reversed` field and stays unchanged, so `displayLeaveStatus` is NOT used on this page — only the bracket-indexed label of the stored status. Import `leaveStatusLabel` from '../../modules/leave/index' (the file already imports `getAvailableLeaveActions` from there — extend that import). The page spells NO label literal itself.

4. MODIFY web/src/presentation/pages/LeaveDetailPage.test.tsx — update status assertions from raw enum text to labels (e.g. a DRAFT view asserts 'Draft', a SUBMITTED view asserts 'Submitted'); keep the action-flow tests and fixtures otherwise unchanged.

All other pages (Login, Dashboard, RequestLeave) and the guards/components modules are untouched.
