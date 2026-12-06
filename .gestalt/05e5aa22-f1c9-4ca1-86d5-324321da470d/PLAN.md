{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — Add the labelLeaveStatus mapping to web-leave",
      "scope": "Foundation phase — web-leave module only, no page changes. (1) In the EXISTING web/src/modules/leave/leave.display.ts (read it first — it already holds displayLeaveStatus(status, reversed), which stays unchanged), ADD: `export const LeaveStatusLabelMap: Record<LeaveStatus, string>` with exactly the five keys DRAFT: 'Draft', SUBMITTED: 'Submitted', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled' — total over the enum, NO fallback or index-signature key (a missing or extra key must be a compile error); and `export function labelLeaveStatus(displayed: LeaveStatus): string` — the canonical accessor, taking ONLY the displayed status (no reversed flag) — returning `LeaveStatusLabelMap[displayed] ?? displayed`, the codebase's established raw-value drift guard (same `map[key] ?? key` precedent as `actionLabels[action] ?? action` in web/src/presentation/pages/LeaveDetailPage.tsx); it is unreachable for any value the type system admits, so server/client enum drift degrades to the pre-feature raw rendering instead of throwing. (2) In the EXISTING web/src/modules/leave/index.ts, re-export labelLeaveStatus (and the LeaveStatusLabelMap type) beside the existing displayLeaveStatus export — index.ts is the module's declared public entry point and the only path pages may import from. (3) NEW web/src/modules/leave/leave.display.test.ts — Vitest, colocated like the existing web/src/modules/leave/leave.actions.test.ts — covering all five labels ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') and the reversed composition labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. This phase depends on the existing web/src/shared/types/index.ts for the LeaveStatus enum — read it, do NOT modify it. Approximately 3 files (2 modified, 1 new). No page, service, API response, stored status, or ?status= filter changes; the mapping is render-time projection only, never persisted and never written back into any view type.",
      "dependencies": [],
      "architecture": "Architecture: web-leave (web/src/modules/leave/) owns leave.display.ts as the ONE home for status display rules — the existing displayLeaveStatus plus the NEW labelLeaveStatus accessor over LeaveStatusLabelMap (Record<LeaveStatus, string>, total, no fallback key), both re-exported through index.ts. The accessor supersedes any page-local 'leaveStatusLabel' naming. Render-time projection only: never persisted, never crosses the wire, never a ?status= filter value.",
      "acceptance": [
        "web/src/modules/leave/leave.display.ts exports LeaveStatusLabelMap typed Record<LeaveStatus, string> with exactly DRAFT:'Draft', SUBMITTED:'Submitted', APPROVED:'Approved', REJECTED:'Rejected', CANCELLED:'Cancelled' and no fallback key (missing/extra key is a compile error)",
        "labelLeaveStatus(displayed: LeaveStatus): string is exported from leave.display.ts and re-exported from web/src/modules/leave/index.ts; it takes only the displayed status and applies the map[status] ?? status drift guard",
        "displayLeaveStatus is byte-unchanged in behaviour",
        "web/src/modules/leave/leave.display.test.ts (Vitest) covers all five labels and labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "No page, service, API, or shared-types file is modified; CI (lint + tsc --noEmit + tests) passes"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/modules/leave/leave.actions.test.ts"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Label the reversal-aware surfaces: LeaveListPage and ApprovalsPage",
      "scope": "Depends on Phase 1 — read web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts before generating; import labelLeaveStatus ONLY from '../../modules/leave/index' (the module's declared public entry point). web-presentation-pages module only, two reversal-aware surfaces. (1) web/src/presentation/pages/LeaveListPage.tsx: wrap the EXISTING displayLeaveStatus(request.status, request.reversed) render in labelLeaveStatus(...) so each row shows its label and a reversed APPROVED row shows 'Cancelled'. (2) web/src/presentation/pages/ApprovalsPage.tsx: label the pending queue rows as labelLeaveStatus(displayLeaveStatus(item.status, item.reversed)) and the decided rows as labelLeaveStatus(displayLeaveStatus(view.status, false)) — both through the same mapping; no label string spelled inline anywhere. (3)+(4) Update the colocated Vitest tests web/src/presentation/pages/LeaveListPage.test.tsx and web/src/presentation/pages/ApprovalsPage.test.tsx to assert the label text instead of the raw enum: the reversed list row asserts 'Cancelled' and not 'Approved'; the non-reversed REJECTED row asserts 'Rejected'; the in-place CANCELLED row asserts 'Cancelled'; the reversed pending approvals row asserts 'Cancelled' and not 'SUBMITTED'; the decided rows assert 'Approved' / 'Rejected'. Do NOT touch LeaveDetailPage (Phase 3), DashboardPage, RequestLeavePage, LoginPage, or any module/service/API/shared-types file. Approximately 4 files (all modifications to existing files).",
      "dependencies": [
        "Phase 1 — Add the labelLeaveStatus mapping to web-leave"
      ],
      "architecture": "Architecture: web-presentation-pages (web/src/presentation/pages/) owns LeaveListPage and ApprovalsPage. Both already project through displayLeaveStatus; each now renders labelLeaveStatus(displayLeaveStatus(...)) — LeaveListPage over (request.status, request.reversed) from LeaveRequestListItem, ApprovalsPage over (item.status, item.reversed) for queue rows and (view.status, false) for decided rows. A reversed row shows 'Cancelled'. The pages spell no label themselves; web-approvals stays display-blind and unchanged.",
      "acceptance": [
        "LeaveListPage renders each row's status as labelLeaveStatus(displayLeaveStatus(request.status, request.reversed)); a reversed APPROVED row shows 'Cancelled'",
        "ApprovalsPage labels queue rows labelLeaveStatus(displayLeaveStatus(item.status, item.reversed)) and decided rows labelLeaveStatus(displayLeaveStatus(view.status, false)) through the same mapping",
        "LeaveListPage.test.tsx and ApprovalsPage.test.tsx assert label text ('Submitted', 'Approved', 'Rejected', 'Cancelled') and no longer assert raw enum values for rendered statuses",
        "No label string is spelled in either page; both import labelLeaveStatus from ../../modules/leave/index",
        "LeaveDetailPage, DashboardPage, RequestLeavePage, LoginPage and all module/service/API files are untouched; CI (lint + tsc --noEmit + tests) passes"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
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
    },
    {
      "index": 2,
      "title": "Phase 3 — Label the detail page: LeaveDetailPage",
      "scope": "Depends on Phase 1 only (independent of Phase 2) — read web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts before generating; import labelLeaveStatus from '../../modules/leave/index'. web-presentation-pages module only. (1) web/src/presentation/pages/LeaveDetailPage.tsx: replace the raw status render in the `<p>Status: {request.status}</p>` line with labelLeaveStatus(request.status) — the STORED status. This page has NO reversal information (GET /leaves/:id carries no `reversed` and stays unchanged per the feature contract), so there is NO displayLeaveStatus call here. Leave the existing actionLabels map and its `?? action` fallback untouched — it labels action buttons, not statuses. (2) Update the colocated Vitest test web/src/presentation/pages/LeaveDetailPage.test.tsx: the post-submit assertion `screen.getByText('Status: SUBMITTED')` becomes 'Status: Submitted'; add/adjust an assertion that a DRAFT request renders 'Status: Draft'. This completes the feature's done-when: all three pages render labels, the reversed list row shows 'Cancelled' (Phase 2), and the mapping's unit test covers all five values plus the reversed case (Phase 1). Approximately 2 files (both modifications to existing files).",
      "dependencies": [
        "Phase 1 — Add the labelLeaveStatus mapping to web-leave"
      ],
      "architecture": "Architecture: web-presentation-pages owns LeaveDetailPage (+ test). It labels the STORED status via labelLeaveStatus(request.status) — GET /leaves/:id carries no `reversed` and stays unchanged, so no displayLeaveStatus call here. LeaveRequestView and every API response are unchanged; this is a web presentation change only.",
      "acceptance": [
        "LeaveDetailPage renders 'Status: ' + labelLeaveStatus(request.status) with no displayLeaveStatus call",
        "LeaveDetailPage.test.tsx asserts 'Status: Submitted' after a successful submit and 'Status: Draft' for a draft request",
        "GET /leaves/:id, LeaveRequestView and all API/shared-types files are unchanged (no `reversed` added)",
        "CI (lint + tsc --noEmit + tests) passes; all three pages now render labels, completing the feature's done-when"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ]
    }
  ]
}