# Architecture update — Human-readable labels for every leave status (m1214 #14r)

A web-presentation-only change: every surface that renders a leave status renders its human-readable label instead of the raw enum. The stored status, every API response, and the `?status=` filter are unchanged; the backend (`src/`) gains nothing.

## Module dependency map

**Zero new edges.** The three edges this feature exercises all already exist in the declared map, and the direction is the established inward flow (presentation → modules → shared):

- `web-presentation-pages` already imports `web-leave` (all three pages already go through the module barrel) and `web-shared-types`.
- `web-leave` already imports `web-shared-types` (`LeaveStatus`).

Two reconciliation additions to the map, not caused by this feature: `status` and `shared-config` are modules under declared application roots that had no entry (a module absent from the map is one the dependency check cannot constrain), so they now carry entries with empty target lists, as do the other leaf modules (`shared-db`, `shared-errors`, `shared-types`, `web-shared-date`, `web-shared-types`). No other line changed.

## Domain entities

Three entities, two of them new — and neither has state, persistence, or a lifecycle:

- **LeaveStatus** (existing, unchanged) — the canonical enum in `web/src/shared/types/index.ts`. It remains the only thing stored, sent over the wire, and filtered by `?status=`; the mapping is total over exactly its five values and never replaces them.
- **DisplayedLeaveStatus** (new value object) — the output of the existing `displayLeaveStatus(storedStatus, reversed)` projection: the status a surface actually renders. Recomputed per render, never persisted, never written back into a view model, never used as a filter value (GP-008 wire honesty).
- **LeaveStatusLabel** (new pure mapping) — the ONE home for the labels. Reconciled canonical shape: an exhaustive `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` declared module-local in `leave.display.ts` (so a sixth `LeaveStatus` value is a compile error, not a silent raw render), surfaced as the total function `leaveStatusLabel(status)` that reads it. Exported through `web/src/modules/leave/index.ts` exactly as `displayLeaveStatus` is.

The composition every surface renders: `label(displayLeaveStatus(storedStatus, reversed))` — the display rule is applied first and its result is what gets labelled.

## Lifecycle states

**None introduced or changed.** The only lifecycle in play remains the existing LeaveRequest lifecycle (DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED, with GP-008's APPROVED-is-terminal semantics untouched). `DisplayedLeaveStatus` and `LeaveStatusLabel` are lifecycle-free: a render-time projection and a total function, respectively.

## Business rules (binding)

1. **Composition order** — the label is applied to the DISPLAYED status, never the stored status. A reversed APPROVED row shows "Cancelled", never "Approved"; no surface with reversal data may label the raw stored status.
2. **One definition** — exactly one mapping exists, beside `displayLeaveStatus`, exported through the module barrel. No page, component, service, or test fixture spells a label string of its own.
3. **Totality** — `Record<LeaveStatus, string>`: an unmapped value is a compile error, never a fallback to the raw enum.
4. **Exact strings** — DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled". No wording, casing, punctuation, or qualifier variation (no "(reversed)" suffix — reversal is already expressed by the displayed status).
5. **Display-only** — the label never crosses any boundary: not persisted, not sent to the API, not written into a view model, not a filter or comparison value.
6. **Detail-page asymmetry (DECIDED)** — `GET /leaves/:id` carries no `reversed` and stays unchanged, so `LeaveDetailPage` labels the stored status; a reversed request shows "Approved" in detail and "Cancelled" in the list. Forced by a wire contract this feature must not change.
7. **Role-blind** — no RBAC, identity, or authorization logic enters the mapping; access control stays in the existing RequireAuth/RequireApprover guards and services.
8. **Approvals decided row (DECIDED)** — labels with `reversed = false`: a decision response can never be a reversal row, and the page must not synthesize `reversed` from `reversesRequestId`. Only `LeaveRequestListItem` and `ApprovalsQueueItem` carry `reversed` as projection data.

## Conceptual tables

**None.** No table, column, index, or migration. `leave_requests` is unchanged and remains defined once in the earlier leave/cancellation/GP-008 specs. A persisted label table was considered and rejected — it would duplicate a presentation concern into the database.

## Repository interfaces

**None.** No repository on either build is touched; the web data-access boundary stays `IApiClient`/`ApiClient` with no new transport method — all three pages already hold the enum on fetched views.

## Module boundaries

- **web-leave** (`web/src/modules/leave/`) — owns the one label mapping: `leave.display.ts` gains `leaveStatusLabel` beside the unchanged `displayLeaveStatus`; `index.ts` exports it; new `leave.display.test.ts` (Vitest) covers all five values plus the reversed case (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`). No service method, no interface — the module's existing exported-function pattern.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three render sites and their tests: `LeaveListPage` (reversal-aware composition), `ApprovalsPage` (queue rows and decided rows, each through the same composition), `LeaveDetailPage` (stored status). Each existing test asserts the label it now shows; no page spells a label.
- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` and the read projections; unchanged. The labels are a mapping in web-leave, not a shared type.

The feature's public surface is the web-leave barrel export — `ILeaveService`, `IApprovalsService`, and `IBalanceService` are untouched.

## Cross-cutting contracts

All three intentionally empty, matching the feature's surface: **authContract** — no endpoint added or changed, no guard touched, and the mapping is role-blind; **errorResponseContract** — no request-handling surface, so the documented web error contracts remain authoritative without restatement; **transactionContract** — zero writes on either build, no unit of work exists to own.

## Phase recommendations

1. **Label mapping in web-leave + the stored-status surface** (5 files — exactly at the stated cap): `leave.display.ts`, `leave/index.ts`, `leave.display.test.ts` (new), `LeaveDetailPage.tsx`, `LeaveDetailPage.test.tsx`. The mapping lands first with its exhaustiveness test; the detail page co-delivers as the one consumer that labels the stored status, proving the export end-to-end.
2. **Reversal-aware surfaces label through the mapping** (4 files): `LeaveListPage.tsx`/`.test.tsx`, `ApprovalsPage.tsx`/`.test.tsx`. **Bound forcing the split:** the stated 5-files-per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase = 5`) — the feature spans 9 files and phase 1 is already at the cap. Depends only on phase 1's barrel export; adds no new dependency edge.

## Canonical naming decision

**`leaveStatusLabel`** is the canonical exported symbol — no competing name existed across the three slices; the only conflict was intra-domain (function vs `Record`), resolved as function-over-Record so both the exhaustiveness guarantee and the render-time entry point survive. **`DisplayedLeaveStatus`** names the projection value the label is applied to; it is a domain concept only and no type of that name is added to the code. Stack compliance verified across all three slices: TypeScript, Vitest for web tests (never Jest — API-only), React SPA rendering only, no new framework or library.

## Open questions

**None.** All three specialist slices recorded zero, and every boundary semantic — composition order, exact strings, totality, both narrow asymmetries — is decided by the feature text and recorded as binding rules above. No counting, rounding, range, or unit semantics exist in this feature.