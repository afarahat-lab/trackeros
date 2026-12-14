{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — The single label map in web-leave, proven on the leave list",
      "scope": "Add the ONE canonical human-readable label mapping to the web leave module and adopt it on the leave list page. Approximately 5 files (3 modified, 1 new test, 1 modified test).\n\n1. Modify `web/src/modules/leave/leave.display.ts` — beside the EXISTING `displayLeaveStatus(status, reversed)` (which stays unchanged), add `leaveStatusLabel(status: LeaveStatus): string` backed by a single `Record<LeaveStatus, string>` typed so a missing key is a compile error (no runtime fallback): DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. It is a stateless pure display projection, total over every `LeaveStatus` value; it mutates nothing and never appears in an API payload. Import `LeaveStatus` from `../../shared/types/index` (existing, unchanged — the enum is FROZEN at exactly five values by this feature).\n2. Modify `web/src/modules/leave/index.ts` — export `leaveStatusLabel` beside the existing `displayLeaveStatus` export. This module barrel is the ONLY path pages may import either function from.\n3. Create `web/src/modules/leave/leave.display.test.ts` — Vitest unit test (web tests use Vitest, colocated): assert all five labels ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') and the reversed composition `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'` for EVERY `LeaveStatus` value.\n4. Modify `web/src/presentation/pages/LeaveListPage.tsx` — replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing `leaveStatusLabel` from `../../modules/leave/index` (the module barrel, per the dependency rule). `request` is a `LeaveRequestListItem` from `web/src/shared/types/index` whose `reversed` field is the composition input; the stored `status` is never rewritten.\n5. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` — update the existing assertions that expect enum text (`LeaveStatus.CANCELLED`, `LeaveStatus.REJECTED`) to expect the labels instead: a reversed row (stored APPROVED, `reversed: true`) must show 'Cancelled' and NOT 'Approved'; a non-reversed REJECTED row shows 'Rejected'; an in-place CANCELLED row shows 'Cancelled'. Keep the existing Vitest + @testing-library setup (`buildLeaveService`, `buildListItem`, `renderPage` helpers) unchanged.\n\nThis phase depends ONLY on existing files — read `web/src/shared/types/index.ts` (defines `LeaveStatus`, `LeaveRequestListItem`), `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` before generating. No API, stored status, or `?status=` filter changes.",
      "dependencies": [],
      "architecture": "web-leave owns the single label map: `leave.display.ts` is the ONE home for status presentation — the existing `displayLeaveStatus(status, reversed)` reversed→CANCELLED rule plus the NEW `leaveStatusLabel(status)` and the single `LeaveStatus`→label Record (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'). `web/src/modules/leave/index.ts` exports `leaveStatusLabel` beside `displayLeaveStatus` and is the only path pages may import either from. `LeaveStatus` itself stays in `web/src/shared/types/` (multi-module, not moved). The list page is adopted in the same phase because the acceptance case 'a reversed request on the leave list shows Cancelled' exercises the composition where `reversed` actually varies.",
      "acceptance": [
        "`leaveStatusLabel` exists in `web/src/modules/leave/leave.display.ts` as a compile-time-total `Record<LeaveStatus, string>` with exactly the five mappings DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'",
        "`web/src/modules/leave/index.ts` exports `leaveStatusLabel` beside `displayLeaveStatus`; `displayLeaveStatus` itself is unchanged",
        "New `web/src/modules/leave/leave.display.test.ts` (Vitest) covers all five labels AND asserts `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'` for every `LeaveStatus` value",
        "`LeaveListPage` renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — no raw enum text and no page-local label map",
        "`LeaveListPage.test.tsx` asserts a reversed row (stored APPROVED, reversed: true) shows 'Cancelled', and non-reversed rows show their own labels ('Rejected', etc.)",
        "CI passes: lint (ESLint), typecheck (tsc --noEmit), Vitest unit tests, Semgrep — no API response, stored status, or `?status=` filter behaviour changed"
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
      "title": "Phase 2 — Detail and approvals pages adopt the label",
      "scope": "Adopt the Phase 1 label map on the remaining two pages that render a leave status. Approximately 4 files (2 modified pages, 2 modified tests). No new module code — this phase only consumes what Phase 1 exported.\n\nThis phase depends on `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` from Phase 1 — read both before generating any code that references `leaveStatusLabel`; do NOT re-declare or re-implement the mapping locally in any page.\n\n1. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` — replace the raw `<p>Status: {request.status}</p>` render with `leaveStatusLabel(request.status)`, importing `leaveStatusLabel` from `../../modules/leave/index` (the module barrel). `request` is a `LeaveRequestView` from `web/src/shared/types/index`: label the STORED status verbatim — `LeaveRequestView` deliberately carries NO `reversed` field (GET /leaves/:id stays unchanged), so a reversed original shows 'Approved' here. Do not infer reversal from `reversesRequestId` (provenance only, not a display input).\n2. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` — update assertions from raw enum text to the labels ('Submitted', 'Approved', etc.) for the statuses the existing tests exercise.\n3. Modify `web/src/presentation/pages/ApprovalsPage.tsx` — route BOTH render sites through the same composition, importing `leaveStatusLabel` from `../../modules/leave/index`: queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` (an `ApprovalsQueueItem` carries `reversed` copied from its source `LeaveRequestListItem`), and decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` (a `LeaveRequestView` has no `reversed` input). No page-local label text anywhere in the file.\n4. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` — update assertions from enum values to the label text ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows).\n\nRead `web/src/shared/types/index.ts` (defines `LeaveRequestView`, `LeaveRequestListItem`, `LeaveStatus`) and the existing page/test files before generating. Web tests are Vitest, colocated. Presentation-only: no API response, stored status, or `?status=` filter changes; `DashboardPage`, `LoginPage`, `RequestLeavePage` are untouched (they render no leave status).",
      "dependencies": [
        "Phase 1 — The single label map in web-leave, proven on the leave list"
      ],
      "architecture": "web-presentation-pages owns LeaveDetailPage and ApprovalsPage. LeaveDetailPage renders `leaveStatusLabel(request.status)` — the STORED status, because `LeaveRequestView` deliberately has no `reversed` field and GET /leaves/:id stays unchanged. ApprovalsPage routes both render sites through the same composition: queue rows (`ApprovalsQueueItem`, which carries `reversed`) use `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; decided rows (a `LeaveRequestView`) use `leaveStatusLabel(displayLeaveStatus(view.status, false))`. No page-local label text. Both functions are consumed only through `web/src/modules/leave/index.ts`, the module's public entry point.",
      "acceptance": [
        "`LeaveDetailPage` renders `leaveStatusLabel(request.status)` — the stored status labelled, no raw enum text, no reversal inference from `reversesRequestId`",
        "`ApprovalsPage` renders both queue rows and decided rows through `leaveStatusLabel(displayLeaveStatus(...))` with no page-local label text",
        "`LeaveDetailPage.test.tsx` and `ApprovalsPage.test.tsx` (Vitest) assert the label text ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of enum values",
        "No page imports `leaveStatusLabel` from anywhere other than `web/src/modules/leave/index.ts`",
        "CI passes: lint (ESLint), typecheck (tsc --noEmit), Vitest unit tests, Semgrep — every page that shows a leave status now renders the human-readable label; API responses, stored status and the `?status=` filter are unchanged"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    }
  ]
}