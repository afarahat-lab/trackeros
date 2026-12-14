# PLAN.md

## Phase 1: Phase 1 — The single label map in web-leave, proven on the leave list

Add the ONE canonical human-readable label mapping to the web leave module and adopt it on the leave list page. Approximately 5 files (3 modified, 1 new test, 1 modified test).

1. Modify `web/src/modules/leave/leave.display.ts` — beside the EXISTING `displayLeaveStatus(status, reversed)` (which stays unchanged), add `leaveStatusLabel(status: LeaveStatus): string` backed by a single `Record<LeaveStatus, string>` typed so a missing key is a compile error (no runtime fallback): DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. It is a stateless pure display projection, total over every `LeaveStatus` value; it mutates nothing and never appears in an API payload. Import `LeaveStatus` from `../../shared/types/index` (existing, unchanged — the enum is FROZEN at exactly five values by this feature).
2. Modify `web/src/modules/leave/index.ts` — export `leaveStatusLabel` beside the existing `displayLeaveStatus` export. This module barrel is the ONLY path pages may import either function from.
3. Create `web/src/modules/leave/leave.display.test.ts` — Vitest unit test (web tests use Vitest, colocated): assert all five labels ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled') and the reversed composition `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'` for EVERY `LeaveStatus` value.
4. Modify `web/src/presentation/pages/LeaveListPage.tsx` — replace the raw `{displayLeaveStatus(request.status, request.reversed)}` render with `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`, importing `leaveStatusLabel` from `../../modules/leave/index` (the module barrel, per the dependency rule). `request` is a `LeaveRequestListItem` from `web/src/shared/types/index` whose `reversed` field is the composition input; the stored `status` is never rewritten.
5. Modify `web/src/presentation/pages/LeaveListPage.test.tsx` — update the existing assertions that expect enum text (`LeaveStatus.CANCELLED`, `LeaveStatus.REJECTED`) to expect the labels instead: a reversed row (stored APPROVED, `reversed: true`) must show 'Cancelled' and NOT 'Approved'; a non-reversed REJECTED row shows 'Rejected'; an in-place CANCELLED row shows 'Cancelled'. Keep the existing Vitest + @testing-library setup (`buildLeaveService`, `buildListItem`, `renderPage` helpers) unchanged.

This phase depends ONLY on existing files — read `web/src/shared/types/index.ts` (defines `LeaveStatus`, `LeaveRequestListItem`), `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` before generating. No API, stored status, or `?status=` filter changes.

## Phase 2: Phase 2 — Detail and approvals pages adopt the label

Adopt the Phase 1 label map on the remaining two pages that render a leave status. Approximately 4 files (2 modified pages, 2 modified tests). No new module code — this phase only consumes what Phase 1 exported.

This phase depends on `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` from Phase 1 — read both before generating any code that references `leaveStatusLabel`; do NOT re-declare or re-implement the mapping locally in any page.

1. Modify `web/src/presentation/pages/LeaveDetailPage.tsx` — replace the raw `<p>Status: {request.status}</p>` render with `leaveStatusLabel(request.status)`, importing `leaveStatusLabel` from `../../modules/leave/index` (the module barrel). `request` is a `LeaveRequestView` from `web/src/shared/types/index`: label the STORED status verbatim — `LeaveRequestView` deliberately carries NO `reversed` field (GET /leaves/:id stays unchanged), so a reversed original shows 'Approved' here. Do not infer reversal from `reversesRequestId` (provenance only, not a display input).
2. Modify `web/src/presentation/pages/LeaveDetailPage.test.tsx` — update assertions from raw enum text to the labels ('Submitted', 'Approved', etc.) for the statuses the existing tests exercise.
3. Modify `web/src/presentation/pages/ApprovalsPage.tsx` — route BOTH render sites through the same composition, importing `leaveStatusLabel` from `../../modules/leave/index`: queue rows render `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))` (an `ApprovalsQueueItem` carries `reversed` copied from its source `LeaveRequestListItem`), and decided rows render `leaveStatusLabel(displayLeaveStatus(view.status, false))` (a `LeaveRequestView` has no `reversed` input). No page-local label text anywhere in the file.
4. Modify `web/src/presentation/pages/ApprovalsPage.test.tsx` — update assertions from enum values to the label text ('Submitted' for queue rows, 'Approved'/'Rejected' for decided rows).

Read `web/src/shared/types/index.ts` (defines `LeaveRequestView`, `LeaveRequestListItem`, `LeaveStatus`) and the existing page/test files before generating. Web tests are Vitest, colocated. Presentation-only: no API response, stored status, or `?status=` filter changes; `DashboardPage`, `LoginPage`, `RequestLeavePage` are untouched (they render no leave status).
