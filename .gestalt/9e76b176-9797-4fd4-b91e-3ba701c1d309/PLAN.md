# PLAN.md

## Phase 1: Label mapping in web-leave (one place, total over LeaveStatus)

Create the ONE home for human-readable leave-status labels inside the web-leave module. This phase depends on existing files — read them first: `web/src/modules/leave/leave.display.ts` (holds the existing `displayLeaveStatus(status, reversed)` reversed→CANCELLED display rule, which stays UNCHANGED), `web/src/modules/leave/index.ts` (the module's public entry point), and `web/src/shared/types/index.ts` (the canonical `LeaveStatus` enum: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED — already lives there, unchanged).

1. In `web/src/modules/leave/leave.display.ts`, BESIDE the existing `displayLeaveStatus` (do not alter it), add:
   - `LeaveStatusLabel` — a total `Record<LeaveStatus, string>` with exactly: DRAFT: 'Draft', SUBMITTED: 'Submitted', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled'. Declared exhaustively over all five `LeaveStatus` values so a future sixth enum value is a compile error, not a rendered raw enum. No Partial map.
   - `leaveStatusLabel(status: LeaveStatus): string` — the total accessor over `LeaveStatusLabel` and the ONLY way any page obtains a label. Pure function of its argument: no I/O, no state, no locale, no branching on role or page. Returns the exact label string from the map — never undefined, never the raw enum value. No default branch, no `?? status` fallback — totality is enforced by construction by indexing the exhaustive Record.
   - The English strings are final (owner ruling 2026-12-16): no localization layer, no locale parameter, no i18n scaffolding.
2. In `web/src/modules/leave/index.ts`, add the re-export of `leaveStatusLabel` beside the existing `displayLeaveStatus` export, so pages import both display functions only through the module's public entry point.
3. Create `web/src/modules/leave/leave.display.test.ts` (Vitest, matching the style of the existing `web/src/modules/leave/leave.service.test.ts`) covering: all five labels via `leaveStatusLabel` (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'), and the reversed case `leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))` === 'Cancelled'.

Approximately 3 files (2 modified, 1 created). Mapping only — no page changes in this phase, so every existing page test stays green. Touches only the web-leave module.

## Phase 2: Leave list and approvals pages render labels

Make the two surfaces that already call `displayLeaveStatus` render human-readable labels through the Phase 1 mapping. This phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` (now exporting `LeaveStatusLabel` and `leaveStatusLabel(status)`) and `web/src/modules/leave/index.ts` (re-exporting both display functions) — read both before generating any code that references these symbols. Also read the existing `web/src/presentation/pages/LeaveListPage.tsx`, `web/src/presentation/pages/ApprovalsPage.tsx`, `web/src/presentation/pages/LeaveListPage.test.tsx` and `web/src/presentation/pages/ApprovalsPage.test.tsx`.

1. `web/src/presentation/pages/LeaveListPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` (alongside the existing `displayLeaveStatus` import) and render each row's status as `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — the display rule is applied first and its result is what gets labelled. No other change: data fetching, error/loading/empty states, links and dates unchanged.
2. `web/src/presentation/pages/ApprovalsPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` and render BOTH row kinds through the same composition — queue rows: `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; decided rows: `leaveStatusLabel(displayLeaveStatus(view.status, false))`. No other change: decision handling, error/loading/empty states unchanged.
3. `web/src/presentation/pages/LeaveListPage.test.tsx`: swap the enum-text assertions for label assertions — the reversed row (status APPROVED, reversed: true) asserts 'Cancelled' and not 'Approved'/'APPROVED'; the non-reversed REJECTED row asserts 'Rejected'; the in-place CANCELLED row asserts 'Cancelled'. Keep every non-status assertion unchanged.
4. `web/src/presentation/pages/ApprovalsPage.test.tsx`: swap the enum-text assertions for label assertions — the reversed pending row asserts 'Cancelled' (not 'Submitted'); the approved decided row asserts 'Approved'; the rejected decided row asserts 'Rejected'. Keep every non-status assertion unchanged.

Approximately 4 files, all modified (no new files). Delivers the acceptance criterion "a reversed request on the leave list shows 'Cancelled'". Touches only the web-presentation-pages module.

## Phase 3: Leave detail page renders the stored status's label

Make the leave detail page render the label of the STORED status. This phase depends on Phase 1's `web/src/modules/leave/leave.display.ts` and `web/src/modules/leave/index.ts` (which export `leaveStatusLabel(status)`) — read both before generating code that references these symbols. Also read the existing `web/src/presentation/pages/LeaveDetailPage.tsx` and `web/src/presentation/pages/LeaveDetailPage.test.tsx`.

1. `web/src/presentation/pages/LeaveDetailPage.tsx`: import `leaveStatusLabel` from `../../modules/leave/index` and replace the raw `{request.status}` in the 'Status:' paragraph with `leaveStatusLabel(request.status)` — the STORED status, with NO `displayLeaveStatus` call and NO reversal argument, because `GET /leaves/:id` carries no `reversed` field and stays unchanged (owner ruling 2026-12-16: exposing the reversal linkage on the single-read endpoint is a FUTURE feature). No other change: action buttons, error/loading states, dates, comment rows unchanged.
2. `web/src/presentation/pages/LeaveDetailPage.test.tsx`: swap the enum-text assertion `'Status: SUBMITTED'` for `'Status: Submitted'` in the after-action test, and assert the page renders the label for the stored status (e.g. a DRAFT request renders 'Status: Draft') instead of the raw enum. Keep every non-status assertion unchanged.

Approximately 2 files, both modified (no new files). Depends only on Phase 1's mapping; ordered after the list/approvals phase for review granularity. Touches only the web-presentation-pages module.
