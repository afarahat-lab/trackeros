# PLAN.md

## Phase 1: Label mapping in web-leave + leave list renders labels

Add the single home for human-readable status labels in the web leave module, then land the leave list as its first consumer. Approximately 5 files.

EXISTING FILES TO READ FIRST (this phase edits them in place):
- web/src/modules/leave/leave.display.ts — currently holds displayLeaveStatus(status, reversed), the ONE home for the reversed→CANCELLED display rule. Read it before editing; the new mapping goes beside it, never a second copy.
- web/src/modules/leave/index.ts — the module's public entry point; other modules may reach the new accessor ONLY through it.
- web/src/shared/types/index.ts — the canonical LeaveStatus enum (DRAFT|SUBMITTED|APPROVED|REJECTED|CANCELLED). UNCHANGED by this phase; import it from this exact path.
- web/src/presentation/pages/LeaveListPage.tsx — currently renders the raw enum via displayLeaveStatus(request.status, request.reversed).
- web/src/presentation/pages/LeaveListPage.test.tsx — existing Vitest test asserting the raw enum.

CHANGES:
1. In web/src/modules/leave/leave.display.ts, add beside displayLeaveStatus:
   - `LeaveStatusLabelMap` — `type LeaveStatusLabelMap = Record<LeaveStatus, string>` with exactly DRAFT: 'Draft', SUBMITTED: 'Submitted', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled'. It must be total and exhaustive over the enum at compile time (no index-signature escape hatch, no fallback branch).
   - `leaveStatusLabel(status: LeaveStatus): string` — pure, total, no I/O, no fallback branch; a direct lookup into LeaveStatusLabelMap. It labels the status it is GIVEN; composition with displayLeaveStatus happens at the call site.
2. In web/src/modules/leave/index.ts, export `leaveStatusLabel` (and the `LeaveStatusLabelMap` type) alongside the existing `displayLeaveStatus` export. This is the only way other modules may reach it.
3. NEW web/src/modules/leave/leave.display.test.ts — Vitest unit test covering all five labels (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled') and the reversed case: displayLeaveStatus applied FIRST, its result then labelled, so a reversed request labels as 'Cancelled'.
4. In web/src/presentation/pages/LeaveListPage.tsx, render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing leaveStatusLabel from '../../modules/leave/index'. A reversed row shows 'Cancelled'. The page spells no label itself.
5. Update web/src/presentation/pages/LeaveListPage.test.tsx to assert the label text ('Submitted', 'Approved', and 'Cancelled' for a reversed row) instead of the raw enum.

OUT OF SCOPE: every API response, the stored status, the `?status=` filter, and the other pages (ApprovalsPage, LeaveDetailPage — Phase 2). No backend file is touched.

## Phase 2: Approvals and detail pages render labels

Convert the two remaining status render sites to the Phase 1 label mapping. Approximately 4 files, all under web/src/presentation/pages/.

DEPENDS ON PHASE 1 — read these before generating any code that references the mapping:
- web/src/modules/leave/leave.display.ts from Phase 1 — defines `leaveStatusLabel(status: LeaveStatus): string` and `LeaveStatusLabelMap` beside the existing `displayLeaveStatus`. Read it for the exact signatures; do not re-declare or re-implement either symbol.
- web/src/modules/leave/index.ts from Phase 1 — exports `leaveStatusLabel` alongside `displayLeaveStatus`; import from this exact path (the only permitted route).
- web/src/shared/types/index.ts — canonical `LeaveStatus` enum and `LeaveRequestView` (carries the STORED status, no `reversed` field); unchanged.

CHANGES:
1. web/src/presentation/pages/ApprovalsPage.tsx — both render sites go through the same composition, and the page spells no label itself:
   - queue rows (kind 'pending'): `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`
   - decided rows (kind 'decided'): `leaveStatusLabel(displayLeaveStatus(view.status, false))`
   Import leaveStatusLabel from '../../modules/leave/index' alongside the existing displayLeaveStatus import.
2. web/src/presentation/pages/ApprovalsPage.test.tsx — existing Vitest test updated to assert the label text ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows) instead of the raw enum.
3. web/src/presentation/pages/LeaveDetailPage.tsx — change `<p>Status: {request.status}</p>` to render `leaveStatusLabel(request.status)`. This labels the STORED status: GET /leaves/:id carries no `reversed` and stays unchanged, so NO displayLeaveStatus call here — the detail page composes with the mapping only.
4. web/src/presentation/pages/LeaveDetailPage.test.tsx — existing Vitest test updated to assert the label text instead of the raw enum.

OUT OF SCOPE: no API response, stored status, or `?status=` filter change; LeaveListPage (already converted in Phase 1), DashboardPage, LoginPage, RequestLeavePage and their tests are untouched; no backend file is touched.
