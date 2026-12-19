# Human-readable labels for every leave status

A web-presentation-only change. Every page that renders a leave request's status today renders the raw enum (`SUBMITTED`, `APPROVED`, …); after this feature each renders the canonical human-readable label instead, through one mapping owned by the web leave module. Every API response, the stored status and the `?status=` filter (which filters on the stored enum) are unchanged — no backend code, no persistence, and no new dependency edge.

## Domain entities

- **LeaveStatusLabel** — a static catalog (same sense as `LeaveType`): the canonical label mapping, a total `Record<LeaveStatus, string>` with exactly five entries and no fallback branch. Canonical export name `leaveStatusLabel`, defined in `web/src/modules/leave/leave.display.ts` beside `displayLeaveStatus` and re-exported from `web/src/modules/leave/index.ts`. Pure presentation data: never persisted, never sent to or from the API, never a filter value.
- **DisplayedLeaveStatus** — a conceptual render-time value object (no new named TypeScript type): `storedStatus` (what the wire carries), `reversed`, `displayedStatus = displayLeaveStatus(storedStatus, reversed)`, and `label = leaveStatusLabel[displayedStatus]`. `reversed` is `false` by construction on every surface that carries no reversal information (the leave detail page via `GET /leaves/:id`, and the approvals decided row). Derived at render time; no state.

The mapping, verbatim and total: `DRAFT` → "Draft", `SUBMITTED` → "Submitted", `APPROVED` → "Approved", `REJECTED` → "Rejected", `CANCELLED` → "Cancelled".

## Lifecycle states

None introduced and none changed. `LeaveRequest` remains `DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED` with GP-008 semantics untouched — APPROVED stays terminal and immutable, reversal rows stay born-CANCELLED, terminal and inert. No transition is added, renamed, or removed: the feature is a pure render-time projection, not a state machine. `LeaveStatusLabel` is a static catalog and `DisplayedLeaveStatus` a derived value; neither has a lifecycle.

## Business rules (binding)

1. **Totality** — exactly one label per `LeaveStatus` value, no fewer, no extra, no fallback branch; the mapping is typed `Record<LeaveStatus, string>`, so a sixth enum value without a label is a compile-time error. No `LeaveStatus` value can reach the screen unlabelled.
2. **Exact strings** — the five literals above are the only permitted renderings: no different casing, wording, abbreviation, or locale variant at any call site. Labels are literal English strings, not i18n keys; no other enum gains labels.
3. **Single home** — the mapping is defined in exactly one place, `leave.display.ts` beside `displayLeaveStatus`, and reaches pages only through the module `index.ts`. No page, component, service, or test fixture spells a status label itself — the same single-source discipline `displayLeaveStatus` already holds ("a rule expressed twice is a rule that will eventually be expressed inconsistently").
4. **Composition order** — every surface renders `leaveStatusLabel[displayLeaveStatus(status, reversed)]`: the display projection is applied first and its result is what gets labelled, so a reversed request on the leave list shows "Cancelled". A surface with no reversal information applies the same composition with `reversed = false` and labels the stored status — it does not use a different labelling path.
5. **Presentation-only** — labelling never mutates a stored status, never appears in any request or response body, and never affects the `?status=` filter. The wire contract is byte-identical before and after this feature.

## Persistence

None — deliberately. The label mapping is not a `leave_status_labels` lookup table: persisting it would contradict the single-home rule, add a DB round trip to a pure client-side projection, and create a second source of truth for data the API never sends. `leave_requests` is untouched (no column, no index, no migration). No SQL DDL is produced; the code agent has no migration to generate. This mirrors the established presentation-only precedents in this document.

## Repository interfaces

None. No repository interface or concrete implementation is added or modified; the web build's data-access boundary `IApiClient`/`ApiClient` gains no transport method — the pages already hold the `LeaveRequestView`/`LeaveRequestListItem` data, and only how `status` renders changes. The public-surface delta is the exported module-level value `leaveStatusLabel` (the `displayLeaveStatus`/`getAvailableLeaveActions` precedent), not an `ILeaveService` method. `leave.actions.ts`, `leave.validation.ts`, `ILeaveService`/`LeaveService` and `IBalanceService`/`BalanceService` are unchanged.

## Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — keeps the canonical `LeaveStatus` enum and the wire types, unchanged; `status` stays the stored enum and `reversed` stays render-time projection data that is never written back. Explicitly NOT owned here: the label mapping — a label is a display rule (behaviour), not a shared value type.
- **web-leave** (`web/src/modules/leave/`) — owns the one label mapping in `leave.display.ts` beside the unchanged `displayLeaveStatus`, re-exported through `index.ts` (the only import path pages may use); gains a new `leave.display.test.ts` (Vitest) covering all five values plus the reversed composition, `leaveStatusLabel[displayLeaveStatus(APPROVED, true)] === 'Cancelled'`.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests: `LeaveListPage` renders `leaveStatusLabel[displayLeaveStatus(request.status, request.reversed)]` (a reversed row shows "Cancelled"); `ApprovalsPage` labels queue rows `leaveStatusLabel[displayLeaveStatus(item.status, item.reversed)]` and decided rows `leaveStatusLabel[displayLeaveStatus(view.status, false)]`; `LeaveDetailPage` labels the stored status via `leaveStatusLabel[request.status]`, because `GET /leaves/:id` carries no `reversed` and stays unchanged. Binding page rule: no page spells a label literal. All other pages and the guards/components modules are untouched.

## Dependency map

No new edge — the map already contains every edge this feature exercises, and the names derive from the `web/src` application root's `web-` prefix:

- web-presentation-pages -> web-leave
- web-leave -> web-shared-types

## Cross-cutting contracts

- **Auth: EMPTY.** No endpoint, role, claim or guard is added or changed. The three pages keep their existing route gating (`RequireAuth`; `RequireApprover` on /approvals) and their identity/role source (`EmployeeProfile` from `GET /employees/me`, `EmployeeRole = EMPLOYEE | MANAGER | ADMIN`); only what those pages render for a status changes.
- **Error response: EMPTY.** No request-handling surface is added or changed, so the backend `{ error, code }` envelope is not engaged. The pages keep their existing failure rendering verbatim (`role="alert"` with the backend message, distinct loading and empty states); a labelling change cannot introduce a new failure mode.
- **Transaction: EMPTY.** Zero writes — the label exists nowhere outside the web render path. `IUnitOfWork` is untouched.

## Phases

Two, split only because the stated at-most-5-files-per-phase cap forces it (9 files touched; the files are small, so no other bound applies).

1. **Leave-status label mapping in web-leave + LeaveListPage renders it** (5 files) — add `leaveStatusLabel` to `leave.display.ts`, re-export it from `index.ts`, add `leave.display.test.ts` (all five values plus the reversed composition), convert `LeaveListPage.tsx` and update `LeaveListPage.test.tsx` to assert "Cancelled" for a reversed row and labels elsewhere. This phase alone satisfies two of the three done-criteria.
2. **ApprovalsPage and LeaveDetailPage render the label** (4 files) — consumes the phase-1 export, so it must follow: convert `ApprovalsPage.tsx` (queue and decided rows) and `LeaveDetailPage.tsx` (stored status), updating both tests to assert the labels. Bound forcing this split: the stated 5-file cap (9 > 5).

## Reconciliation decisions

- **Canonical shape: the `Record` wins.** The domain slice declared `leaveStatusLabel` as the mapping itself (typed `Record<LeaveStatus, string>`, bracket-indexed) so totality is compiler-enforced; the application slice wrote call sites as a function call, `leaveStatusLabel(status)`. Reconciled to the Record — the domain's binding totality rule is expressed by the Record type — and applied everywhere: `leaveStatusLabel[displayLeaveStatus(status, reversed)]`. No second export, alias, or helper.
- **Canonical name:** `leaveStatusLabel` (both slices already agreed; only the shape differed).
- **Placement:** beside `displayLeaveStatus` in `web-leave`, not in `web-shared-types`.
- **Data slice reconciled as intentionally empty:** recorded as explicit "none" for tables, repositories and transactions rather than invented content.
- **Stack compliance verified across all three slices:** TypeScript, React (Vite SPA) modules, Vitest for the new and updated web tests; no framework introduced, no backend change, no SQL DDL.

## Open questions

None. All slices recorded none and reconciliation found no undecided foundational semantics: the five strings, the totality, the single home, the composition order and the presentation-only boundary are fixed by the feature spec, and the detail page labelling the stored status follows from `GET /leaves/:id` staying unchanged.