<!-- gestalt:architecture feature=a394eff8-1b5a-4e4e-b412-61c4c1887469 START -->

### Leave status labels (web) — s1215 #12

A web-presentation-only feature: every place the SPA renders a leave request's status shows a
human-readable label ("Draft", "Submitted", "Approved", "Rejected", "Cancelled") instead of the
raw enum. Every API response, the stored status and the `?status=` filter are unchanged; the
backend is untouched.

#### Domain

Three concepts, two of them new over one existing enum:

- **LeaveStatus** — existing, unchanged. DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED,
  defined once per build (`web/src/shared/types/index.ts` for the web root,
  `src/shared/types/index.ts` for the API root). It is the domain the label mapping is total
  over; the raw value is what `LeaveRequest.status` stores, what every API response carries and
  what `?status=` filters on.
- **LeaveStatusLabelMap** (new value object) — the single web-side mapping, total and exhaustive:
  DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected",
  CANCELLED → "Cancelled". Its canonical accessor is `leaveStatusLabel(status: LeaveStatus):
  string`; whether it is a const `Record<LeaveStatus, string>` or an exhaustive function is the
  web-leave module's implementation choice — the name, the totality and the purity are fixed.
- **LabelledLeaveStatus** (new derived render-time value) — `{ status, reversed, label }`: what a
  page actually shows once the display rule and the label mapping have composed. Never persisted,
  never sent, never written back (GP-008).

**No lifecycle state is introduced or changed.** The mapping is a static catalog and the
labelled value a pure projection; the only states in play remain the pre-existing `LeaveRequest`
states the enum names, with APPROVED still terminal and immutable per GP-008. Page display states
(LOADING/ERROR/EMPTY/POPULATED) are untouched.

#### Binding rules

1. **Single home.** The mapping lives exactly once in the web leave module, beside
   `displayLeaveStatus` in `leave.display.ts`, exported through `web/src/modules/leave/index.ts`.
   Every surface that renders a status — `LeaveListPage` rows, `ApprovalsPage` queue rows and its
   decided rows, `LeaveDetailPage` — goes through it and spells no label itself; the API build
   defines no label mapping.
2. **Totality.** Exactly one entry per `LeaveStatus` value, no default or fallback branch. A
   sixth status fails compilation and the unit test fails — a raw enum is never silently
   rendered. The existing `actionLabels ?? action` fallback in `LeaveDetailPage` is explicitly
   not the model.
3. **Composition order (load-bearing).** The display rule is applied first and its result is what
   gets labelled: `leaveStatusLabel(displayLeaveStatus(status, reversed))`, with `reversed` being
   whatever reversal information the surface holds — the list row's flag, the queue item's flag,
   `false` for approvals decided rows, `false` for the detail page. The label accessor never takes
   or re-derives `reversed`.
4. **Presentation-only boundary.** Labels never cross the wire in either direction: not persisted,
   not sent in requests or the `?status=` filter, not added to responses, not written back into
   `status`.
5. **Canonical strings.** The five labels above, a pure function of the display status alone —
   independent of role, page, locale and row context.
6. **No client-side reversal inference.** A surface labels only what its data proves (GP-008
   wire-honesty rule 7). Accepted consequence: a reversed ORIGINAL request shows "Cancelled" in
   the leave list and "Approved" on its own detail page, because the list row carries `reversed`
   and `GET /leaves/:id` does not. That is a data-availability decision, not a defect; making them
   consistent would be a wire change, not a label change.

#### Persistence, repositories, transactions

None. The feature persists no state and touches no table: `leave_requests` (including
`reverses_request_id`) stays defined once in the earlier leave/cancellation/GP-008 specs and is
referenced by name only. The one new data artifact is the in-memory total mapping — not a table,
not a repository; no migration, no repository interface or `Pg*Repository` change, and no unit of
work exists to own. This matches the empty-persistence shape of the earlier web-frontend features.
`ILeaveService` is untouched: the mapping ships as an exported display function, per the
`displayLeaveStatus` / `getAvailableLeaveActions` / `validateLeaveRequestInput` precedent.

#### Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` (unchanged),
  `LeaveRequestView` (no `reversed` field, which is why the detail page labels the stored status)
  and `LeaveRequestListItem` (`reversed` / `reversedAt` / `employeeName`, the reversal projection
  the list reads).
- **web-leave** (`web/src/modules/leave/`) — owns the ONE label home: `leaveStatusLabel` beside
  `displayLeaveStatus` in `leave.display.ts`, exported through the module's `index.ts`, total over
  `LeaveStatus`; new `leave.display.test.ts` (Vitest, per `web/package.json`) covering all five
  values and the reversed case (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) ===
  'Cancelled'`).
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their
  tests. `LeaveListPage` renders
  `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`; `ApprovalsPage` labels
  both its queue rows (`…(item.status, item.reversed)`) and its decided rows (`…(view.status,
  false)`); `LeaveDetailPage` renders `leaveStatusLabel(request.status)` — stored status only,
  since `GET /leaves/:id` carries no `reversed` and stays unchanged. Each page's existing test is
  updated to assert the label it now shows.

Dependency direction is unchanged and inward-only (web-presentation-pages → web-leave →
web-shared-types, plus web-presentation-pages → web-shared-types); all three edges pre-exist and
every import goes through web-leave's declared `index.ts`. The feature adds no edge to the module
dependency map. `web-approvals`, `web-infrastructure-api` and the entire backend are untouched.

#### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint and no access-control change; the pages keep their existing
  RequireAuth/RequireApprover guards, and labels are role-independent by rule 5, so no RBAC
  surface exists.
- **errorResponseContract: EMPTY.** No request-handling surface is added or changed; the existing
  page error handling (role="alert", backend error message verbatim) is untouched.
- **transactionContract: EMPTY.** Zero writes; the existing service-owned `IUnitOfWork`
  contract is unaffected and is not extended to cover presentation code.

#### Phases

1. **Leave-status label mapping in web-leave, rendered by LeaveListPage** — dependency root first:
   the mapping beside `displayLeaveStatus`, the index export, the exhaustive unit test, and the
   list page consuming it, delivering the done-when criterion that a reversed request on the list
   shows "Cancelled". 5 files (leave.display.ts, leave/index.ts, leave.display.test.ts,
   LeaveListPage.tsx, LeaveListPage.test.tsx) — exactly the per-phase cap.
2. **ApprovalsPage and LeaveDetailPage render the label** — the stated bound forcing this split is
   the 5-files-per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase`): the feature touches 9
   files in total, so the remaining four cannot fit in Phase 1 and the phases cannot be merged.
   Depends only on Phase 1's index export. 4 files (ApprovalsPage.tsx, ApprovalsPage.test.tsx,
   LeaveDetailPage.tsx, LeaveDetailPage.test.tsx).

#### Reconciliation decisions

- **Canonical accessor name `leaveStatusLabel`** — the data slice's notes spelled the composition
  `labelLeaveStatus(...)`; the domain slice fixes `leaveStatusLabel` as canonical and the
  application slice already used it, so the data spelling is superseded everywhere.
- **Stack compliance verified:** the new web test is Vitest (the declared stack is Jest for the
  API, Vitest for web); no slice touched Fastify, PostgreSQL, Knex or any non-stack framework, so
  no correction beyond naming the test runner was needed.
- **Cross-slice completeness:** the intentionally empty data slice matches precedent; all three
  domain entities have owners (`LeaveStatus` in web-shared-types, the mapping in web-leave, the
  labelled projection in web-presentation-pages). No open question was carried in or manufactured:
  composition order, totality, single home, exact strings and the detail-page behaviour are all
  decided by the feature spec, and the list-vs-detail asymmetry is recorded as a decided
  consequence (rule 6), not an open question.

<!-- gestalt:architecture feature=a394eff8-1b5a-4e4e-b412-61c4c1887469 END -->