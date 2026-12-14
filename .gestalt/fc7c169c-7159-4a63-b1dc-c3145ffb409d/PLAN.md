{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Label mapping in web-leave, exported and unit-tested, rendered by the leave list",
      "scope": "Add the ONE human-readable label mapping to the web leave module and re-point its first consumer, the leave list. Approximately 5 files (3 modified, 2 of them in web-leave; 1 new test; 1 page + its test modified).\n\n1. Modify `web/src/modules/leave/leave.display.ts` (EXISTS — read it first): beside the UNCHANGED `displayLeaveStatus(status, reversed)`, add `leaveStatusLabel(status: LeaveStatus): string` — a pure, total accessor whose input is the DISPLAYED status (the result of `displayLeaveStatus`), never a (status, reversed) pair. Back it with a `Record<LeaveStatus, string>` mapping (the LeaveStatusLabel mapping), exhaustive over the enum so totality is a compile-time property, never a runtime fallback: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. Do not touch `displayLeaveStatus`.\n2. Modify `web/src/modules/leave/index.ts` (EXISTS): re-export `leaveStatusLabel` beside the existing `displayLeaveStatus` export, so pages import both through the module's public entry point.\n3. Create `web/src/modules/leave/leave.display.test.ts` (NEW, Vitest — the web test runner): assert all five `LeaveStatus` values map to their label, plus the reversed case — `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`.\n4. Modify `web/src/presentation/pages/LeaveListPage.tsx` (EXISTS): render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` where the raw displayed enum renders today (line ~53); import `leaveStatusLabel` through `../../modules/leave/index` alongside the existing `displayLeaveStatus` import. A reversed row now shows 'Cancelled'. The page spells no label itself.\n5. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` (EXISTS): update assertions to the human-readable label (e.g. 'Submitted') instead of the raw enum ('SUBMITTED'), and cover the reversed row showing 'Cancelled'.\n\nThis phase depends on the EXISTING `web/src/shared/types/index.ts` — read it before generating any code that references `LeaveStatus`; the enum is UNCHANGED by this feature (no value added, removed, or aliased) and the label strings are NOT placed there (a label is presentation wording owned by the display rule's module). No API, DB, service, or shared-types change; no new dependency edge.",
      "dependencies": [],
      "architecture": "Foundation first: `leaveStatusLabel` is defined ONCE in web/src/modules/leave/leave.display.ts beside the unchanged `displayLeaveStatus`, as a total mapping over `LeaveStatus` backed by a `Record<LeaveStatus, string>` so a sixth status fails compilation here rather than rendering a raw enum. It is re-exported from the module index (web/src/modules/leave/index.ts) and unit-tested (Vitest) over all five values plus the reversed case. The first consumer, LeaveListPage, then renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows 'Cancelled' — which makes this phase's done-criterion verifiable on its own. Touches web-leave and web-presentation-pages (2 modules, within the cap). No API, DB, or shared-types change.",
      "acceptance": [
        "`leaveStatusLabel` is defined exactly once, in web/src/modules/leave/leave.display.ts, typed `(status: LeaveStatus) => string`, backed by an exhaustive `Record<LeaveStatus, string>`; `displayLeaveStatus` in that file is byte-unchanged",
        "web/src/modules/leave/index.ts re-exports `leaveStatusLabel` beside `displayLeaveStatus`",
        "web/src/modules/leave/leave.display.test.ts (Vitest) covers all five LeaveStatus values → 'Draft'/'Submitted'/'Approved'/'Rejected'/'Cancelled' AND the reversed case: label of displayLeaveStatus(APPROVED, true) === 'Cancelled'",
        "LeaveListPage renders the label through leaveStatusLabel(displayLeaveStatus(request.status, request.reversed)); a reversed row shows 'Cancelled'; the page spells no label literal itself",
        "LeaveListPage.test.tsx asserts human-readable labels (e.g. 'Submitted'), not raw enum text",
        "web/src/shared/types/index.ts, all services, and the API are unchanged; `tsc --noEmit` and Vitest pass in web/"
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
      "title": "Phase 2 — Approvals queue/decided rows and the leave detail page render through the same mapping",
      "scope": "Re-point the two remaining surfaces that render a leave status through the Phase 1 mapping. Approximately 4 files (2 pages + their 2 existing tests, all in web-presentation-pages). No new page, component, service, or dependency edge.\n\n1. Modify `web/src/presentation/pages/ApprovalsPage.tsx` (EXISTS — read it first): wrap BOTH existing `displayLeaveStatus` calls in `leaveStatusLabel` — queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` (line ~141), decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` (line ~123). Import `leaveStatusLabel` through `../../modules/leave/index` alongside the existing `displayLeaveStatus` import. No label is spelled in the page.\n2. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` (EXISTS): replace the raw `{request.status}` (line ~104) with `leaveStatusLabel(request.status)` — the STORED status, because `GET /leaves/:id` carries no reversal flag and its wire contract stays unchanged. Import `leaveStatusLabel` through `../../modules/leave/index`.\n3. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` (EXISTS): assert the human-readable label ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows) instead of raw enum text.\n4. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` (EXISTS): assert the human-readable label (e.g. 'Submitted') instead of the raw enum ('SUBMITTED').\n\nThis phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` (which defines `leaveStatusLabel`) and `web/src/modules/leave/index.ts` (which re-exports it) — read both before generating any code that references the mapping. It also reads the EXISTING `web/src/shared/types/index.ts` for `LeaveStatus` (unchanged). DashboardPage, RequestLeavePage, LoginPage, the guards wiring and the App router are EXISTING and UNCHANGED — no leave status renders there today. No API, DB, service, or shared-types change.",
      "dependencies": [
        "Phase 1 — Label mapping in web-leave, exported and unit-tested, rendered by the leave list"
      ],
      "architecture": "The two surfaces that do not yet route every status through the web-leave display path. ApprovalsPage wraps its two existing `displayLeaveStatus` calls (queue rows `item.status`/`item.reversed`; decided rows `view.status`/`false`) in `leaveStatusLabel`; LeaveDetailPage replaces its raw `{request.status}` with `leaveStatusLabel(request.status)` — the stored status, since `GET /leaves/:id` carries no reversal flag and stays unchanged. The two existing page tests are updated to assert labels ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of enum text. Touches only web-presentation-pages (1 module, within the cap); consumes Phase 1's exports through the module index, adding no new dependency edge.",
      "acceptance": [
        "ApprovalsPage queue rows render leaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render leaveStatusLabel(displayLeaveStatus(view.status, false)); no label literal is spelled in the page",
        "LeaveDetailPage renders leaveStatusLabel(request.status) on the STORED status — no reversal flag is invented and the GET /leaves/:id wire contract is unchanged",
        "ApprovalsPage.test.tsx asserts 'Submitted' (queue) and 'Approved'/'Rejected' (decided) instead of raw enum text",
        "LeaveDetailPage.test.tsx asserts the human-readable label instead of the raw enum",
        "DashboardPage, RequestLeavePage, LoginPage, guards wiring, App router, web/src/shared/types/index.ts, all services and the API are unchanged",
        "`tsc --noEmit` and Vitest pass in web/; every page that renders a leave status now goes through the single mapping"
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