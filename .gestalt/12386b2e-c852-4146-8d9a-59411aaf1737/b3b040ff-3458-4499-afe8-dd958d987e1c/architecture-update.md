## Human-readable status labels (web) — feature architecture (s1215 #09)

A web presentation change only: every page that shows a leave request's status renders a human-readable label instead of the raw `LeaveStatus` enum. The backend under `src/`, every API response, the stored `status` on `leave_requests`, and the `?status=` filter (which filters on the stored enum) are untouched. No new module, no new dependency edge, no persistence, no API surface.

### Domain entities

Two value objects, neither persisted, neither on the wire, neither holding state:

- **LeaveStatusLabelMap** — the canonical, single-home mapping from each `LeaveStatus` value to its label: DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'. A static catalog (like LeaveType): no lifecycle. Its carrier is typed `Record<LeaveStatus, string>` so totality is compile-time enforced — a sixth enum value cannot compile without a label.
- **DisplayedLeaveStatus** — the label a page actually renders for a row: a pure per-render projection of the row's STORED `status` (GP-008) and, where the read provides it, the `reversed` flag. Present on `LeaveListPage` rows and `ApprovalsPage` queue rows; absent on `LeaveDetailPage` and `ApprovalsPage` decided rows, whose sources (`GET /leaves/:id` and the decide response's `LeaveRequestView`) carry no reversal information.

### Module boundaries and how they fit the existing design

The feature extends the established one-home-projection pattern rather than adding a layer. All three modules exist; none changes shape.

- **web-leave** (`web/src/modules/leave/`) — owns the display surface, side by side in `leave.display.ts`: the existing `displayLeaveStatus(status, reversed)` (the reversed → CANCELLED rule, unchanged) plus the new `leaveStatusLabel(status)`. Reconciled naming: the domain entity `LeaveStatusLabelMap` is realized as the private module-level record `LEAVE_STATUS_LABELS`, whose public face is the exported `leaveStatusLabel` function — exactly how `displayLeaveStatus` is the public face of the reversal rule. The record stays private; the barrel `index.ts` exports the function beside `displayLeaveStatus`, and that barrel is the only thing pages import through. A new `leave.display.test.ts` sits beside the source (the `leave.actions.test.ts` precedent) and covers all five labels plus the reversed case, `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`; the existing `displayLeaveStatus` tests stay in `leave.service.test.ts`.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` and `ApprovalsPage` (queue rows and decided rows alike) render `leaveStatusLabel(displayLeaveStatus(status, reversed))`; no page spells a label literal, and the composition is deliberately not wrapped in a third named function, which would be a second home for the ordering rule. `LeaveDetailPage` renders `leaveStatusLabel(request.status)` — the STORED status: `GET /leaves/:id` carries no `reversed` and stays unchanged, and `reversesRequestId !== null` there means the row IS a reversal (born CANCELLED), never that it was reversed. The resulting asymmetry — a reversed original shows 'Cancelled' in the list and 'Approved' on its own detail page — is decided, accepted behaviour, not a defect.
- **web-shared-types** (`web/src/shared/types/`) — unchanged. `LeaveStatus` stays the canonical enum the mapping is total over; `reversed` stays a list-only projection field on `LeaveRequestListItem` and never reaches `LeaveRequestView`.

The service-interface surface is untouched: no method is added to `ILeaveService`, `IBalanceService` or `IApprovalsService`. The public surface added is an exported pure function, the same pattern the web root already uses for `displayLeaveStatus`, `getAvailableLeaveActions` and `formatUtcDate`.

### Dependency map

No new edge. All three consumer edges (`web-presentation-pages → web-leave`, `web-presentation-pages → web-shared-types`, `web-leave → web-shared-types`) already exist in the union map; the feature only deepens them. The pre-existing edges of `web-presentation-pages` (web-approvals, web-auth, web-employee, web-presentation-components, web-shared-date) and of `web-leave` (web-infrastructure-api) are untouched. Direction stays inward only — presentation → modules → shared — so no cycle is possible.

### Persistence and repositories

None, by the data slice's explicit decision (consistent with the PORT, readiness, web leave workflow and dashboard precedents): no table, no column, no index, no migration, no repository. A labels lookup table was considered and rejected — persisting the mapping would contradict the single-home contract and add a database dependency to a pure client-side render. The one invariant the code agent must preserve: no label is ever written back into any table, wire payload or filter parameter; the row's own `status` stays the STORED status (GP-008 wire honesty).

### Binding rules

1. The five label strings are exact and canonical; the mapping is total over `LeaveStatus`, compile-time exhaustive, and no call site substitutes its own wording, casing or fallback.
2. Composition order is binding: `displayLeaveStatus` is applied FIRST and its result is what gets labelled, so a reversed request renders 'Cancelled'. The composition is never inverted, bypassed, or re-derived from dates, ids or a matching reversal row.
3. Single home: the mapping lives once in `leave.display.ts`, is exported only through the module barrel, and a second copy anywhere in `web/` is a violation.
4. Display-only: never persisted, never on the wire, never a filter or comparison value.
5. Surfaces without reversal data label the stored status as-is (the detail-page asymmetry above).

### Lifecycle states

None introduced — no new state, no transition, no change to any existing lifecycle. The five existing `LeaveRequest` states are exactly the label map's domain.

### Recommended phases

Two phases; the split is forced by the stated 5-files-per-phase bound (`HARNESS.json` `planner.maxFilesPerPhase = 5`), since the feature touches 9 files.

1. **Leave-status label mapping in web-leave + leave list renders labels** (5 files, at the cap): `leave.display.ts`, `index.ts`, the new `leave.display.test.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`. Dependency-ordered — the mapping every page consumes lands first, with its proof — and delivers the done-criterion that a reversed request shows 'Cancelled' on the leave list (tests assert the labels, not enum values).
2. **Approvals page and leave detail page render labels** (4 files — forced by the same cap, as the remaining work would otherwise breach it): `ApprovalsPage.tsx` + test and `LeaveDetailPage.tsx` + test, converting the queue rows, decided rows and the stored-status detail line. Depends only on Phase 1's barrel export.

### Cross-cutting contracts

- **authContract: EMPTY** — no endpoint, no access-control change; the pages keep their existing RequireAuth/RequireApprover guards and role model.
- **errorResponseContract: EMPTY** — no request-handling surface is added or changed; pages keep their existing `role="alert"` rendering of the backend's own error message.
- **transactionContract: EMPTY** — zero writes; GP-001/002/003/005 are not engaged.

### Open questions

None. All three specialist slices recorded zero, and every boundary — the exact strings, the composition order, totality, the detail-page asymmetry — is decided by the feature statement or existing binding rules; no count, range, rounding or unit is derived anywhere.