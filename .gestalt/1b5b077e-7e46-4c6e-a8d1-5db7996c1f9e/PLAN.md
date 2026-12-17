{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — One label mapping beside displayLeaveStatus, proven on the leave list",
      "scope": "Create the ONE home for human-readable leave status labels beside the existing display rule, and switch the leave list to it. This phase depends on existing files — read them before generating any code: web/src/modules/leave/leave.display.ts (holds displayLeaveStatus, the reversed → CANCELLED projection — do NOT change its behaviour), web/src/modules/leave/index.ts (the module's declared public entry point), web/src/shared/types/index.ts (the UNCHANGED LeaveStatus enum: DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED), and web/src/presentation/pages/LeaveListPage.tsx + LeaveListPage.test.tsx.\n\nApproximately 5 files (3 created/extended in web-leave, 2 in web-presentation-pages):\n\n1. web/src/modules/leave/leave.display.ts — ADD, beside the untouched displayLeaveStatus: `export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` mapping DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' (Record typing makes totality over the five values compile-enforced), and `export function labelLeaveStatus(status: LeaveStatus): string` — pure, total, stateless, returning LEAVE_STATUS_LABELS[status]. These are the CANONICAL names; do not spell 'leaveStatusLabel'. Import LeaveStatus from '../../shared/types/index' as the file already does.\n\n2. web/src/modules/leave/index.ts — ADD barrel exports of labelLeaveStatus and LEAVE_STATUS_LABELS beside the existing `export { displayLeaveStatus } from './leave.display';`. Pages import from this index, never from the file.\n\n3. web/src/modules/leave/leave.display.test.ts — NEW Vitest unit test beside the source (same beside-the-source pattern as web/src/modules/leave/leave.actions.test.ts): assert all five labels, plus the reversed composition `labelLeaveStatus(displayLeaveStatus(anyStatus, true)) === 'Cancelled'` for every LeaveStatus value. Existing displayLeaveStatus tests in web/src/modules/leave/leave.service.test.ts stay untouched.\n\n4. web/src/presentation/pages/LeaveListPage.tsx — extend the existing import from '../../modules/leave/index' (line 3) with labelLeaveStatus and render line 53 as `{labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))}`. The page spells no label itself.\n\n5. web/src/presentation/pages/LeaveListPage.test.tsx — update the existing assertions to labels: 'renders CANCELLED for a reversed row' (line 91) asserts 'Cancelled' and not 'Approved'; the non-reversed REJECTED row asserts 'Rejected'; the cancelled-in-place row asserts 'Cancelled'.\n\nNo API response, no stored status and no ?status= filter changes — web presentation only.",
      "dependencies": [],
      "architecture": "Implements the architecture's recommended Phase 1: the single source of truth (LeaveStatusLabel — LEAVE_STATUS_LABELS + labelLeaveStatus) ships first in web-leave, proven on the leave list, because every page depends on it. Touches exactly 2 modules (web-leave, web-presentation-pages) and 5 files, within both caps.",
      "acceptance": [
        "labelLeaveStatus returns 'Draft'/'Submitted'/'Approved'/'Rejected'/'Cancelled' for the five LeaveStatus values; Record<LeaveStatus, string> typing makes totality compile-enforced",
        "A reversed request on the leave list shows 'Cancelled' (the existing 'renders CANCELLED for a reversed row' test now asserts 'Cancelled')",
        "leave.display.test.ts covers all five labels plus the reversed composition labelLeaveStatus(displayLeaveStatus(anyStatus, true)) === 'Cancelled' for every LeaveStatus value",
        "displayLeaveStatus and the existing displayLeaveStatus tests in leave.service.test.ts are untouched; no API response, stored status or ?status= filter changes",
        "Vitest suite, typecheck and lint pass in CI so the phase deploys independently"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.actions.test.ts",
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
      "title": "Phase 2 — Label the approvals queue and the detail page",
      "scope": "Switch the two remaining status render sites to the Phase 1 label mapping. This phase depends on Phase 1 — read web/src/modules/leave/index.ts (which now barrel-exports labelLeaveStatus) and web/src/modules/leave/leave.display.ts (which defines labelLeaveStatus and displayLeaveStatus) before generating any code that references them. Also read the four files being changed: web/src/presentation/pages/ApprovalsPage.tsx, ApprovalsPage.test.tsx, LeaveDetailPage.tsx, LeaveDetailPage.test.tsx.\n\nApproximately 4 files, all in web-presentation-pages:\n\n1. web/src/presentation/pages/ApprovalsPage.tsx — extend the existing import from '../../modules/leave/index' (line 9) with labelLeaveStatus and route BOTH render sites through the same composed call: queue rows (line 141) become `{labelLeaveStatus(displayLeaveStatus(item.status, item.reversed))}` and decided rows (line 123) become `{labelLeaveStatus(displayLeaveStatus(view.status, false))}`. No page spells a label itself.\n\n2. web/src/presentation/pages/ApprovalsPage.test.tsx — update the existing assertions to labels: 'renders a reversed pending row as CANCELLED' (line 142) asserts 'Cancelled' and not 'Submitted'; the decided-row assertions for APPROVED (line 186) and REJECTED (line 211) assert 'Approved' and 'Rejected'.\n\n3. web/src/presentation/pages/LeaveDetailPage.tsx — import labelLeaveStatus from '../../modules/leave/index' and render line 104 as `<p>Status: {labelLeaveStatus(request.status)}</p>` — the STORED status only, with NO reversal projection, because GET /leaves/:id carries no `reversed` field and stays unchanged. The `request.status` passed to getAvailableLeaveActions (line 94) keeps the raw enum: action availability is a function of the stored status, not the label.\n\n4. web/src/presentation/pages/LeaveDetailPage.test.tsx — update the 'Status: SUBMITTED' assertion (line 259) to 'Status: Submitted'.\n\nDashboardPage, LoginPage and RequestLeavePage are untouched (no status render). No API response, no stored status and no ?status= filter changes — web presentation only.",
      "dependencies": [
        "Phase 1 — One label mapping beside displayLeaveStatus, proven on the leave list"
      ],
      "architecture": "Implements the architecture's recommended Phase 2: the remaining consumers of the Phase 1 export. web-presentation-pages only (1 module, 4 files) — it cannot join Phase 1, which is already at its 5-file ceiling, and the feature's 9 touched files fit no single phase.",
      "acceptance": [
        "Both ApprovalsPage render sites (queue rows and decided rows) render through labelLeaveStatus(displayLeaveStatus(...)); no page spells a label itself",
        "A reversed pending row on the approvals queue shows 'Cancelled'; decided rows show 'Approved'/'Rejected'",
        "LeaveDetailPage shows 'Status: Submitted' for a SUBMITTED request, labelling the STORED status with no reversal projection; GET /leaves/:id is unchanged",
        "Each existing page test asserts the label it now shows; DashboardPage, LoginPage and RequestLeavePage are untouched (no status render)",
        "Vitest suite, typecheck and lint pass in CI so the phase deploys independently on top of Phase 1"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.display.ts",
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