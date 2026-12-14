{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Label map in web-leave; leave list renders labels",
      "scope": "Add the canonical status label map to the web leave module and switch the leave list to render labels. (1) In web/src/modules/leave/leave.display.ts — the ONE home of the status display rule — declare beside the existing displayLeaveStatus(status, reversed) the NEW LEAVE_STATUS_LABELS mapping typed Record<LeaveStatus, string>, total and exhaustive over the LeaveStatus enum from web/src/shared/types/index.ts (DRAFT -> 'Draft', SUBMITTED -> 'Submitted', APPROVED -> 'Approved', REJECTED -> 'Rejected', CANCELLED -> 'Cancelled'), with no fallback label and no default case so a future LeaveStatus member is a compile error until labelled; add formatLeaveStatusLabel(status: LeaveStatus): string that reads only from LEAVE_STATUS_LABELS. Do NOT add a third exported composition function — pages compose inline as formatLeaveStatusLabel(displayLeaveStatus(status, reversed)). (2) Export formatLeaveStatusLabel from web/src/modules/leave/index.ts — the module's public entry point and the only way pages reach the mapping. (3) Extend the existing displayLeaveStatus describe block in web/src/modules/leave/leave.service.test.ts (where the display tests already live, ~line 355) with Vitest cases covering all five labels and the reversed composition formatLeaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. (4) In web/src/presentation/pages/LeaveListPage.tsx replace the raw {displayLeaveStatus(request.status, request.reversed)} render with {formatLeaveStatusLabel(displayLeaveStatus(request.status, request.reversed))}, importing formatLeaveStatusLabel from '../../modules/leave/index'. (5) Update web/src/presentation/pages/LeaveListPage.test.tsx to assert the human-readable label per row and that a row with reversed: true shows 'Cancelled' rather than the raw enum. This phase depends on EXISTING files — read them before generating: web/src/shared/types/index.ts (LeaveStatus enum, LeaveRequestListItem — both unchanged), web/src/modules/leave/leave.display.ts, web/src/modules/leave/index.ts, web/src/modules/leave/leave.service.test.ts, web/src/presentation/pages/LeaveListPage.tsx, web/src/presentation/pages/LeaveListPage.test.tsx. Approximately 5 files (the stated per-phase bound). No API response, no stored status and no ?status= filter changes; ILeaveService/LeaveService, leave.actions, leave.validation and IBalanceService are untouched.",
      "dependencies": [],
      "architecture": "web-leave owns the single label map: LEAVE_STATUS_LABELS (Record<LeaveStatus, string>, total over the enum, no fallback, no default case) and formatLeaveStatusLabel(status) declared beside displayLeaveStatus in web/src/modules/leave/leave.display.ts, exported through web/src/modules/leave/index.ts per the dependency rules (pages import only through the module entry point). LeaveStatusDisplay (displayedStatus + label) is produced per render inline as formatLeaveStatusLabel(displayLeaveStatus(status, reversed)) — no third exported function, never persisted, never carried on any API response, never written back into LeaveRequestListItem, never fed to the ?status= filter. web-presentation-pages' LeaveListPage composes the two projections at render time; the label is derived, never added to the projection. Display unit tests live in leave.service.test.ts where the displayLeaveStatus tests already live.",
      "acceptance": [
        "LEAVE_STATUS_LABELS is a Record<LeaveStatus, string> declared beside displayLeaveStatus in web/src/modules/leave/leave.display.ts, total and exhaustive over all five LeaveStatus values with no fallback label and no default case",
        "formatLeaveStatusLabel(status: LeaveStatus): string is exported from web/src/modules/leave/index.ts and reads only from LEAVE_STATUS_LABELS",
        "Vitest display unit tests in web/src/modules/leave/leave.service.test.ts cover all five labels plus formatLeaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "LeaveListPage renders formatLeaveStatusLabel(displayLeaveStatus(request.status, request.reversed)) and a reversed row shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts the label text instead of the raw enum values",
        "No API response, stored status, or ?status= filter changed; web typecheck (tsc --noEmit) and Vitest pass in CI"
      ],
      "reads_files": [
        "web/src/shared/types/index.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.service.test.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Approvals page and leave detail page render labels",
      "scope": "Switch the approvals page and the leave detail page to render human-readable status labels using the mapping Phase 1 added. This phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read them before generating any code that references LEAVE_STATUS_LABELS or formatLeaveStatusLabel; also read web/src/shared/types/index.ts (LeaveStatus, LeaveRequestView — both unchanged). (1) In web/src/presentation/pages/ApprovalsPage.tsx render every status cell through the composition: queue rows as formatLeaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) (the ApprovalsQueueItem `reversed` projection input) and decided rows as formatLeaveStatusLabel(displayLeaveStatus(view.status, false)) (LeaveRequestView carries no reversal flag); import formatLeaveStatusLabel from '../../modules/leave/index' and spell no label in the page. (2) Update web/src/presentation/pages/ApprovalsPage.test.tsx to assert the label text ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of the raw enum in both its queue rows and its decided rows. (3) In web/src/presentation/pages/LeaveDetailPage.tsx change the 'Status:' line from the raw {request.status} to {formatLeaveStatusLabel(displayLeaveStatus(request.status, false))} — the STORED status, because GET /leaves/:id carries no `reversed` and stays unchanged. (4) Update web/src/presentation/pages/LeaveDetailPage.test.tsx to assert the label rather than the enum. Approximately 4 files. IApprovalsService/ApprovalsService, ApprovalsQueueItem and every API response are untouched; web-presentation-pages owns no label logic — every label comes from the web-leave module's index export.",
      "dependencies": [
        "Phase 1 — Label map in web-leave; leave list renders labels"
      ],
      "architecture": "web-presentation-pages consumes Phase 1's index export and owns no label logic. ApprovalsPage labels both row kinds it renders — queue rows composed with the ApprovalsQueueItem `reversed` projection input, decided rows with reversed: false (LeaveRequestView carries no reversal flag). LeaveDetailPage labels the STORED status (equivalent to displayLeaveStatus(status, false)) because GET /leaves/:id carries no `reversed` and stays unchanged — the feature's one accepted asymmetry: a reversed request's original row shows 'Cancelled' on the list but 'Approved' on the detail page. web-approvals is unchanged: IApprovalsService/ApprovalsService (getQueue, decide) and ApprovalsQueueItem own no label logic; the label is derived at render time and never added to any projection or API response.",
      "acceptance": [
        "ApprovalsPage queue rows render formatLeaveStatusLabel(displayLeaveStatus(item.status, item.reversed)) and decided rows render formatLeaveStatusLabel(displayLeaveStatus(view.status, false))",
        "LeaveDetailPage renders formatLeaveStatusLabel(displayLeaveStatus(request.status, false)) — the STORED status; GET /leaves/:id and LeaveRequestView stay unchanged",
        "Neither page spells a label itself; both import formatLeaveStatusLabel from web/src/modules/leave/index.ts (Phase 1 export)",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the label text ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of the raw enum",
        "IApprovalsService/ApprovalsService, ApprovalsQueueItem and every API response are unchanged; web typecheck (tsc --noEmit) and Vitest pass in CI"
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