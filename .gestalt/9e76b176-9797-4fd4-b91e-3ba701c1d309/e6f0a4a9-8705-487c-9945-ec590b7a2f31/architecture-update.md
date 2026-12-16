# Architecture update — Human-readable labels for every leave status (web, native pilot)

## Module dependency map — amendment

This feature adds **no new edge** to the map. All three render sites already import through
`web-leave`'s public index, so the only edges the feature exercises already exist:

- web-presentation-pages -> web-leave
- web-presentation-pages -> web-shared-types
- web-leave -> web-shared-types

The direction is unchanged: presentation → modules → shared; nothing flows outward, and
`web-shared-types` imports nothing from the slice. One completeness amendment lands with this
feature: the map now carries an entry for **every module in both declared application roots**
(`src`, `web/src`), including the previously absent zero-import modules (`shared-config`,
`shared-db`, `shared-errors`, `shared-types`, `status`, `web-shared-date`,
`web-shared-types`), whose empty target sets are written as `(none)` — a module absent from
the map is a module the dependency check cannot constrain.

## Domain entities

### Human-readable labels for every leave status (web) — Domain entities

- **LeaveStatusLabel** — value object, the ONE canonical `Record<LeaveStatus, string>` map
  with the exact binding strings DRAFT→"Draft", SUBMITTED→"Submitted", APPROVED→"Approved",
  REJECTED→"Rejected", CANCELLED→"Cancelled". Lives in `web/src/modules/leave/leave.display.ts`,
  beside `displayLeaveStatus`, and is reachable only through the module's public index
  (`web/src/modules/leave/index.ts`); no page spells a label literal itself. Static catalog in
  the style of LeaveType: the map is data, immutable at runtime, and carries no behaviour of
  its own — reading it is the separate total accessor `leaveStatusLabel`. It relabels nothing
  on the wire: `LeaveStatus` enum values remain the only stored and transmitted status
  representation. No lifecycle.
- **leaveStatusLabel** — pure total accessor `(status: LeaveStatus) => string`, the ONLY way
  any page obtains a status label. No I/O, no state, no locale, no branching on role or page.
  No default branch, no `?? status` fallback, no `Partial<>` map — totality over the enum is
  enforced by construction, so a future sixth enum value is a compile error, not a rendered
  raw enum. No lifecycle.
- **LeaveRequestView / LeaveRequestListItem** (existing, UNCHANGED — re-listed per the
  touched-but-untouched convention) — `status` remains the STORED enum on the wire (GP-008),
  `reversed` remains list-only projection, `reversesRequestId` unchanged; no field added,
  renamed, or dropped. `GET /leaves/:id` still returns a bare `LeaveRequestView` with no
  reversal flag, which is why the detail page labels the stored status. Lifecycle states are
  DISPLAYED ONLY: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED — no client-side
  transitions.

## Lifecycle states

### Human-readable labels for every leave status (web)

**No lifecycle states introduced and none changed.** `LeaveRequest` keeps DRAFT, SUBMITTED,
APPROVED, REJECTED, CANCELLED (GP-008 semantics untouched; APPROVED still terminal and
immutable); on the web these remain the DISPLAYED-ONLY states of the read-only views, exactly
as previously recorded. The `LeaveStatusLabel` map and the `leaveStatusLabel` accessor are
static and lifecycle-free, and the feature writes nothing — no named state transition is
added.

## Business rules (binding)

1. **Single canonical label mapping** — exactly ONE `LeaveStatus → human-readable label` map
   exists in the web app: `LeaveStatusLabel`, housed beside `displayLeaveStatus` in
   `web/src/modules/leave/leave.display.ts` and reachable only through that module's public
   index. The label strings are exact and binding. No page, component, or test fixture spells
   a label literal itself; a rendered status label is always obtained via the mapping.
2. **Totality over the enum** — the map covers exactly the five `LeaveStatus` values and is
   exhaustive by construction (`Record<LeaveStatus, string>`), so adding a sixth enum value
   fails compilation rather than silently rendering a raw enum at runtime. The unit test over
   all five values is the executable statement of this totality.
3. **Labelling composes AFTER the display rule** — the labelled value is always
   `leaveStatusLabel(displayLeaveStatus(status, reversed))`: the display rule runs first and
   its result is what gets labelled, never the stored status directly where reversal
   information exists. A reversed request therefore renders "Cancelled" on the leave list and
   in the approvals decided rows regardless of its stored APPROVED status. The ONE exception,
   stated here so no call site is unspecified: LeaveDetailPage labels the STORED status
   (`leaveStatusLabel(request.status)`), because `GET /leaves/:id` carries no `reversed` flag
   and stays unchanged — a reversed original consequently shows "Approved" there while the
   list shows "Cancelled".
4. **Labels are render-time projections only** — a label is never persisted, never sent to the
   API, never written back into `status` or any view field, and never used as a `?status=`
   filter value — the filter, the stored status, and every API response remain the raw
   `LeaveStatus` enum. Decision logic likewise reads the STORED status:
   `getAvailableLeaveActions(status, role, isOwner)` keeps receiving the row's own `status`,
   and the approvals queue keeps filtering on SUBMITTED. The label is the last step before the
   DOM and feeds nothing else.

## Conceptual table specifications

### Human-readable labels for every leave status (web) — Persistence

**None.** No table, column, index, or migration is created or altered; `sqlSchemas` is
intentionally empty and the code agent has no migration to generate. The feature is a pure web
presentation change over existing read-only views. Inventing a label/enum-mapping catalog
table (e.g. `leave_status_labels`) would contradict the feature's own single-home contract —
the mapping is a compile-time total `Record<LeaveStatus, string>` beside `displayLeaveStatus`
— and would add a database dependency to a display path that has none, the same anti-pattern
the PORT and readiness features rejected. `leave_requests` remains defined once in the earlier
leave/cancellation/GP-008 specs and is referenced by name only. The web root's data-access
boundary is `IApiClient`/`ApiClient` (HTTP fetch); `web/src/**` contains no database client.

## Repository interfaces and implementations

### Human-readable labels for every leave status (web) — Repository interfaces

**None in `web/`.** No repository interface or concrete implementation is introduced, and no
service interface is added or extended — `ILeaveService` and `IApprovalsService` are
untouched. The feature's public surface is the exported pure function `leaveStatusLabel(status)`
(with the `LeaveStatusLabel` map it reads), per the architecture's rule that a web module's
exported functions are its public surface alongside its service interfaces.

## Module boundaries

### Human-readable labels for every leave status (web) — Module boundaries

No new module is created; the feature lands entirely inside three existing web-root modules.

- **web-shared-types** (`web/src/shared/types/`) — owns the canonical web enums and DTOs.
  `LeaveStatus` is a pure, methodless enum used by more than one module, so per the placement
  rule it lives here (it already does); the feature adds no type — the label map's return type
  is `string`.
- **web-leave** (`web/src/modules/leave/`) — owns the display rules for leave status.
  `leave.display.ts` keeps `displayLeaveStatus(status, reversed)` unchanged and gains
  `LeaveStatusLabel` and its total accessor `leaveStatusLabel(status)` beside it, both
  exported through the module index. This honours the feature's explicit "ONE place in the web
  leave module, beside displayLeaveStatus" — the same home the architecture already gave the
  reversed→CANCELLED rule. New `leave.display.test.ts` covers all five values plus the
  reversed case (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === "Cancelled"`).
  Existing, unchanged: `ILeaveService`/`LeaveService`, `IBalanceService`/`BalanceService`,
  `leave.actions.ts`, `leave.validation.ts`.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their
  tests. `LeaveListPage` and `ApprovalsPage` (queue rows AND decided rows) compose
  `leaveStatusLabel(displayLeaveStatus(status, reversed))` — queue rows read `item.reversed`,
  decided rows keep `false`; `LeaveDetailPage` calls `leaveStatusLabel(request.status)` on the
  STORED status, no reversal argument. No page spells a label itself. Existing, unchanged:
  `DashboardPage`, `RequestLeavePage`, `LoginPage` and their tests.

## Cross-cutting contracts

### Human-readable labels for every leave status (web)

**Auth / identity.** No new API surface and no new role-gated access — web presentation only.
The three pages keep their existing guards exactly as they are: RequireAuth wraps all of them,
and /approvals is additionally wrapped in RequireApprover (MANAGER | ADMIN, else redirect).
Identity and role continue to come exclusively from EmployeeProfile via `GET /employees/me`
(`EmployeeRole = 'EMPLOYEE' | 'MANAGER' | 'ADMIN'`); the JWT is never decoded in the browser
and the bearer token stays in sessionStorage (ratified 2026-11-25). Status labels are
role-independent presentation: no `PUBLIC_PATHS` change, no new endpoint, no RBAC branch
anywhere in the slice.

**Error / response.** No new error surface. The feature changes only how a successfully
fetched status is rendered; every failure path is the existing one: fetch/action failures
render in the page's `role="alert"` div, surfacing the backend's own `ApiError { error, code }`
text verbatim (never a generic replacement). The `{ error, code }` envelope and the
400/401/403/404/409 mapping remain backend-owned and untouched — no endpoint is added or
altered, so no new status code, body shape, or error case exists. Loading and empty states on
the three pages are likewise unchanged.

**Transaction / unit of work.** EMPTY — zero writes and zero database access, so there is no
multi-step write to make atomic and no unit of work to own. The stored `status` on
`leave_requests`, every API response, and the `?status=` filter are unchanged. The existing
service-owned `IUnitOfWork.withTransaction` contract (repositories accept an optional trailing
`PoolClient` defaulting to the shared pool) is untouched.

## Phase recommendations

9 files total; the stated 5-files-per-phase cap (`HARNESS.json` → `planner.maxFilesPerPhase = 5`)
makes one phase impossible and shapes every split.

1. **Label mapping in web-leave (one place, total over LeaveStatus)** — 3 files.
   Dependency root: the pages cannot compile against the label until it exists. Add
   `LeaveStatusLabel` and `leaveStatusLabel(status)` beside `displayLeaveStatus` in
   `web/src/modules/leave/leave.display.ts`, export both from the module index, and create
   `leave.display.test.ts` (all five values plus the reversed case). Kept mapping-only so
   every existing page test stays green.
2. **Leave list and approvals pages render labels** — 4 files. *Bound forcing the split: the
   5-files-per-phase cap — the 9 files cannot fit one phase, and the 6 page files remaining
   after the mapping phase cannot share one phase either (6 > 5).* `LeaveListPage.tsx` and
   `ApprovalsPage.tsx` wrap their existing `displayLeaveStatus(status, reversed)` call in
   `leaveStatusLabel(...)`; their tests swap enum-text assertions for label assertions, the
   reversed-list row now asserting "Cancelled". Delivers the acceptance criterion "a reversed
   request on the leave list shows 'Cancelled'".
3. **Leave detail page renders the stored status's label** — 2 files. *Bound forcing the
   split: the same cap — merging into phase 2 would hold 6 files (6 > 5); the 4 + 2 cut groups
   surfaces by composition (the `displayLeaveStatus` surfaces vs the stored-status surface).*
   `LeaveDetailPage.tsx` replaces `{request.status}` with `leaveStatusLabel(request.status)`;
   `LeaveDetailPage.test.tsx` asserts the label instead of the enum. Independent of phase 2;
   ordered after it only for review granularity.

## Open questions

Two questions are carried from the domain slice. They are non-blocking for this feature — its
own contract is fully decided — but both shape future work and need an owner ruling rather
than a silent per-page convention.

1. **Detail-page reversal asymmetry.** Should `GET /leaves/:id` eventually carry reversal
   information so LeaveDetailPage can label a reversed request "Cancelled" like the list does,
   or is "detail labels the stored status" the intended permanent behaviour? Impact: for the
   same reversal event the list shows "Cancelled" while the detail page of the original row
   shows "Approved" — user-visible, and it shapes the API contract and the labelling
   composition. Candidates: (a) keep as is — the list remains the only surface showing
   "Cancelled"; (b) add a `reversed` flag (or expose the reversal linkage) to `GET /leaves/:id`
   in a future feature so the detail page applies the same displayLeaveStatus-then-label
   composition; (c) navigate the detail view to the reversal row (whose stored status is
   CANCELLED) instead of the original.
2. **"Native pilot" — localization.** Are these English strings final, or is this mapping
   deliberately the pilot that precedes a localization layer? Impact: determines whether the
   label map's shape should anticipate locale keys (message identifiers instead of literal
   strings); no change to this feature's contract either way — one home, exact strings, total
   over the enum — but deciding it now prevents a second, divergent label source from
   appearing when localization arrives. Candidates: (a) the native strings are final;
   (b) a localization layer comes later and the single mapping home becomes the extraction
   point for locale keys; (c) labels eventually come from the backend per-request locale,
   making the client map a fallback only.