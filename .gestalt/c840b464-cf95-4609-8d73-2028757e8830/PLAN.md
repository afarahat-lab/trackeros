{
  "phases": [
    {
      "index": 0,
      "title": "Label mapping in web-leave + leave list renders labels",
      "scope": "Add the single home for human-readable status labels in the web leave module, then land the leave list as its first consumer. Approximately 5 files.\n\nEXISTING FILES TO READ FIRST (this phase edits them in place):\n- web/src/modules/leave/leave.display.ts — currently holds displayLeaveStatus(status, reversed), the ONE home for the reversed→CANCELLED display rule. Read it before editing; the new mapping goes beside it, never a second copy.\n- web/src/modules/leave/index.ts — the module's public entry point; other modules may reach the new accessor ONLY through it.\n- web/src/shared/types/index.ts — the canonical LeaveStatus enum (DRAFT|SUBMITTED|APPROVED|REJECTED|CANCELLED). UNCHANGED by this phase; import it from this exact path.\n- web/src/presentation/pages/LeaveListPage.tsx — currently renders the raw enum via displayLeaveStatus(request.status, request.reversed).\n- web/src/presentation/pages/LeaveListPage.test.tsx — existing Vitest test asserting the raw enum.\n\nCHANGES:\n1. In web/src/modules/leave/leave.display.ts, add beside displayLeaveStatus:\n   - `LeaveStatusLabelMap` — `type LeaveStatusLabelMap = Record<LeaveStatus, string>` with exactly DRAFT: 'Draft', SUBMITTED: 'Submitted', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled'. It must be total and exhaustive over the enum at compile time (no index-signature escape hatch, no fallback branch).\n   - `leaveStatusLabel(status: LeaveStatus): string` — pure, total, no I/O, no fallback branch; a direct lookup into LeaveStatusLabelMap. It labels the status it is GIVEN; composition with displayLeaveStatus happens at the call site.\n2. In web/src/modules/leave/index.ts, export `leaveStatusLabel` (and the `LeaveStatusLabelMap` type) alongside the existing `displayLeaveStatus` export. This is the only way other modules may reach it.\n3. NEW web/src/modules/leave/leave.display.test.ts — Vitest unit test covering all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed case: displayLeaveStatus applied FIRST, its result then labelled, so a reversed request labels as 'Cancelled'.\n4. In web/src/presentation/pages/LeaveListPage.tsx, render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing leaveStatusLabel from '../../modules/leave/index'. A reversed row shows 'Cancelled'. The page spells no label itself.\n5. Update web/src/presentation/pages/LeaveListPage.test.tsx to assert the label text ('Submitted', 'Approved', and 'Cancelled' for a reversed row) instead of the raw enum.\n\nOUT OF SCOPE: every API response, the stored status, the `?status=` filter, and the other pages (ApprovalsPage, LeaveDetailPage — Phase 2). No backend file is touched.",
      "dependencies": [],
      "architecture": "web-leave gains the total LeaveStatus→label mapping (LeaveStatusLabelMap + leaveStatusLabel) in leave.display.ts beside displayLeaveStatus, exported through index.ts, with a new Vitest unit test; web-presentation-pages' LeaveListPage becomes the first consumer, rendering leaveStatusLabel(displayLeaveStatus(status, reversed)) so a reversed row shows 'Cancelled'. web-shared-types is unchanged.",
      "acceptance": [
        "leaveStatusLabel returns 'Draft'/'Submitted'/'Approved'/'Rejected'/'Cancelled' for each of the five LeaveStatus values, with no fallback branch",
        "leave.display.test.ts covers all five labels AND the reversed case (displayLeaveStatus applied first, result labelled 'Cancelled')",
        "leaveStatusLabel is exported from web/src/modules/leave/index.ts and importable nowhere else",
        "LeaveListPage renders the label, not the enum; a reversed row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts label text instead of raw enum values",
        "LeaveStatus enum, all API responses, the stored status and the ?status= filter are unchanged",
        "Vitest (web) passes; lint + typecheck clean"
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
      "title": "Approvals and detail pages render labels",
      "scope": "Convert the two remaining status render sites to the Phase 1 label mapping. Approximately 4 files, all under web/src/presentation/pages/.\n\nDEPENDS ON PHASE 1 — read these before generating any code that references the mapping:\n- web/src/modules/leave/leave.display.ts from Phase 1 — defines `leaveStatusLabel(status: LeaveStatus): string` and `LeaveStatusLabelMap` beside the existing `displayLeaveStatus`. Read it for the exact signatures; do not re-declare or re-implement either symbol.\n- web/src/modules/leave/index.ts from Phase 1 — exports `leaveStatusLabel` alongside `displayLeaveStatus`; import from this exact path (the only permitted route).\n- web/src/shared/types/index.ts — canonical `LeaveStatus` enum and `LeaveRequestView` (carries the STORED status, no `reversed` field); unchanged.\n\nCHANGES:\n1. web/src/presentation/pages/ApprovalsPage.tsx — both render sites go through the same composition, and the page spells no label itself:\n   - queue rows (kind 'pending'): `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`\n   - decided rows (kind 'decided'): `leaveStatusLabel(displayLeaveStatus(view.status, false))`\n   Import leaveStatusLabel from '../../modules/leave/index' alongside the existing displayLeaveStatus import.\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — existing Vitest test updated to assert the label text ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows) instead of the raw enum.\n3. web/src/presentation/pages/LeaveDetailPage.tsx — change `<p>Status: {request.status}</p>` to render `leaveStatusLabel(request.status)`. This labels the STORED status: GET /leaves/:id carries no `reversed` and stays unchanged, so NO displayLeaveStatus call here — the detail page composes with the mapping only.\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — existing Vitest test updated to assert the label text instead of the raw enum.\n\nOUT OF SCOPE: no API response, stored status, or `?status=` filter change; LeaveListPage (already converted in Phase 1), DashboardPage, LoginPage, RequestLeavePage and their tests are untouched; no backend file is touched.",
      "dependencies": [
        "Label mapping in web-leave + leave list renders labels"
      ],
      "architecture": "web-presentation-pages' remaining two consumers adopt the Phase 1 mapping: ApprovalsPage renders both its queue rows and its decided rows through leaveStatusLabel(displayLeaveStatus(...)), and LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status (GET /leaves/:id carries no `reversed` and stays unchanged). Their existing Vitest tests assert label text. No other module is touched.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) — a reversed queue row shows 'Cancelled'",
        "ApprovalsPage decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false))",
        "ApprovalsPage spells no label itself — every status renders through the Phase 1 composition",
        "LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status, with no displayLeaveStatus call",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert label text instead of raw enum values",
        "GET /leaves/:id, all API responses, the stored status and the ?status= filter are unchanged",
        "Vitest (web) passes; lint + typecheck clean"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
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