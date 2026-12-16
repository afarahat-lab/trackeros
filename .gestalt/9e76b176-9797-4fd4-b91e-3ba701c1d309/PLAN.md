{
  "phases": [
    {
      "index": 0,
      "title": "Label mapping in web-leave (one place, total over LeaveStatus)",
      "scope": "Create the ONE home for human-readable leave-status labels inside the web-leave module. This phase depends on existing files — read them first: `web/src/modules/leave/leave.display.ts` (holds the existing `displayLeaveStatus(status, reversed)` reversed→CANCELLED display rule, which stays UNCHANGED), `web/src/modules/leave/index.ts` (the module's public entry point), and `web/src/shared/types/index.ts` (the canonical `LeaveStatus` enum: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED — already lives there, unchanged).\n\n1. In `web/src/modules/leave/leave.display.ts`, BESIDE the existing `displayLeaveStatus` (do not alter it), add:\n   - `LeaveStatusLabel` — a total `Record<LeaveStatus, string>` with exactly: DRAFT: 'Draft', SUBMITTED: 'Submitted', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled'. Declared exhaustively over all five `LeaveStatus` values so a future sixth enum value is a compile error, not a rendered raw enum. No Partial map.\n   - `leaveStatusLabel(status: LeaveStatus): string` — the total accessor over `LeaveStatusLabel` and the ONLY way any page obtains a label. Pure function of its argument: no I/O, no state, no locale, no branching on role or page. Returns the exact label string from the map — never undefined, never the raw enum value. No default branch, no `?? status` fallback — totality is enforced by construction by indexing the exhaustive Record.\n   - The English strings are final (owner ruling 2026-12-16): no localization layer, no locale parameter, no i18n scaffolding.\n2. In `web/src/modules/leave/index.ts`, add the re-export of `leaveStatusLabel` beside the existing `displayLeaveStatus` export, so pages import both display functions only through the module's public entry point.\n3. Create `web/src/modules/leave/leave.display.test.ts` (Vitest, matching the style of the existing `web/src/modules/leave/leave.service.test.ts`) covering: all five labels via `leaveStatusLabel` (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'), and the reversed case `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))` === 'Cancelled'.\n\nApproximately 3 files (2 modified, 1 created). Mapping only — no page changes in this phase, so every existing page test stays green. Touches only the web-leave module.",
      "dependencies": [],
      "architecture": "web-leave owns the label mapping: `LeaveStatusLabel` (total Record<LeaveStatus, string>) and `leaveStatusLabel(status)` live beside the existing `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts`, are re-exported through `web/src/modules/leave/index.ts`, and are unit-tested in `web/src/modules/leave/leave.display.test.ts`. `LeaveStatus` stays in `web/src/shared/types/` (web-shared-types), unchanged. No page, API, or stored-status change.",
      "acceptance": [
        "`LeaveStatusLabel` is a total Record<LeaveStatus, string> with exactly the five mappings DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'; omitting any enum value is a compile error",
        "`leaveStatusLabel(status)` returns the exact label string — never undefined, never the raw enum value — with no default branch, no `?? status` fallback, no Partial map",
        "Both `leaveStatusLabel` and the existing `displayLeaveStatus` are exported from `web/src/modules/leave/index.ts`",
        "`web/src/modules/leave/leave.display.test.ts` covers all five labels plus the reversed composition `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'",
        "`displayLeaveStatus` is unchanged; no page, service, or shared-types file is touched and all existing page tests stay green",
        "CI passes: ESLint, tsc --noEmit, and the web Vitest suite"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/shared/types/index.ts"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.test.ts"
      ]
    },
    {
      "index": 1,
      "title": "Leave list and approvals pages render labels",
      "scope": "Make the two surfaces that already call `displayLeaveStatus` render human-readable labels through the Phase 1 mapping. This phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` (now exporting `LeaveStatusLabel` and `leaveStatusLabel(status)`) and `web/src/modules/leave/index.ts` (re-exporting both display functions) — read both before generating any code that references these symbols. Also read the existing `web/src/presentation/pages/LeaveListPage.tsx`, `web/src/presentation/pages/ApprovalsPage.tsx`, `web/src/presentation/pages/LeaveListPage.test.tsx` and `web/src/presentation/pages/ApprovalsPage.test.tsx`.\n\n1. `web/src/presentation/pages/LeaveListPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` (alongside the existing `displayLeaveStatus` import) and render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — the display rule is applied first and its result is what gets labelled. No other change: data fetching, error/loading/empty states, links and dates unchanged.\n2. `web/src/presentation/pages/ApprovalsPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` and render BOTH row kinds through the same composition — queue rows: `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; decided rows: `leaveStatusLabel(displayLeaveStatus(view.status, false))`. No other change: decision handling, error/loading/empty states unchanged.\n3. `web/src/presentation/pages/LeaveListPage.test.tsx`: swap the enum-text assertions for label assertions — the reversed row (status APPROVED, reversed: true) asserts 'Cancelled' and not 'Approved'/'APPROVED'; the non-reversed REJECTED row asserts 'Rejected'; the in-place CANCELLED row asserts 'Cancelled'. Keep every non-status assertion unchanged.\n4. `web/src/presentation/pages/ApprovalsPage.test.tsx`: swap the enum-text assertions for label assertions — the reversed pending row asserts 'Cancelled' (not 'Submitted'); the approved decided row asserts 'Approved'; the rejected decided row asserts 'Rejected'. Keep every non-status assertion unchanged.\n\nApproximately 4 files, all modified (no new files). Delivers the acceptance criterion \"a reversed request on the leave list shows 'Cancelled'\". Touches only the web-presentation-pages module.",
      "dependencies": [
        "Label mapping in web-leave (one place, total over LeaveStatus)"
      ],
      "architecture": "web-presentation-pages owns `LeaveListPage` and `ApprovalsPage`; both render a status as `leaveStatusLabel(displayLeaveStatus(status, reversed))` — queue rows use `item.reversed`, decided rows keep `false` — importing `leaveStatusLabel` through the `web-leave` module index (`web/src/modules/leave/index.ts`). The stored `status` on `LeaveRequestListItem`/`LeaveRequestView` (web-shared-types) is unchanged and remains the only status that crosses the wire.",
      "acceptance": [
        "`LeaveListPage` renders each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — no raw enum value and no page-local label literal",
        "`ApprovalsPage` renders both queue rows (`item.reversed`) and decided rows (`false`) through the same `leaveStatusLabel(displayLeaveStatus(...))` composition",
        "`LeaveListPage.test.tsx` asserts 'Cancelled' for the reversed row and 'Rejected'/'Cancelled' for the non-reversed rows, with no assertion on raw enum text",
        "`ApprovalsPage.test.tsx` asserts 'Cancelled' for the reversed pending row and 'Approved'/'Rejected' for the decided rows",
        "No change to any API response, service, or `web/src/shared/types/index.ts`; the `?status=` filter semantics are untouched",
        "CI passes: ESLint, tsc --noEmit, and the web Vitest suite"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    },
    {
      "index": 2,
      "title": "Leave detail page renders the stored status's label",
      "scope": "Make the leave detail page render the label of the STORED status. This phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` (which export `leaveStatusLabel(status)`) — read both before generating code that references these symbols. Also read the existing `web/src/presentation/pages/LeaveDetailPage.tsx` and `web/src/presentation/pages/LeaveDetailPage.test.tsx`.\n\n1. `web/src/presentation/pages/LeaveDetailPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` and replace the raw `{request.status}` in the 'Status:' paragraph with `leaveStatusLabel(request.status)` — the STORED status, with NO `displayLeaveStatus` call and NO reversal argument, because `GET /leaves/:id` carries no `reversed` field and stays unchanged (owner ruling 2026-12-16: exposing the reversal linkage on the single-read endpoint is a FUTURE feature). No other change: action buttons, error/loading states, dates, comment rows unchanged.\n2. `web/src/presentation/pages/LeaveDetailPage.test.tsx`: swap the enum-text assertion `'Status: SUBMITTED'` for `'Status: Submitted'` in the after-action test, and assert the page renders the label for the stored status (e.g. a DRAFT request renders 'Status: Draft') instead of the raw enum. Keep every non-status assertion unchanged.\n\nApproximately 2 files, both modified (no new files). Depends only on Phase 1's mapping; ordered after the list/approvals phase for review granularity. Touches only the web-presentation-pages module.",
      "dependencies": [
        "Label mapping in web-leave (one place, total over LeaveStatus)"
      ],
      "architecture": "web-presentation-pages owns `LeaveDetailPage`; it labels the STORED status via `leaveStatusLabel(request.status)` with no reversal argument, because `GET /leaves/:id` returns a bare `LeaveRequestView` (web-shared-types) with no `reversed` field and stays unchanged. The endpoint, the stored status, and the view shape are untouched by this feature.",
      "acceptance": [
        "`LeaveDetailPage` renders `leaveStatusLabel(request.status)` in the 'Status:' paragraph — the STORED status, no `displayLeaveStatus` call, no reversal argument",
        "`LeaveDetailPage.test.tsx` asserts 'Status: Submitted' (label) instead of 'Status: SUBMITTED' (enum) after a successful action, and the label for the stored status on initial render",
        "`GET /leaves/:id`, `LeaveRequestView`, and every service in `web/src/modules/leave/` are unchanged — no field added, renamed, or dropped",
        "No page spells a label literal itself; every rendered label comes from the Phase 1 mapping",
        "CI passes: ESLint, tsc --noEmit, and the web Vitest suite"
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