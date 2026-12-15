{
  "phases": [
    {
      "index": 0,
      "title": "Leave-status label mapping in web-leave, rendered by LeaveListPage",
      "scope": "Add the single web-side status label mapping in the web-leave module and render it from LeaveListPage. Approximately 5 files (3 in web-leave, 2 in web-presentation-pages).\n\n1. Modify web/src/modules/leave/leave.display.ts — read it first; it already owns displayLeaveStatus(status, reversed). Add the NEW canonical accessor `leaveStatusLabel(status: LeaveStatus): string` beside displayLeaveStatus, in the same file (the ONE home for status display rules). Implement it as a total, exhaustive `Record<LeaveStatus, string>` (so adding a sixth LeaveStatus value fails compilation) with exactly one entry per value and no default/fallback branch: DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. Pure function of its input: no persistence, no wire writes, no role/page dependence. Import LeaveStatus from '../../shared/types/index' (the existing import in that file) — do NOT redefine or modify the enum; web/src/shared/types/index.ts is UNCHANGED by this feature.\n2. Modify web/src/modules/leave/index.ts — read it first; add `export { displayLeaveStatus, leaveStatusLabel } from './leave.display';` so leaveStatusLabel is exported beside displayLeaveStatus. This index is the only path pages may import either from. Do NOT touch ILeaveService or any service interface — the label mapping is an exported module function, not a service method, per the displayLeaveStatus / getAvailableLeaveActions precedent.\n3. Create web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (Vitest per web/package.json, not Jest). Cover all five labels (leaveStatusLabel(DRAFT) === 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled') and the reversed case: leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. Import both functions from './leave.display' (or the module index) and LeaveStatus from '../../shared/types/index'.\n4. Modify web/src/presentation/pages/LeaveListPage.tsx — read it first; it currently renders the raw enum at `displayLeaveStatus(request.status, request.reversed)` (line ~53). Change that render site to `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` and import leaveStatusLabel from '../../modules/leave/index' (the module index — no page spells a label itself and no second mapping is introduced).\n5. Modify web/src/presentation/pages/LeaveListPage.test.tsx — read it first; update the assertions that currently expect the raw enum: the reversed-row test must assert 'Cancelled' (not the CANCELLED enum), the REJECTED row must show 'Rejected', and the cancelled-in-place row must show 'Cancelled'. Keep the existing buildListItem/buildLeaveService helpers and LeaveRequestListItem shape from web/src/shared/types/index.ts unchanged.\n\nThis phase depends on NO other phase — every file it touches already exists. No API response, no stored status, and the ?status= filter are changed; this is a web presentation change only.",
      "dependencies": [],
      "architecture": "web-leave owns the label mapping: leave.display.ts is the ONE home for status display rules — existing displayLeaveStatus(status, reversed) plus the NEW leaveStatusLabel(status) mapping side by side; the mapping is total over LeaveStatus (exhaustive Record<LeaveStatus, string>, so adding a sixth status fails compilation) and spells each label exactly once. index.ts is the public entry point exporting leaveStatusLabel beside displayLeaveStatus — the only path pages may import either from. leave.display.test.ts is NEW (Vitest per web/package.json) covering all five labels and the reversed case (leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'). No service-interface change: ILeaveService is untouched; the label mapping is an exported module function, not a service method, per the displayLeaveStatus / getAvailableLeaveActions precedent. web-presentation-pages owns LeaveListPage.tsx + LeaveListPage.test.tsx, which render leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); the test asserts 'Cancelled' for a reversed row instead of the CANCELLED enum. web-shared-types (web/src/shared/types/) is UNCHANGED: LeaveStatus (DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED), LeaveRequestView (stored status + reversesRequestId, no `reversed` field) and LeaveRequestListItem (employeeName, reversed, reversedAt) already exist there. Binding: every page renders a status through the web-leave mapping and spells no label itself; no page gains local label state or a second mapping.",
      "acceptance": [
        "leaveStatusLabel is defined ONLY in web/src/modules/leave/leave.display.ts, beside displayLeaveStatus, as a total exhaustive Record<LeaveStatus, string> with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' and no fallback branch",
        "web/src/modules/leave/index.ts exports leaveStatusLabel beside displayLeaveStatus; ILeaveService and every service interface are untouched",
        "New web/src/modules/leave/leave.display.test.ts (Vitest) passes, covering all five labels and leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) and its updated test asserts 'Cancelled' for a reversed row instead of the CANCELLED enum",
        "web/src/shared/types/index.ts is unchanged; no API response, stored status, or ?status= filter changes; CI (lint + tsc --noEmit + Vitest) passes on the phase"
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
      "title": "ApprovalsPage and LeaveDetailPage render the label",
      "scope": "Render the Phase 1 label mapping from the remaining two pages. Approximately 4 files, all in web/src/presentation/pages/ — no web-leave file is modified in this phase.\n\nThis phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read web/src/modules/leave/index.ts before generating any code so the leaveStatusLabel export is taken from the real module entry point, not hallucinated. Also read web/src/shared/types/index.ts for the unchanged LeaveStatus enum and LeaveRequestView shape.\n\n1. Modify web/src/presentation/pages/ApprovalsPage.tsx — read it first; it already imports displayLeaveStatus from '../../modules/leave/index' and renders the raw enum in two places (line ~123 decided rows, line ~141 queue rows). Extend the import with leaveStatusLabel from the SAME module index and label BOTH render sites through the one mapping: queue rows become `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` and decided rows become `leaveStatusLabel(displayLeaveStatus(view.status, false))`. No page spells a label itself and no second mapping or local label state is introduced.\n2. Modify web/src/presentation/pages/ApprovalsPage.test.tsx — read it first; update the assertions that currently expect the raw enum (e.g. SUBMITTED queue rows, decided APPROVED/REJECTED rows) to assert 'Submitted', 'Approved', 'Rejected' instead.\n3. Modify web/src/presentation/pages/LeaveDetailPage.tsx — read it first; it currently renders the raw stored enum at `<p>Status: {request.status}</p>` (line ~104). Change it to `leaveStatusLabel(request.status)`, importing leaveStatusLabel from '../../modules/leave/index'. Deliberately NO displayLeaveStatus composition here: GET /leaves/:id carries no `reversed` and stays unchanged, so the detail page labels the STORED status only.\n4. Modify web/src/presentation/pages/LeaveDetailPage.test.tsx — read it first; update the assertions that currently expect the raw enum to assert the label the page now shows (e.g. 'Submitted' for a SUBMITTED request, 'Approved' for an APPROVED one).\n\nNo API response, no stored status, and the ?status= filter are changed; this is a web presentation change only. After this phase every place a leave status renders (LeaveListPage from Phase 1, ApprovalsPage queue + decided rows, LeaveDetailPage) shows the human-readable label.",
      "dependencies": [
        "Leave-status label mapping in web-leave, rendered by LeaveListPage"
      ],
      "architecture": "web-presentation-pages (web/src/presentation/pages/) owns ApprovalsPage.tsx + ApprovalsPage.test.tsx — labels BOTH its queue rows (displayLeaveStatus(item.status, item.reversed)) and its decided rows (displayLeaveStatus(view.status, false)) through the same mapping — and LeaveDetailPage.tsx + LeaveDetailPage.test.tsx — labels the STORED status only, leaveStatusLabel(request.status): GET /leaves/:id carries no `reversed` and stays unchanged, so no displayLeaveStatus composition here. Binding: every page renders a status through the web-leave mapping (imported from web/src/modules/leave/index.ts, exported in Phase 1) and spells no label itself; no page gains local label state or a second mapping. web-leave and web-shared-types are NOT modified in this phase.",
      "acceptance": [
        "ApprovalsPage labels both its queue rows (leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))) and its decided rows (leaveStatusLabel(displayLeaveStatus(view.status, false))) through the single web-leave mapping, imported from web/src/modules/leave/index.ts",
        "LeaveDetailPage renders leaveStatusLabel(request.status) with no displayLeaveStatus composition — the stored status is labelled because GET /leaves/:id carries no `reversed`",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the human-readable labels ('Submitted', 'Approved', 'Rejected', …) instead of the raw enum values",
        "No page defines a label literal of its own, no second mapping, and no local label state; web-leave files and web/src/shared/types/index.ts are unchanged by this phase",
        "CI (lint + tsc --noEmit + Vitest) passes on the phase; all three pages now render labels, completing the feature's done-when criteria"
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