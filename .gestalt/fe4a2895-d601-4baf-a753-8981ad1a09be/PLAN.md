{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — the label mapping in web-leave, plus the leave list renders it",
      "scope": "Establish the ONE LeaveStatus→human-readable-label mapping in web-leave and convert the leave list to render it. This phase depends on the EXISTING web/src/shared/types/index.ts — read it first: it already declares the LeaveStatus enum (DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED) that the mapping is total over; do NOT modify it. (1) Modify web/src/modules/leave/leave.display.ts: keep the existing displayLeaveStatus(status, reversed) rule EXACTLY as it is (unchanged behaviour), and add beside it the NEW LeaveStatusLabelMap — a module-local `Record<LeaveStatus, string>` with exactly DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled' (exhaustive by construction: a LeaveStatus member without a label is a compile error; pure static catalog, no I/O, no Intl, no state) — plus the exported accessor `leaveStatusLabel(status: LeaveStatus): string` that reads it. Do NOT export the Record itself; leaveStatusLabel is the only exported surface over it. (2) Modify web/src/modules/leave/index.ts to export leaveStatusLabel alongside the existing displayLeaveStatus export, so every page imports through the module boundary and spells no label itself. (3) Create web/src/modules/leave/leave.display.test.ts (NEW, Vitest): assert all five labels, plus the reversed case — displayLeaveStatus applied FIRST, its result labelled, i.e. leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'. (4) Modify web/src/presentation/pages/LeaveListPage.tsx: replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `{leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))}` — the LabelledLeaveStatus composition, display rule first, then label; a reversed row now shows 'Cancelled'. Import leaveStatusLabel from '../../modules/leave/index' (the page already imports displayLeaveStatus from there — no new dependency edge). (5) Modify web/src/presentation/pages/LeaveListPage.test.tsx: update the existing assertions from raw enum values (LeaveStatus.CANCELLED, LeaveStatus.REJECTED, …) to the labels the page now shows ('Cancelled', 'Rejected', …), keeping the reversed-row and non-reversed-row cases. Approximately 5 files total (3 modified in web-leave incl. 1 new test, 2 modified in web-presentation-pages). This phase touches only the web-leave and web-presentation-pages modules; no API, wire shape, or stored status changes.",
      "dependencies": [],
      "architecture": "LeaveStatusLabelMap is a Record<LeaveStatus, string> — exhaustive and single-valued by construction, so a LeaveStatus member without a label is a compile error, never a silent runtime fallback. Pure static catalog: fixed string literals, no I/O, no locale/Intl dependency, no state. It lives module-local in web/src/modules/leave/leave.display.ts beside displayLeaveStatus; the exported surface over it is the leaveStatusLabel(status) accessor — the Record itself is NOT separately exported, so call sites have exactly one thing to use. LabelledLeaveStatus is a named domain CONCEPT, not a new TypeScript type: in code it is the composition expression leaveStatusLabel(displayLeaveStatus(status, reversed)) — display rule first, then label. web-shared-types (web/src/shared/types/) is unchanged: LeaveStatus, LeaveRequestView and LeaveRequestListItem already exist there and this phase adds nothing to them.",
      "acceptance": [
        "leaveStatusLabel(LeaveStatus.DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED) returns exactly 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Cancelled' — proven by the new Vitest unit test covering all five values",
        "The reversed case is covered: leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled' (displayLeaveStatus applied first, its result labelled)",
        "LeaveStatusLabelMap is NOT exported from leave.display.ts; the only new export surface is leaveStatusLabel via web/src/modules/leave/index.ts",
        "LeaveListPage renders the label, not the raw enum; a reversed row (reversed: true, stored APPROVED) shows 'Cancelled'",
        "LeaveListPage.test.tsx asserts the labels the page now shows instead of raw enum values",
        "No API response, view-model field, or ?status= filter changes; displayLeaveStatus itself is byte-unchanged in behaviour",
        "Vitest suite, tsc --noEmit and lint pass in web/"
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
      "title": "Phase 2 — approvals page and leave detail page render labels",
      "scope": "Convert the remaining two status surfaces to the Phase 1 export. This phase depends on web/src/modules/leave/leave.display.ts and web/src/modules/leave/index.ts from Phase 1 — read both before generating any code that references leaveStatusLabel; the accessor and its LeaveStatusLabelMap already exist there and must not be redefined or re-exported from anywhere else. (1) Modify web/src/presentation/pages/ApprovalsPage.tsx: BOTH its queue rows and its decided rows render through the same mapping — the pending row's `{displayLeaveStatus(item.status, item.reversed)}` and the decided row's `{displayLeaveStatus(view.status, false)}` each become `leaveStatusLabel(displayLeaveStatus(...))` (display rule first, then label). Import leaveStatusLabel from '../../modules/leave/index' (the page already imports displayLeaveStatus from there — no new dependency edge). (2) Modify web/src/presentation/pages/LeaveDetailPage.tsx: replace the raw `<p>Status: {request.status}</p>` render with `leaveStatusLabel(request.status)` — it labels the STORED status, because GET /leaves/:id carries no reversal flag and stays unchanged; do NOT pass a reversed argument. Same import path. (3) Modify web/src/presentation/pages/ApprovalsPage.test.tsx: update the existing assertions from raw enum values (LeaveStatus.CANCELLED, LeaveStatus.SUBMITTED, LeaveStatus.APPROVED, …) to the labels the page now shows ('Cancelled', 'Submitted', 'Approved', …), keeping the reversed-pending-row and decided-row cases. (4) Modify web/src/presentation/pages/LeaveDetailPage.test.tsx: update the existing status assertions to the labels the page now shows. Exactly 4 files, all in web-presentation-pages; web-leave and web-shared-types are untouched by this phase. No API, wire shape, or stored status changes.",
      "dependencies": [
        "Phase 1 — the label mapping in web-leave, plus the leave list renders it"
      ],
      "architecture": "web-presentation-pages (web/src/presentation/pages/) owns both pages. ApprovalsPage.tsx — BOTH its queue rows and its decided rows render through the same mapping (displayLeaveStatus first, then label); ApprovalsPage.test.tsx — assertions updated to labels. LeaveDetailPage.tsx — renders leaveStatusLabel(request.status): labels the STORED status, since GET /leaves/:id carries no reversal flag and stays unchanged; LeaveDetailPage.test.tsx — assertions updated to labels. DashboardPage, LoginPage, RequestLeavePage — unchanged (they render no leave status). The phase depends only on web-leave's index export from Phase 1; no other ordering constraint exists, as the two pages are independent of each other.",
      "acceptance": [
        "ApprovalsPage queue rows render the label: a reversed pending row (reversed: true, stored SUBMITTED) shows 'Cancelled', a normal SUBMITTED row shows 'Submitted'",
        "ApprovalsPage decided rows render through the same mapping (displayLeaveStatus first, then label) — an approved decision shows 'Approved'",
        "LeaveDetailPage renders leaveStatusLabel(request.status), labelling the STORED status; GET /leaves/:id and LeaveRequestView stay unchanged (no reversal flag added)",
        "ApprovalsPage.test.tsx and LeaveDetailPage.test.tsx assert the labels the pages now show instead of raw enum values",
        "No page spells a label itself — every status render goes through leaveStatusLabel imported from web/src/modules/leave/index.ts",
        "No API response, view-model field, or ?status= filter changes; DashboardPage, LoginPage and RequestLeavePage remain untouched (they render no leave status)",
        "Vitest suite, tsc --noEmit and lint pass in web/"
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