{
  "phases": [
    {
      "index": 0,
      "title": "Leave-status label mapping in web-leave + LeaveListPage renders it",
      "scope": "Land the single home for the status labels, then its first consumer. Approximately 5 files (3 modified, 1 created, 1 test updated).\n\n1. MODIFY web/src/modules/leave/leave.display.ts — keep the existing `displayLeaveStatus(status, reversed)` function EXACTLY as it is (unchanged), and add beside it the NEW export `leaveStatusLabel`: a total `Record<LeaveStatus, string>` mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. The export IS the Record — pages consume it by bracket indexing (`leaveStatusLabel[status]`), never by calling it. Totality over all five `LeaveStatus` values is compiler-enforced by the Record type. Import `LeaveStatus` from '../../shared/types/index' as the file already does. Do NOT put the mapping in web/src/shared/types/ — web-shared-types explicitly does not own the label mapping; its one home is beside `displayLeaveStatus` in web-leave.\n\n2. MODIFY web/src/modules/leave/index.ts — add `export { displayLeaveStatus, leaveStatusLabel } from './leave.display';` so `leaveStatusLabel` is re-exported beside `displayLeaveStatus`. The module index is the ONLY import path pages may use.\n\n3. CREATE web/src/modules/leave/leave.display.test.ts (NEW, Vitest — web tests use Vitest, not Jest) — unit test covering ALL FIVE `LeaveStatus` values through `leaveStatusLabel` ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') plus the reversed composition: `expect(leaveStatusLabel[displayLeaveStatus(LeaveStatus.APPROVED, true)]).toBe('Cancelled')`. Import both functions from './leave.display' (or the index) and `LeaveStatus` from '../../shared/types/index'.\n\n4. MODIFY web/src/presentation/pages/LeaveListPage.tsx — replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `{leaveStatusLabel[displayLeaveStatus(request.status, request.reversed)]}`; import `leaveStatusLabel` alongside `displayLeaveStatus` from '../../modules/leave/index' (the module index — never from leave.display.ts directly). The page spells NO label literal itself.\n\n5. MODIFY web/src/presentation/pages/LeaveListPage.test.tsx — update the three status assertions from raw enum text to labels: the reversed APPROVED row asserts 'Cancelled' (and NOT 'Approved'); the non-reversed REJECTED row asserts 'Rejected' (and NOT 'Cancelled'); the in-place CANCELLED row asserts 'Cancelled'. Keep every other test unchanged.\n\nThis phase alone satisfies two of the three done-criteria: a reversed request on the leave list shows 'Cancelled', and the mapping has a unit test covering all five values plus the reversed case.",
      "dependencies": [],
      "architecture": "web-leave owns the ONE home for status display rules: web/src/modules/leave/leave.display.ts keeps `displayLeaveStatus(status, reversed)` unchanged and gains `leaveStatusLabel`, a total Record<LeaveStatus, string> (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') consumed by bracket indexing; web/src/modules/leave/index.ts re-exports it beside displayLeaveStatus and is the only import path pages may use; web/src/modules/leave/leave.display.test.ts (NEW, Vitest) covers all five values plus the reversed composition leaveStatusLabel[displayLeaveStatus(APPROVED, true)] === 'Cancelled'. web-presentation-pages owns LeaveListPage.tsx + LeaveListPage.test.tsx rendering leaveStatusLabel[displayLeaveStatus(request.status, request.reversed)] — a reversed row shows 'Cancelled', test updated from asserting the raw enum to asserting the label. Binding page rule: no page spells a label literal. web-shared-types (web/src/shared/types/) is UNCHANGED — it explicitly does NOT own the label mapping; LeaveStatus, LeaveRequestView and LeaveRequestListItem are untouched and `status` stays the STORED enum (GP-008) with `reversed` as render-time projection data never written back. No service, API call or transport change.",
      "acceptance": [
        "web/src/modules/leave/leave.display.ts exports `leaveStatusLabel` as a total Record<LeaveStatus, string> with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', and the existing `displayLeaveStatus` is byte-unchanged",
        "web/src/modules/leave/index.ts re-exports `leaveStatusLabel` beside `displayLeaveStatus`; no page imports from leave.display.ts directly",
        "web/src/modules/leave/leave.display.test.ts (Vitest) covers all five LeaveStatus values and asserts leaveStatusLabel[displayLeaveStatus(LeaveStatus.APPROVED, true)] === 'Cancelled'",
        "LeaveListPage renders leaveStatusLabel[displayLeaveStatus(request.status, request.reversed)] and spells no label literal; a reversed row renders 'Cancelled'",
        "web/src/presentation/pages/LeaveListPage.test.tsx asserts labels ('Cancelled'/'Rejected') instead of raw enum values",
        "Web CI passes: ESLint, tsc --noEmit, and Vitest unit tests for the touched files"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ]
    },
    {
      "index": 1,
      "title": "ApprovalsPage and LeaveDetailPage render the label",
      "scope": "Wire the remaining two status-rendering surfaces to the Phase 1 export. Approximately 4 files (2 pages modified, 2 tests updated). No new module, service, API call or transport change.\n\nThis phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read them before generating any code that references `leaveStatusLabel` or `displayLeaveStatus`; do not re-declare or re-export the mapping anywhere else.\n\n1. MODIFY web/src/presentation/pages/ApprovalsPage.tsx — the queue (pending) row currently renders `{displayLeaveStatus(item.status, item.reversed)}`; change it to `{leaveStatusLabel[displayLeaveStatus(item.status, item.reversed)]}`. The decided row currently renders `{displayLeaveStatus(view.status, false)}`; change it to `{leaveStatusLabel[displayLeaveStatus(view.status, false)]}` — the decided row carries no reversal information, so `reversed` is `false` by construction. Extend the existing import from '../../modules/leave/index' to include `leaveStatusLabel` beside `displayLeaveStatus` (module index only — never from leave.display.ts directly). The page spells NO label literal itself.\n\n2. MODIFY web/src/presentation/pages/ApprovalsPage.test.tsx — update the three status assertions from raw enum text to the labels the page now shows: the decided CANCELLED row asserts 'Cancelled' (and NOT 'Submitted'), the decided APPROVED row asserts 'Approved', and the decided REJECTED row asserts 'Rejected'. Keep the queue fixtures, decision flow and every other test unchanged.\n\n3. MODIFY web/src/presentation/pages/LeaveDetailPage.tsx — the detail page renders the STORED status directly (`<p>Status: {request.status}</p>`); change it to `<p>Status: {leaveStatusLabel[request.status]}</p>`. NO reversal projection is applied here: GET /leaves/:id carries no `reversed` field and stays unchanged, so `displayLeaveStatus` is NOT used on this page — only the bracket-indexed label of the stored status. Import `leaveStatusLabel` from '../../modules/leave/index' (the file already imports `getAvailableLeaveActions` from there — extend that import). The page spells NO label literal itself.\n\n4. MODIFY web/src/presentation/pages/LeaveDetailPage.test.tsx — update status assertions from raw enum text to labels (e.g. a DRAFT view asserts 'Draft', a SUBMITTED view asserts 'Submitted'); keep the action-flow tests and fixtures otherwise unchanged.\n\nAll other pages (Login, Dashboard, RequestLeave) and the guards/components modules are untouched.",
      "dependencies": [
        "Leave-status label mapping in web-leave + LeaveListPage renders it"
      ],
      "architecture": "web-presentation-pages owns ApprovalsPage.tsx + ApprovalsPage.test.tsx — queue rows label leaveStatusLabel[displayLeaveStatus(item.status, item.reversed)], decided rows label leaveStatusLabel[displayLeaveStatus(view.status, false)] (no reversal information by construction), tests updated to assert the labels; and LeaveDetailPage.tsx + LeaveDetailPage.test.tsx — labels the STORED status via leaveStatusLabel[request.status] because GET /leaves/:id carries no `reversed` and stays unchanged, so no reversal projection is applied here. Binding page rule: no page spells a label literal — every status render goes through the web-leave export (leaveStatusLabel from web/src/modules/leave/index.ts, delivered in Phase 1). web-leave and web-shared-types are untouched by this phase: no service method, no API call, no transport change, and LeaveRequestView/LeaveRequestListItem keep `status` as the STORED enum (GP-008).",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel[displayLeaveStatus(item.status, item.reversed)] and decided rows render leaveStatusLabel[displayLeaveStatus(view.status, false)]",
        "LeaveDetailPage renders leaveStatusLabel[request.status] on the STORED status with no reversal projection applied",
        "Both pages import leaveStatusLabel only through web/src/modules/leave/index.ts and spell no label literal themselves",
        "web/src/presentation/pages/ApprovalsPage.test.tsx asserts 'Cancelled', 'Approved' and 'Rejected' instead of raw enum values; web/src/presentation/pages/LeaveDetailPage.test.tsx asserts the labels for its fixture statuses",
        "No other page, guard, component, service or shared type is modified; no API response, stored status or ?status= filter changes",
        "Web CI passes: ESLint, tsc --noEmit, and Vitest unit tests for the touched files"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ]
    }
  ]
}