## Leave status labels (web) — s1215 #10

A presentation-only change in the React web app: every place that renders a leave
request's status renders the human-readable label instead of the raw enum. No API
response, stored status, or `?status=` filter changes; no persistence, no endpoint,
no new module, no new dependency edge.

### Domain entities

- **LeaveStatusLabelMap** — static catalog value object, the single canonical
  `LeaveStatus` → label mapping: `DRAFT -> 'Draft'`, `SUBMITTED -> 'Submitted'`,
  `APPROVED -> 'Approved'`, `REJECTED -> 'Rejected'`, `CANCELLED -> 'Cancelled'`.
  Typed `Record<LeaveStatus, string>` — exhaustive and single-valued by construction,
  so a `LeaveStatus` member without a label is a compile error, never a runtime
  fallback. Pure: fixed literals, no I/O, no locale/Intl dependency. It lives beside
  `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts`; the Record itself
  is module-local, and the exported surface over it is the `leaveStatusLabel(status)`
  accessor, exported through the web-leave module index — the same single-home pattern
  `displayLeaveStatus` already follows.
- **LabelledLeaveStatus** — the composed, render-time value every page displays:
  `displayLeaveStatus` applied FIRST, its result (the displayed status) then labelled
  through `LeaveStatusLabelMap`. A named domain concept, not a new TypeScript type —
  in code it is the expression `leaveStatusLabel(displayLeaveStatus(status, reversed))`.
  Derived read-only: never persisted, never on the wire, never written back into a
  view model.

Both are lifecycle-free. No lifecycle state is introduced or changed: the labels attach
to the five existing `LeaveRequest` states (DRAFT | SUBMITTED | APPROVED | REJECTED |
CANCELLED), whose set, named transitions and GP-008 immutability semantics are untouched.

### Binding rules

1. **Label totality** — exactly one label per `LeaveStatus` value and a label for every
   value; no call site may apply a looser mapping, a default label, or a raw-enum
   fallback. Applies to every render of a `LeaveStatus` anywhere in the web app.
2. **Composition order is binding** — `label(display(status, reversed))`: the display
   rule applies first and its result is what gets labelled; never bypassed or
   re-expressed on the way to the label. A reversed request renders 'Cancelled'
   wherever the surface knows it was reversed.
3. **Single home** — the mapping exists in exactly one place (beside
   `displayLeaveStatus`, exported through the module index). No page, component,
   service, or test fixture spells a label literal; a second mapping anywhere in the
   web root is a violation, exactly as a second copy of `displayLeaveStatus` would be.
4. **Presentation-only** — labels exist at render time only; they never replace the
   stored enum in any request or response, never feed the `?status=` filter, are never
   persisted.
5. **No inferred reversal** (extends the GP-008 wire-honesty rule) — a page labels the
   displayed status derived from the data it holds; no surface may infer reversal it is
   not given. Named consequence, decided by the feature spec and therefore binding, not
   open: `LeaveRequestView` carries no `reversed` and stays unchanged, so
   LeaveDetailPage labels the STORED status — a reversed request's original row shows
   'Approved' on the detail page while the leave list shows 'Cancelled'. The escape
   hatch is adding `reversed` to the single-read view, a wire change outside this
   feature's scope, not a second label rule.

### Persistence

**None.** No conceptual table, no migration, no repository interface or implementation.
The stored `leave_requests.status` and every API response are unchanged; the only table
whose data is displayed is referenced by name only and remains defined once in the
earlier leave/cancellation/GP-008 specs. The web data-access boundary stays
`IApiClient`/`ApiClient` with no method added, and `ILeaveService`/`IApprovalsService`
gain no methods — the added public surface is an exported module function, the same
kind as `displayLeaveStatus`/`getAvailableLeaveActions`. GP-001 is not engaged (no DB
access), GP-002 not engaged (labelling writes nothing).

### Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — keeps the canonical `LeaveStatus`
  enum and the `LeaveRequestView`/`LeaveRequestListItem` projections, unchanged. The
  enum is a pure value used by three modules so it stays here; the label rule is
  behavior with one owner, so it lives in web-leave.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE mapping:
  `LeaveStatusLabelMap` + `leaveStatusLabel` beside `displayLeaveStatus` in
  `leave.display.ts`, exported through `index.ts`; new Vitest unit test
  `leave.display.test.ts` covering all five values plus the reversed case. Services,
  actions and validation untouched.
- **web-presentation-pages** (`web/src/presentation/pages/`) — LeaveListPage,
  ApprovalsPage (queue rows AND decided rows) and LeaveDetailPage render every status
  through the mapping and spell no label themselves; the list and approvals pages
  compose the full chain so a reversed row shows 'Cancelled', the detail page labels
  the stored status. DashboardPage, LoginPage and RequestLeavePage are unchanged. The
  three page tests are updated to assert the labels shown.

### Dependency map

Zero new edges. The four edges the feature relies on already exist in the union map:
`web-leave -> web-shared-types`; `web-presentation-pages -> web-leave`,
`web-approvals`, `web-shared-types`. Verified acyclic; no inner module imports
web-presentation-pages.

### Phases

Nine files total, so the stated 5-files-per-phase cap (HARNESS.json
`planner.maxFilesPerPhase`; the code backend's effective context window) forces the split.

- **Phase 1 (5 files)** — the mapping in web-leave (`leave.display.ts`, `index.ts`,
  new `leave.display.test.ts`) plus the leave list (`LeaveListPage.tsx` and its test),
  landing the explicit reversed-row acceptance.
- **Phase 2 (4 files; bound: the same cap — the 4 remaining files cannot join Phase 1)**
  — ApprovalsPage and LeaveDetailPage with their tests; depends only on Phase 1's index
  export, the two pages being independent of each other.

### Cross-cutting contracts

- **authContract: EMPTY** — no endpoint, route, or access-control surface added or
  changed; pages keep their existing RequireAuth/RequireApprover guards.
- **errorResponseContract: EMPTY** — no API surface; no new status code or error shape.
- **transactionContract: EMPTY** — read-only presentation, zero writes on either side
  of the wire; the existing `IUnitOfWork` contract is unaffected and must not be
  extended.

### Open questions

None. All three slices recorded none, and every semantic in scope (the five label
strings, totality, composition order, single home, presentation-only) is decided by the
feature spec. The detail-page asymmetry is recorded as binding under rule 5, not
carried as a question.