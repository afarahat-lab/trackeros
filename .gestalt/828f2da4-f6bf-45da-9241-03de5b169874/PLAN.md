{
  "phases": [
    {
      "index": 0,
      "title": "Label mapping in web-leave + first consumer (leave list)",
      "scope": "Establish the single LeaveStatus→label mapping in web-leave and wire the first consumer (leave list). Approximately 5 files.\n\n1. web/src/modules/leave/leave.display.ts — KEEP the existing displayLeaveStatus(status, reversed) exactly as is. ADD the NEW pure function `leaveStatusLabel(status: LeaveStatus): string` beside it, backed by a module-level exhaustive `Record<LeaveStatus, string>` with exactly five pairs: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. The Record must be typed `Record<LeaveStatus, string>` (imported from web/src/shared/types/index.ts) so a future enum value without a label is a compile error — total over LeaveStatus, no fallback, no locale/browser dependence. It consumes a LeaveStatus and produces display text only; it never mutates a stored status, never appears in an API request/response, and never feeds the ?status= filter.\n\n2. web/src/modules/leave/index.ts — re-export `leaveStatusLabel` beside the existing `displayLeaveStatus` export. This module barrel is the ONLY path pages may import leaveStatusLabel through.\n\n3. web/src/modules/leave/leave.display.test.ts (NEW, Vitest, colocated like the existing leave.actions.test.ts) — unit test covering all five labels ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') plus the reversed composition case: `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.\n\n4. web/src/presentation/pages/LeaveListPage.tsx — render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` (display rule first, label second), importing leaveStatusLabel from '../../modules/leave/index'. A reversed list row shows 'Cancelled'. NO API, fetch, or ?status= filter change; `request.status` stays the STORED enum value.\n\n5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing test to assert the label each row now shows (e.g. 'Submitted', not 'SUBMITTED'), including a reversed row rendering 'Cancelled'.\n\nThis phase depends on the EXISTING web/src/shared/types/index.ts — read it before generating any code that references LeaveStatus, LeaveRequestView or LeaveRequestListItem (LeaveRequestListItem carries `reversed: boolean` as render-time-only projection input).",
      "dependencies": [],
      "architecture": "web-leave (web/src/modules/leave/) owns leaveStatusLabel: one total mapping in leave.display.ts beside displayLeaveStatus, exported only through the module index. web-shared-types (web/src/shared/types/) owns the unchanged LeaveStatus enum and the read projections whose `status` stays the STORED enum value (GP-008). Composition rule: display rule first, label second — leaveStatusLabel(displayLeaveStatus(status, reversed)). LeaveListPage is the first consumer; no API, stored-status, or ?status= filter change.",
      "acceptance": [
        "leaveStatusLabel exists in web/src/modules/leave/leave.display.ts as a pure function over an exhaustive Record<LeaveStatus, string> with exactly the five canonical pairs",
        "leaveStatusLabel is re-exported from web/src/modules/leave/index.ts beside displayLeaveStatus",
        "New web/src/modules/leave/leave.display.test.ts covers all five labels and asserts leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) per row; a reversed row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts labels, not raw enum values",
        "No API response, stored status, or ?status= filter change; displayLeaveStatus is unchanged",
        "Vitest suite, lint and typecheck pass in CI"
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
      "title": "Render labels on the remaining pages (approvals, detail)",
      "scope": "Convert the two remaining status render sites to the Phase 1 mapping. Purely mechanical; approximately 4 files, no new module.\n\n1. web/src/presentation/pages/ApprovalsPage.tsx — BOTH render sites go through the label mapping (display rule first, label second): the queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` and the decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))`. Import leaveStatusLabel from '../../modules/leave/index' (the module barrel — the only permitted import path). No page spells a label itself; no API, fetch, or filter change.\n\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing test to assert the labels the queue rows and decided rows now show (e.g. 'Submitted' in the queue, 'Approved'/'Rejected' on decided rows), not raw enum values.\n\n3. web/src/presentation/pages/LeaveDetailPage.tsx — render `leaveStatusLabel(request.status)` on the STORED status, replacing the raw `{request.status}`. The detail page has NO reversal information: it must NOT construct a reversed flag and must NOT call displayLeaveStatus, because GET /leaves/:id carries no `reversed` and stays unchanged. Import leaveStatusLabel from '../../modules/leave/index'.\n\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the existing test to assert the label (e.g. 'Approved', not 'APPROVED').\n\nThis phase depends on Phase 1's web/src/modules/leave/leave.display.ts — read it before generating any code that references leaveStatusLabel — and on web/src/modules/leave/index.ts, which re-exports it. It also reads the EXISTING web/src/shared/types/index.ts for LeaveStatus and LeaveRequestView. No API response, stored status, or ?status= filter change on any page.",
      "dependencies": [
        "Label mapping in web-leave + first consumer (leave list)"
      ],
      "architecture": "web-presentation-pages (web/src/presentation/pages/) owns the three pages; every status renders through leaveStatusLabel(displayLeaveStatus(...)) imported only from the web-leave module barrel. ApprovalsPage wraps both its render sites (queue rows and decided rows); LeaveDetailPage labels the STORED status with no reversed flag — GET /leaves/:id carries no `reversed` and stays unchanged. No API, filter, or fetch change on any page.",
      "acceptance": [
        "ApprovalsPage queue rows and decided rows both render through leaveStatusLabel(displayLeaveStatus(...)); no label is spelled in the page",
        "ApprovalsPage.test.tsx asserts labels for queue and decided rows",
        "LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status and constructs no reversed flag",
        "LeaveDetailPage.test.tsx asserts the label, not the raw enum",
        "GET /leaves/:id, all API responses, the stored status and the ?status= filter are unchanged",
        "Vitest suite, lint and typecheck pass in CI"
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