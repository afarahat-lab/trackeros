{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — The one label map in web-leave, proven on the leave list",
      "scope": "Establish the single source of truth for human-readable leave-status labels in web-leave, then prove it on the leave list. Approximately 5 files.\n\n1. EDIT web/src/modules/leave/leave.display.ts — read it first; it already owns displayLeaveStatus(status, reversed). ADD leaveStatusLabel beside it: a module-level `const leaveStatusLabel: Record<LeaveStatus, string>` that is EXHAUSTIVE over the enum (compile-time totality, no runtime fallback to the raw enum value) with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', plus `export function leaveStatusLabel(status: LeaveStatus): string` returning from that map. Its input is a single DISPLAYED LeaveStatus — the result of displayLeaveStatus(status, reversed) — never the (status, reversed) pair. Import LeaveStatus from '../../shared/types/index' (web-shared-types), which is UNCHANGED by this feature. Do not touch displayLeaveStatus's existing logic or doc comment beyond noting the new neighbour.\n2. EDIT web/src/modules/leave/index.ts — add `export { leaveStatusLabel } from './leave.display';` beside the existing displayLeaveStatus export, so pages import it only through the module's public entry point (modules-import-only-through-index rule).\n3. CREATE web/src/modules/leave/leave.display.test.ts (NEW, Vitest — the web SPA's test runner) — unit test covering ALL FIVE labels (each LeaveStatus value → its exact label string) and the reversed composition: displayLeaveStatus(status, true) → 'Cancelled' for every status, i.e. the label of the displayed status of a reversed request is always 'Cancelled'.\n4. EDIT web/src/presentation/pages/LeaveListPage.tsx — read it first; it currently renders `{displayLeaveStatus(request.status, request.reversed)}`. Change to render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing leaveStatusLabel from '../../modules/leave/index'. No label is spelled in the page.\n5. EDIT web/src/presentation/pages/LeaveListPage.test.tsx — update assertions: each row shows the human label ('Draft'/'Submitted'/'Approved'/'Rejected' as seeded), and a REVERSED request row shows 'Cancelled'.\n\nNo API change, no service change, no web/src/shared/types change, no web-approvals change. This phase depends on these EXISTING files — read each before generating: web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/shared/types/index.ts (LeaveStatus enum), web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx.",
      "dependencies": [],
      "architecture": "web-leave owns the ONE home for leave-status display rules: leave.display.ts keeps existing displayLeaveStatus(status, reversed) and gains leaveStatusLabel — a total, exhaustive Record<LeaveStatus, string> (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') declared beside it, taking a single displayed LeaveStatus (the result of displayLeaveStatus), never the (status, reversed) pair. index.ts exports leaveStatusLabel beside displayLeaveStatus before any page imports it. leave.display.test.ts (NEW) covers all five labels and the reversed composition displayLeaveStatus(status, true) → 'Cancelled'. web-presentation-pages' LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed request shows 'Cancelled'. ILeaveService/LeaveService, getAvailableLeaveActions/canApproveLeave, validateLeaveRequestInput, IBalanceService/BalanceService are all unchanged — no service method is added. web-shared-types (LeaveStatus and all DTOs) is unchanged. Pure presentation-only projection: never persisted, never on the wire.",
      "acceptance": [
        "leaveStatusLabel exists ONLY in web/src/modules/leave/leave.display.ts, beside displayLeaveStatus, as an exhaustive Record<LeaveStatus, string> with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'",
        "leaveStatusLabel is exported through web/src/modules/leave/index.ts beside displayLeaveStatus",
        "New Vitest unit test web/src/modules/leave/leave.display.test.ts covers all five labels and the reversed composition displayLeaveStatus(status, true) → 'Cancelled'",
        "LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) and spells no label itself; its test asserts a reversed request row shows 'Cancelled'",
        "No change to any API response, the stored status, the ?status= filter, web/src/shared/types/index.ts, or any service in web-leave",
        "CI passes: lint + tsc --noEmit + Vitest unit tests on the web root"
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
      "title": "Phase 2 — Approvals and detail pages label through the same map",
      "scope": "Route the remaining two status-rendering pages through the Phase 1 label map. Approximately 4 files. web-approvals itself is UNTOUCHED — labelling happens at render time in the page, never in the service or its read models.\n\nThis phase depends on Phase 1 — read web/src/modules/leave/leave.display.ts (leaveStatusLabel, the exhaustive Record<LeaveStatus, string>) and web/src/modules/leave/index.ts (its public export) BEFORE generating any code that references them; never re-declare or copy the label map into a page.\n\n1. EDIT web/src/presentation/pages/ApprovalsPage.tsx — read it first; it already imports displayLeaveStatus from '../../modules/leave/index'. Extend that import with leaveStatusLabel. QUEUE rows (currently `{displayLeaveStatus(item.status, item.reversed)}`) render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; DECIDED rows (currently `{displayLeaveStatus(view.status, false)}`) render `leaveStatusLabel(displayLeaveStatus(view.status, false))`. No label string is spelled anywhere in the page.\n2. EDIT web/src/presentation/pages/ApprovalsPage.test.tsx — update assertions: queue rows show the human label for their displayed status, and a reversed queue item shows 'Cancelled'; a decided row shows the label of its decided status (e.g. 'Approved'/'Rejected'), not the raw enum.\n3. EDIT web/src/presentation/pages/LeaveDetailPage.tsx — read it first; it currently renders the raw enum at `<p>Status: {request.status}</p>`. Change to render `leaveStatusLabel(request.status)` on the STORED status — GET /leaves/:id is UNCHANGED and carries no reversal flag, so no displayLeaveStatus call here; a reversal row is born CANCELLED and still shows 'Cancelled' via its stored status. Import leaveStatusLabel from '../../modules/leave/index'.\n4. EDIT web/src/presentation/pages/LeaveDetailPage.test.tsx — update assertions: the detail page shows the human label for the stored status (e.g. 'Approved' renders as 'Approved', not 'APPROVED'), and a stored-CANCELLED request shows 'Cancelled'.\n\nDashboardPage, RequestLeavePage, LoginPage and their tests are unchanged. No API change, no service change, no web/src/shared/types change. Existing files this phase reads first: web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts (both from Phase 1), web/src/presentation/pages/ApprovalsPage.tsx, web/src/presentation/pages/ApprovalsPage.test.tsx, web/src/presentation/pages/LeaveDetailPage.tsx, web/src/presentation/pages/LeaveDetailPage.test.tsx.",
      "dependencies": [
        "Phase 1 — The one label map in web-leave, proven on the leave list"
      ],
      "architecture": "web-presentation-pages' remaining two consumers label through the Phase 1 map. ApprovalsPage renders leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) on queue rows and leaveStatusLabel(displayLeaveStatus(view.status, false)) on decided rows — no label spelled in the page. LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status, because GET /leaves/:id is unchanged and carries no reversal flag (a GP-008 reversal row is born CANCELLED, so it still shows 'Cancelled' via its stored status). web-approvals is untouched: IApprovalsService/ApprovalsService (getQueue, decide) gains no method, and ApprovalsQueueItem stays an unchanged module-local read-model projection carrying reversed as read-only projection input — labelling happens at render time in the page, never in the module. DashboardPage, RequestLeavePage, LoginPage and their tests are unchanged. No API response, stored status, or ?status= filter changes.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)); no label string is spelled in the page",
        "ApprovalsPage.test.tsx asserts a reversed queue item shows 'Cancelled' and decided rows show their decided-status label, not the raw enum",
        "LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status with no displayLeaveStatus call (GET /leaves/:id unchanged, carries no reversal flag)",
        "LeaveDetailPage.test.tsx asserts the human label for the stored status, including 'Cancelled' for a stored-CANCELLED reversal row",
        "web/src/modules/approvals/ is byte-unchanged — no service method added, no labelling in the module",
        "DashboardPage, RequestLeavePage, LoginPage and their tests are unchanged; CI passes lint + tsc --noEmit + Vitest on the web root"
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