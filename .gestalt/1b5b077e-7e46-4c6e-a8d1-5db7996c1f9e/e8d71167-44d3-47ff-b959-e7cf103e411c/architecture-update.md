# Human-readable labels for every leave status

_A web-presentation-only feature. Every page that renders a leave request's status stops showing the raw enum (`SUBMITTED`, `APPROVED`, …) and shows a human-readable label instead. No API response, no stored status and no `?status=` filter changes; no new module, no new dependency edge, no new table._

## Domain entities

Four entities, two of them untouched:

- **LeaveStatus** (existing, unchanged) — the canonical five-value enum in `web/src/shared/types/index.ts`. It remains the stored status, the wire value of every response, and the currency the `?status=` filter matches on. Nothing is added, removed or renamed; it is the closed domain the new label mapping must be total over.
- **DisplayedLeaveStatus** (new, non-persisted value object) — names the middle stage of the rendering pipeline: the result of the existing `displayLeaveStatus(sourceStatus, reversed)`, i.e. `CANCELLED` when the request has been reversed, otherwise the row's own stored status. It is a re-projection of the same `LeaveStatus` type and is never written back anywhere.
- **LeaveStatusLabel** (new, non-persisted pure mapping) — the exported function `labelLeaveStatus(status: LeaveStatus): string`, backed by a `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` record. Typed as a `Record` over the enum, totality over all five values is compile-enforced: a future sixth `LeaveStatus` without a label is a compile error, never a silent fallthrough to the raw enum.
- **LeaveRequestView** (existing, unchanged) — the read-only wire projection (`LeaveRequestListItem extends LeaveRequestView` with `reversed`/`reversedAt`) whose `status` and `reversesRequestId` every page renders. No field is added, renamed or dropped; the pages already hold everything the feature needs.

The mapping consumes a `DisplayedLeaveStatus`'s value and returns one of exactly five strings: DRAFT→"Draft", SUBMITTED→"Submitted", APPROVED→"Approved", REJECTED→"Rejected", CANCELLED→"Cancelled". No pluralization, no per-page variation, no locale parameter.

## Lifecycle states

None introduced, removed or changed. The existing **LeaveRequest / LeaveRequestView lifecycle: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED** is carried forward unchanged (a GP-008 reversal row is born CANCELLED, terminal and inert). `DisplayedLeaveStatus` and `LeaveStatusLabel` are stateless projections over that closed set, not lifecycle holders.

## Business rules (binding)

1. **Single canonical mapping.** Every web surface renders a status through `labelLeaveStatus`, defined once in `web/src/modules/leave/leave.display.ts` beside `displayLeaveStatus` and exported through the module's `index.ts`. No page spells a label literal; no second mapping may exist anywhere in the web root — the same one-home discipline the ratified `displayLeaveStatus` rule established.
2. **Totality, enforced.** One label per enum value with the exact strings above; a unit test covers all five values plus the reversed composition case, and the `Record<LeaveStatus, string>` typing makes a missing label a compile/test failure.
3. **Fixed composition order.** The reversal projection runs first and its result is what gets labelled: `labelLeaveStatus(displayLeaveStatus(status, reversed))` — never a label of the raw stored status. A reversed request (stored APPROVED, `reversesRequestId` set) therefore renders "Cancelled" on every surface that knows it was reversed. The two functions compose; neither absorbs or bypasses the other, and no surface re-derives the displayed status after labelling.
4. **Presentation-only.** Labels never mutate a `LeaveRequestView`, never alter an API response, never change the stored status, and never change the `?status=` filter, which keeps matching the raw enum — no label string crosses the HTTP boundary in either direction. This extends the existing `displayLeaveStatus` contract ("reversed is read-only projection data, never written back") to the label layer.
5. **Surfaces without reversal data label the stored status and must not guess.** `LeaveDetailPage` passes `reversed = false` because `GET /leaves/:id` carries no `reversed` flag and stays unchanged; it must not infer reversal from dates, ids or matching CANCELLED rows (GP-008 wire honesty). The resulting asymmetry — a reversed request shows "Cancelled" in the list and "Approved" on the detail page — is decided, not a defect.

## Persistence

**None.** No table, column, index or migration. A `status_labels` catalog table or a `status_label` column would contradict the feature's own contract and duplicate state; `leave_requests.status` keeps storing the raw enum. Existing tables are referenced by name only and remain defined once in the earlier specs.

## Repository interfaces and implementations

**None.** There is no database access on any path — the mapping is a pure function over data the pages have already fetched. The web data-access boundary stays `IApiClient`/`ApiClient` and gains no new transport method; no web database repository is introduced, matching established web-feature precedent.

## Module boundaries

- **web-leave** (`web/src/modules/leave/`) owns the one label home: `labelLeaveStatus` and `LEAVE_STATUS_LABELS` sit beside `displayLeaveStatus` in `leave.display.ts`, exported through the module barrel `index.ts` — pages import from the barrel, never from the file. A new `leave.display.test.ts` (beside-the-source pattern, like `leave.actions.test.ts`) proves all five labels and the reversed composition; the existing `displayLeaveStatus` tests in `leave.service.test.ts` stay untouched. The service files (`ILeaveService`/`LeaveService`, `IBalanceService`/`BalanceService`, `leave.actions.ts`, `leave.validation.ts`) are unchanged.
- **web-presentation-pages** (`web/src/presentation/pages/`) owns the three render sites and their tests. `LeaveListPage` and `ApprovalsPage` (queue rows and decided rows) render through the composed call; `LeaveDetailPage` labels the stored status directly. Each existing page test is updated to assert the label it now shows (e.g. `'Status: SUBMITTED'` → `'Status: Submitted'`). `DashboardPage`, `LoginPage` and `RequestLeavePage` are untouched.
- **web-shared-types** (`web/src/shared/types/`) keeps `LeaveStatus`, unchanged. The placement check is mechanical: the enum is used by `web-leave`, `web-approvals` and `web-presentation-pages`, so it stays shared; the label map has owned behaviour (the label rule) and stays module-local to `web-leave` — not a cross-module DTO.

**Service surface:** none added to any service interface. Like `displayLeaveStatus`, `canApproveLeave`, `getAvailableLeaveActions` and `validateLeaveRequestInput` before it, `labelLeaveStatus` is an exported module function of `web-leave` — no interface is invented to hold it.

## Dependency map

No new edges. The three edges this feature exercises all already exist in the union map and are reused unchanged; the layering stays pages → modules → shared with no reverse edge:

- web-presentation-pages -> web-leave
- web-leave -> web-shared-types
- web-presentation-pages -> web-shared-types

## Cross-cutting contracts

- **Auth: EMPTY.** No endpoint added or modified; the pages keep their existing gating (`RequireAuth`; `RequireApprover` on `/approvals`). No identity shape, role or guard is touched.
- **Error/response: EMPTY.** No request-handling surface changes; the pages' existing error handling is untouched, and the label mapping is a total pure function with no failure mode of its own.
- **Transaction: EMPTY.** Zero writes — a pure read-side projection over already-fetched data; the existing `IUnitOfWork` contract is unaffected.

## Reconciliation decisions

- **Canonical function name: `labelLeaveStatus`.** The domain slice spelled the mapping `leaveStatusLabel`; the application slice spelled it `labelLeaveStatus`. The verb-first form wins because it matches the sibling it composes with (`displayLeaveStatus`) and the module's other exported pure functions, and the application slice owns the module's export surface. `leaveStatusLabel` is rejected everywhere; the concept keeps the noun entity name `LeaveStatusLabel` and the constant is `LEAVE_STATUS_LABELS`.
- **Stack compliance:** all three slices stayed inside the declared stack (TypeScript, React Vite SPA, Vitest for web tests) — no framework correction was needed. No Fastify or PostgreSQL surface is engaged, correctly for a web-presentation-only feature.
- **Completeness:** the empty data slice is a decision with evidence, not a gap — no entity is left without a persistence home, and no open question was raised by any slice or found during reconciliation.

## Phases

9 files total (2 source, 1 barrel, 1 new test, 3 pages, 3 page-test updates).

1. **Phase 1 — one label mapping beside `displayLeaveStatus`, proven on the leave list** (5 files: `leave.display.ts`, `leave/index.ts`, `leave.display.test.ts` new, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`). Ships the single source of truth, its export, its unit test, and the leave list — proving the acceptance criterion "a reversed request on the leave list shows Cancelled" end to end, within the per-phase cap.
2. **Phase 2 — label the approvals queue and the detail page** (4 files: `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`, `LeaveDetailPage.test.tsx`). Remaining consumers of the Phase 1 export. **Bound forcing the split:** the stated at-most-5-files-per-phase cap — 9 files cannot fit one phase, and Phase 1 is already at its 5-file ceiling.

## Open questions

**None.** Every label string, the composition order (display rule first, its result labelled) and the detail page's stored-status rule are decided by the feature contract; `Record<LeaveStatus, string>` makes future totality a compile error, not a runtime decision.