{
  "phases": [
    {
      "index": 0,
      "title": "Label mapping in web-leave + the stored-status surface (detail page)",
      "scope": "Add the ONE home for human-readable leave-status labels in the web leave module, and switch the one consumer that labels the STORED status (the detail page) to it. Approximately 5 files (3 modified, 1 new, 1 modified test).\n\n1. Modify `web/src/modules/leave/leave.display.ts` (existing — read it first; it already holds `displayLeaveStatus(status, reversed)`, which stays UNCHANGED). Add beside it: a module-local, exhaustive backing constant `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` — DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' — and the exported canonical symbol `leaveStatusLabel(status: LeaveStatus): string`, a pure, total function over `LeaveStatus` that reads the Record (the Record gives compile-time totality; the function is the render-time entry point). Import `LeaveStatus` from `../../shared/types/index`. No service method, no interface, no I/O — this file remains the module's single home for status display.\n\n2. Modify `web/src/modules/leave/index.ts` (existing barrel): export `leaveStatusLabel` beside the existing `displayLeaveStatus` export so pages import through the barrel only.\n\n3. Create `web/src/modules/leave/leave.display.test.ts` (NEW, Vitest — the web SPA uses Vitest, not Jest): unit test covering all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed case: `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`.\n\n4. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` (existing): render `leaveStatusLabel(request.status)` — the STORED status, since GET /leaves/:id carries no reversal info and stays unchanged. Import `leaveStatusLabel` from `../../modules/leave/index` (the barrel). No label spelled in the page.\n\n5. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` (existing): the 'Status: SUBMITTED' assertion becomes 'Status: Submitted'.\n\nThis phase depends on the EXISTING `web/src/shared/types/index.ts` (the `LeaveStatus` enum — UNCHANGED by this feature; read it before generating any code that references its values). It does NOT create any shared-types file and does NOT touch the API, stored status, or the `?status=` filter.",
      "dependencies": [],
      "architecture": "web-leave owns the mapping: `leave.display.ts` is the ONE home for status display — existing `displayLeaveStatus(status, reversed)` (unchanged reversal-aware projection) plus NEW `leaveStatusLabel(status)` backed by the exhaustive module-local `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'); `index.ts` exports `leaveStatusLabel` beside `displayLeaveStatus` so pages import through the barrel only; `leave.display.test.ts` (NEW, Vitest) covers all five labels and the reversed case `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`. web-presentation-pages owns `LeaveDetailPage.tsx`, which renders `leaveStatusLabel(request.status)` — the STORED status, since GET /leaves/:id carries no reversal info and stays unchanged — and `LeaveDetailPage.test.tsx`, where the 'Status: SUBMITTED' assertion becomes 'Status: Submitted'. web-shared-types (`web/src/shared/types/`) owns `LeaveStatus` and is UNCHANGED. No service method or interface is added (ILeaveService/LeaveService, IBalanceService/BalanceService, leave.actions.ts, leave.validation.ts untouched).",
      "acceptance": [
        "`leaveStatusLabel` is exported from `web/src/modules/leave/leave.display.ts` and re-exported through `web/src/modules/leave/index.ts` beside `displayLeaveStatus`",
        "`LEAVE_STATUS_LABELS` is a module-local, exhaustive `Record<LeaveStatus, string>` mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'",
        "`displayLeaveStatus` in `web/src/modules/leave/leave.display.ts` is byte-unchanged",
        "`web/src/modules/leave/leave.display.test.ts` (Vitest) passes, covering all five labels and `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`",
        "`LeaveDetailPage` renders 'Status: Submitted' for a SUBMITTED request (label, not raw enum), and `LeaveDetailPage.test.tsx` asserts the label",
        "No label string is spelled in `LeaveDetailPage.tsx` — it renders only through `leaveStatusLabel`",
        "`web/src/shared/types/index.ts` is unchanged; no API response, stored status, or `?status=` filter changes",
        "Web CI passes: lint + `tsc --noEmit` + Vitest unit tests"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ]
    },
    {
      "index": 1,
      "title": "Reversal-aware surfaces label through the mapping (leave list + approvals)",
      "scope": "Switch the two surfaces that must apply `displayLeaveStatus` FIRST and label its result to the phase-1 mapping. Approximately 4 files (2 modified pages, 2 modified tests). No new module, no new export, no new dependency edge.\n\nThis phase depends on `web/src/modules/leave/index.ts` and `web/src/modules/leave/leave.display.ts` from Phase 1 — read both before generating any code that references `leaveStatusLabel` or `displayLeaveStatus`; the function and its labels are defined there, not here. Also read the EXISTING `web/src/shared/types/index.ts` for `LeaveStatus` (UNCHANGED).\n\n1. Modify `web/src/presentation/pages/LeaveListPage.tsx` (existing): render `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows 'Cancelled', never 'Approved'. Import `leaveStatusLabel` from `../../modules/leave/index` (the barrel, alongside the existing `displayLeaveStatus` import). No label spelled in the page.\n\n2. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` (existing): update the assertions from raw enum text to the labels the page now shows ('Cancelled', 'Rejected', …), including the reversed-row case showing 'Cancelled'.\n\n3. Modify `web/src/presentation/pages/ApprovalsPage.tsx` (existing): BOTH its queue rows — `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` — and its decided rows — `leaveStatusLabel(displayLeaveStatus(view.status, false))` — render through the mapping. The decided asymmetry holds: a decision response can never be a reversal row, so decided rows pass `false` and the page must not synthesize `reversed` from `reversesRequestId`. No label spelled in the page.\n\n4. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` (existing): update the queue/decided assertions to the labels ('Submitted', 'Approved', 'Rejected', 'Cancelled').\n\nEvery API response, the stored status and the `?status=` filter (which filters on the stored enum) are unchanged — this is a web presentation change only.",
      "dependencies": [
        "Label mapping in web-leave + the stored-status surface (detail page)"
      ],
      "architecture": "web-presentation-pages owns all four files. `LeaveListPage.tsx` renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows 'Cancelled'; `LeaveListPage.test.tsx` has its existing assertions updated from raw enum text to the labels ('Cancelled', 'Rejected', …). `ApprovalsPage.tsx` renders BOTH its queue rows (`displayLeaveStatus(item.status, item.reversed)`) and its decided rows (`displayLeaveStatus(view.status, false)`) through the mapping, with no label spelled in the page; `ApprovalsPage.test.tsx` has its queue/decided assertions updated to labels ('Submitted', 'Approved', 'Rejected', 'Cancelled'). Both pages import `leaveStatusLabel` through the `web-leave` barrel (`web/src/modules/leave/index.ts`) delivered in Phase 1 — no new dependency edge is added (web-presentation-pages -> web-leave already exists). web-shared-types stays UNCHANGED: no API response, stored status, or `?status=` filter changes.",
      "acceptance": [
        "`LeaveListPage` renders each row's status as its label via `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, and a reversed row shows 'Cancelled'",
        "`LeaveListPage.test.tsx` asserts labels ('Cancelled', 'Rejected', …) instead of raw enum text",
        "`ApprovalsPage` renders both queue rows and decided rows through the mapping, passing `false` for decided rows and never synthesizing `reversed` from `reversesRequestId`",
        "`ApprovalsPage.test.tsx` asserts labels ('Submitted', 'Approved', 'Rejected', 'Cancelled') for queue and decided rows",
        "No label string is spelled in either page — both render only through the phase-1 export imported from `web/src/modules/leave/index`",
        "No API response, stored status, or `?status=` filter changes; `web/src/shared/types/index.ts` is untouched",
        "Web CI passes: lint + `tsc --noEmit` + Vitest unit tests"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    }
  ]
}