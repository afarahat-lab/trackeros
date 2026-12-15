{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Label mapping in web-leave + leave list renders labels",
      "scope": "Add the ONE canonical label mapping to the web leave module and make the leave list render it. Approximately 5 files (3 modified, 2 created... precisely: 3 modified, 1 created, 1 modified test — see list below).\n\n1. Modify web/src/modules/leave/leave.display.ts — READ IT FIRST. Keep displayLeaveStatus(status, reversed) EXACTLY as it is (unchanged). Add beside it:\n   - leaveStatusLabel: a Record<LeaveStatus, string> total over all five LeaveStatus values, with the exact labels DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. This is the ONE place in the web app a status is ever turned into prose. Import LeaveStatus from '../../shared/types/index' (it is already imported in this file).\n   - displayLeaveStatusLabel(status: LeaveStatus, reversed: boolean): string — the ONE home of the composition: apply the EXISTING displayLeaveStatus(status, reversed) FIRST, then label its result via leaveStatusLabel, so a reversed request renders 'Cancelled'. No call site may re-spell this order.\n2. Modify web/src/modules/leave/index.ts — add barrel exports of leaveStatusLabel and displayLeaveStatusLabel alongside the existing `export { displayLeaveStatus } from './leave.display'`. Consumers never import leave.display.ts directly; the barrel is the module's public surface.\n3. Create web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (web tests are Vitest, not Jest): assert leaveStatusLabel maps all five LeaveStatus values to their exact labels, and assert the reversed case displayLeaveStatusLabel(LeaveStatus.APPROVED, true) → 'Cancelled' (plus at least one non-reversed case, e.g. displayLeaveStatusLabel(LeaveStatus.SUBMITTED, false) → 'Submitted').\n4. Modify web/src/presentation/pages/LeaveListPage.tsx — READ IT FIRST. Replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `{displayLeaveStatusLabel(request.status, request.reversed)}`, imported from '../../modules/leave/index' (the barrel, never the file). request is a LeaveRequestListItem from web/src/shared/types/index.ts, which carries `reversed` — the input to the display rule. No other change to the page.\n5. Modify web/src/presentation/pages/LeaveListPage.test.tsx — READ IT FIRST. Update the existing assertions that expect raw enum text: the reversed-APPROVED-row test must now expect the row to show 'Cancelled' (and not 'APPROVED' or 'Approved'); the REJECTED non-reversed test expects 'Rejected'; the in-place CANCELLED test expects 'Cancelled'. Keep the test's existing buildListItem/buildLeaveService helpers and structure.\n\nThis phase depends on NO prior phase. Existing files it reads before generating: web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/shared/types/index.ts (LeaveStatus, LeaveRequestListItem — both UNCHANGED by this feature), web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. Do NOT touch ApprovalsPage or LeaveDetailPage — they are Phase 2.",
      "dependencies": [],
      "architecture": "Implements the architecture's Phase 1 exactly: the label mapping lives in ONE place in web-leave (web/src/modules/leave/leave.display.ts, beside the unchanged displayLeaveStatus, exported through the module barrel), total over LeaveStatus as Record<LeaveStatus, string>; displayLeaveStatusLabel is the ONE home of the display-then-label composition so no call site re-spells the order. Pairs the mapping with LeaveListPage so the reversed → 'Cancelled' done-when lands end-to-end. Touches exactly 2 modules (web-leave, web-presentation-pages) and approximately 5 files — the cap of 5 files per phase is why the approvals and detail pages defer to Phase 2.",
      "acceptance": [
        "leaveStatusLabel is total over LeaveStatus: the unit test asserts DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'",
        "displayLeaveStatusLabel(LeaveStatus.APPROVED, true) returns 'Cancelled' (reversal projection applied before labelling)",
        "LeaveListPage renders 'Cancelled' for a reversed APPROVED row and 'Rejected' for a non-reversed REJECTED row — no raw enum value appears on the page",
        "displayLeaveStatus itself is byte-unchanged; no API response, stored status, or ?status= filter behaviour changes",
        "CI passes: ESLint, tsc --noEmit, Vitest unit tests; the Gestalt gate reports no GOLDEN_PRINCIPLE_BREACH or CONSTRAINT_VIOLATION"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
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
      "title": "Phase 2 — Approvals and detail pages render labels",
      "scope": "Make the remaining two pages render labels through the Phase-1 mapping. Approximately 4 files (2 modified pages, 2 modified tests). No new module, no new dependency edge — this phase only consumes the Phase-1 barrel export.\n\nThis phase depends on Phase 1's outputs — READ THEM BEFORE GENERATING ANY CODE: web/src/modules/leave/leave.display.ts (defines leaveStatusLabel, the Record<LeaveStatus, string> total mapping with DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', and displayLeaveStatusLabel(status, reversed), the display-then-label composition) and web/src/modules/leave/index.ts (the barrel that exports both). Import both symbols ONLY from '../../modules/leave/index' — never from leave.display.ts directly.\n\n1. Modify web/src/presentation/pages/ApprovalsPage.tsx — READ IT FIRST. Replace the queue row's `{displayLeaveStatus(item.status, item.reversed)}` with `{displayLeaveStatusLabel(item.status, item.reversed)}` (item is an ApprovalsQueueItem whose read model carries `reversed`), and the decided row's `{displayLeaveStatus(view.status, false)}` with `{displayLeaveStatusLabel(view.status, false)}` (view is a LeaveRequestView from web/src/shared/types/index.ts). Update the import from '../../modules/leave/index' accordingly. No other change to the page.\n2. Modify web/src/presentation/pages/ApprovalsPage.test.tsx — READ IT FIRST. Update every assertion that expects a raw enum value to expect the label instead (e.g. a SUBMITTED queue row shows 'Submitted'; a decided APPROVED view shows 'Approved'; a decided REJECTED view shows 'Rejected'). Keep the existing test structure and helpers.\n3. Modify web/src/presentation/pages/LeaveDetailPage.tsx — READ IT FIRST. Replace `<p>Status: {request.status}</p>` with `<p>Status: {leaveStatusLabel(request.status)}</p>`, imported from '../../modules/leave/index'. Use the STORED status only: request is a LeaveRequestView and GET /leaves/:id carries no `reversed` (the endpoint stays unchanged), so displayLeaveStatusLabel is NOT used here. No other change to the page.\n4. Modify web/src/presentation/pages/LeaveDetailPage.test.tsx — READ IT FIRST. Update assertions that expect the raw enum (e.g. 'Status: SUBMITTED') to expect the label ('Status: Submitted', 'Status: Approved', etc. as the fixtures dictate). Keep the existing test structure and helpers.\n\nDo NOT touch web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, or LeaveListPage — Phase 1 owns them and they are already delivered. web/src/shared/types/index.ts (LeaveStatus, LeaveRequestView) is read-only for this feature.",
      "dependencies": [
        "Phase 1 — Label mapping in web-leave + leave list renders labels"
      ],
      "architecture": "Implements the architecture's Phase 2 exactly: consumes the Phase-1 barrel export of web-leave; no new module and no new dependency edge (web-presentation-pages -> web-leave already exists in the dependency map). ApprovalsPage renders displayLeaveStatusLabel on its queue rows (item.status, item.reversed) and its decided rows (view.status, false); LeaveDetailPage renders leaveStatusLabel(request.status) — the STORED status, because GET /leaves/:id carries no reversal information and stays unchanged. Touches 1 module (web-presentation-pages) and approximately 4 files — the 5-files-per-phase cap is why these 4 files could not join Phase 1.",
      "acceptance": [
        "ApprovalsPage queue rows render the label via displayLeaveStatusLabel(item.status, item.reversed); decided rows render displayLeaveStatusLabel(view.status, false)",
        "LeaveDetailPage renders the label of the STORED status via leaveStatusLabel(request.status) — no reversal information is invented, since GET /leaves/:id is unchanged and carries no `reversed`",
        "Both page test suites assert human-readable labels ('Submitted', 'Approved', 'Rejected', 'Cancelled') and no raw enum value renders on any of the three pages",
        "No page spells a label itself: every status string comes from the Phase-1 mapping imported through the web-leave barrel",
        "CI passes: ESLint, tsc --noEmit, Vitest unit tests; the Gestalt gate reports no GOLDEN_PRINCIPLE_BREACH or CONSTRAINT_VIOLATION"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/shared/types/index.ts",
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