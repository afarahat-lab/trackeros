{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Label mapping in web-leave + leave list renders it",
      "scope": "Add the canonical status-label mapping to the web leave module and make the leave list the first surface to render through it. Approximately 5 files (3 modified, 2 created/rewritten in place).\n\n1. MODIFY web/src/modules/leave/leave.display.ts — read it first; it already owns displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus, which stays UNCHANGED. Add beside it the NEW canonical mapping and lookup, exactly as the architecture names them: a compile-time-exhaustive `Record<LeaveStatus, string>` with exactly one entry per LeaveStatus value — DRAFT -> 'Draft', SUBMITTED -> 'Submitted', APPROVED -> 'Approved', REJECTED -> 'Rejected', CANCELLED -> 'Cancelled' — and the single canonical pure lookup `leaveStatusLabel(status: LeaveStatus): string`, total over every LeaveStatus value, with NO fallback and NO default branch (the Record's exhaustiveness is the guarantee). This file is the ONLY place a status-label literal exists in the web root. Import LeaveStatus from the EXACT existing path '../../shared/types/index' as the file already does — never from a generic shared location.\n\n2. MODIFY web/src/modules/leave/index.ts — read it first; it already exports displayLeaveStatus from './leave.display'. Add `leaveStatusLabel` to that same export line so the mapping leaves the module only through its public entry point, alongside displayLeaveStatus.\n\n3. CREATE web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test (web tests are Vitest, not Jest). Cover ALL FIVE LeaveStatus values through leaveStatusLabel (asserting 'Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') AND the reversed case: `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))` === 'Cancelled' — display first, then label.\n\n4. MODIFY web/src/presentation/pages/LeaveListPage.tsx — read it first; it renders the raw enum today. Render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing both functions from the module barrel '../../modules/leave/index' (or the existing import site for displayLeaveStatus). `request` is a LeaveRequestListItem from web/src/shared/types/index.ts, which carries `reversed`/`reversedAt`; `reversed` is read-only projection data, never written back to any stored field. A reversed row must show 'Cancelled'. The page spells NO label literal itself.\n\n5. MODIFY web/src/presentation/pages/LeaveListPage.test.tsx — read it first; it asserts raw enum text (e.g. toHaveTextContent(LeaveStatus.CANCELLED)). Update to assert the LABELS: a reversed APPROVED row shows 'Cancelled', a non-reversed row shows its label (e.g. 'Rejected' for REJECTED, 'Submitted' for SUBMITTED). Keep Vitest + Testing Library style.\n\nThis phase depends on EXISTING files only — read each before generating: web/src/shared/types/index.ts (owns LeaveStatus, LeaveRequestListItem, LeaveRequestView — all UNCHANGED by this feature), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. No API request or response, no stored status, and the `?status=` filter (which filters on the stored enum) are unchanged. Deliverable outcome: the leave list renders human-readable labels, including 'Cancelled' for a reversed row, with the mapping unit-tested in one place.",
      "dependencies": [],
      "architecture": "Innermost dependency first: web-leave owns the ONE home for display rules (web/src/modules/leave/leave.display.ts). The new leaveStatusLabel mapping is added beside the existing displayLeaveStatus (unchanged), exported through web/src/modules/leave/index.ts, and unit-tested in the NEW web/src/modules/leave/leave.display.test.ts (Vitest) over all five LeaveStatus values plus the reversed case. The leave list (web-presentation-pages) then consumes it: LeaveListPage.tsx renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) so a reversed row shows 'Cancelled' — delivering the reversed-shows-'Cancelled' acceptance criterion in the same phase as the mapping it depends on. Composition order is fixed: display first (displayLeaveStatus), then label (leaveStatusLabel); no page spells a label literal. Pure presentation projection — no API, storage, or filter change.",
      "acceptance": [
        "leaveStatusLabel exists in web/src/modules/leave/leave.display.ts as a compile-time-exhaustive Record<LeaveStatus, string> (DRAFT->'Draft', SUBMITTED->'Submitted', APPROVED->'Approved', REJECTED->'Rejected', CANCELLED->'Cancelled') with lookup leaveStatusLabel(status: LeaveStatus): string — no fallback, no default branch",
        "displayLeaveStatus in web/src/modules/leave/leave.display.ts is byte-unchanged in behaviour",
        "web/src/modules/leave/index.ts exports leaveStatusLabel alongside displayLeaveStatus through the module barrel",
        "NEW web/src/modules/leave/leave.display.test.ts (Vitest) covers all five LeaveStatus values and the reversed case leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "LeaveListPage.tsx renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed row shows 'Cancelled'; the page contains no status-label literal",
        "LeaveListPage.test.tsx asserts label strings ('Cancelled', 'Rejected'/'Submitted') instead of raw enum values, and passes under Vitest",
        "No API request/response, stored status, or ?status= filter behaviour changed; lint + typecheck + web unit tests pass in CI"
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
      "title": "Phase 2 — Approvals page (queue + decided rows) and detail page render the label",
      "scope": "Route the remaining two surfaces through the label mapping delivered in Phase 1. Approximately 4 files (4 modified, 0 created).\n\nThis phase depends on Phase 1 — read web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 BEFORE generating any code: they define and barrel-export `leaveStatusLabel(status: LeaveStatus): string` beside the unchanged `displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus`. Import both from the module barrel '../../modules/leave/index' (or the pages' existing import site for displayLeaveStatus). Also read web/src/shared/types/index.ts (owns LeaveStatus and LeaveRequestView — both UNCHANGED) before generating.\n\n1. MODIFY web/src/presentation/pages/ApprovalsPage.tsx — read it first; it renders raw enum values today. Queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` — `item` is an ApprovalsQueueItem from web/src/modules/approvals/, which carries `reversed: boolean` as read-only projection data. Decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` — the decided LeaveRequestView carries no `reversed`, so the projection input is false. The page spells NO label literal itself.\n\n2. MODIFY web/src/presentation/pages/ApprovalsPage.test.tsx — read it first; it asserts raw enum text (findByText(LeaveStatus.CANCELLED), LeaveStatus.APPROVED, LeaveStatus.REJECTED). Flip those assertions to the LABEL strings: a decided-cancelled row shows 'Cancelled', an approved row shows 'Approved', a rejected row shows 'Rejected', and queue rows show 'Submitted'. Keep Vitest + Testing Library style.\n\n3. MODIFY web/src/presentation/pages/LeaveDetailPage.tsx — read it first; line ~104 renders `<p>Status: {request.status}</p>`. Change it to render `leaveStatusLabel(displayLeaveStatus(request.status, false))`: the detail page labels the STORED status, because GET /leaves/:id carries no `reversed` and stays unchanged — never invent reversal data the API does not provide.\n\n4. MODIFY web/src/presentation/pages/LeaveDetailPage.test.tsx — read it first; update the status assertions from raw enum text (e.g. 'Status: SUBMITTED') to the labels (e.g. 'Status: Submitted', 'Status: Draft'). Keep Vitest + Testing Library style.\n\nNo API request or response, no stored status, and the `?status=` filter are unchanged; this is a web presentation change only. Deliverable outcome: every place a leave status renders today — leave list (Phase 1), approvals queue rows and decided rows, and the leave detail page — shows the human-readable label, each through the single canonical mapping.",
      "dependencies": [
        "Phase 1 — Label mapping in web-leave + leave list renders it"
      ],
      "architecture": "Bound that forces this phase: the at-most-5-files-per-phase limit — the feature touches 9 files and Phase 1 already holds 5, so the remaining four cannot join it. Ordered after Phase 1 by dependency (both pages consume the leaveStatusLabel mapping delivered there through web/src/modules/leave/index.ts). web/src/presentation/pages/ApprovalsPage.tsx routes its queue rows through leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and its decided rows through leaveStatusLabel(displayLeaveStatus(view.status, false)); ApprovalsPage.test.tsx flips its raw-enum assertions to the label strings. web/src/presentation/pages/LeaveDetailPage.tsx renders leaveStatusLabel(displayLeaveStatus(request.status, false)) — the stored status, since GET /leaves/:id carries no reversed and stays unchanged; LeaveDetailPage.test.tsx updates 'Status: SUBMITTED' to 'Status: Submitted'. No page spells a label literal; composition order stays display first, then label.",
      "acceptance": [
        "ApprovalsPage.tsx queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)); decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false))",
        "LeaveDetailPage.tsx renders leaveStatusLabel(displayLeaveStatus(request.status, false)) — the STORED status, since GET /leaves/:id carries no reversed and stays unchanged",
        "Neither page spells a status-label literal; both import leaveStatusLabel and displayLeaveStatus from web/src/modules/leave/index.ts (Phase 1 output)",
        "ApprovalsPage.test.tsx asserts label strings ('Submitted', 'Cancelled', 'Approved', 'Rejected') instead of raw enum values",
        "LeaveDetailPage.test.tsx asserts 'Status: Submitted' / 'Status: Draft' style labels instead of raw enum values",
        "No API request/response, stored status, or ?status= filter behaviour changed; lint + typecheck + web unit tests pass in CI"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/modules/approvals/approvals.service.ts",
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