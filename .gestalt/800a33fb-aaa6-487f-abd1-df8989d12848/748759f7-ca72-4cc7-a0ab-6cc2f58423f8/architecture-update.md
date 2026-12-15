### Human-readable labels for every leave status (web) — s1215 #15

**Scope.** A web-presentation-only change: every place the SPA renders a leave request's status renders a human-readable label instead of the raw `LeaveStatus` enum. Every API response, the stored status and the `?status=` filter (which filters on the stored enum) are byte-unchanged. No backend module, transport method, table or migration is touched.

#### Domain entities

- **LeaveStatusLabelMap** — the canonical, single-source vocabulary that renders every `LeaveStatus` value as a human-readable label: DRAFT→"Draft", SUBMITTED→"Submitted", APPROVED→"Approved", REJECTED→"Rejected", CANCELLED→"Cancelled". Typed as an exhaustive `Record<LeaveStatus, string>`, so a sixth `LeaveStatus` value without a label is a compile error and no status can ever render raw. It is the domain sibling of the existing `displayLeaveStatus` projection: that function decides WHICH status a row displays, the label map decides HOW that status reads. It lives beside `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts` as the module-private `LEAVE_STATUS_LABELS` record, with the exported pure function `leaveStatusLabel(status)` as its public surface through `web/src/modules/leave/index.ts`.
- **LabelledLeaveStatus** — the composed render-time projection all three status-rendering pages share: `leaveStatusLabel(displayLeaveStatus(status, reversed))`. The existing display rule is applied FIRST and its result is what gets labelled. Fields: the post-display-rule `status`, the `label` looked up from `LeaveStatusLabelMap`, and the read-only `reversed` projection input present only where the wire carries it (`LeaveRequestListItem.reversed`, `ApprovalsQueueItem.reversed`). Derived fresh on every render; never persisted, never sent to the API, never written back into any view model. Realized as the composition expression, not a nominal type.

This extends the documented `displayLeaveStatus` single-home pattern ("a rule expressed twice is a rule expressed inconsistently") with a second single-home vocabulary beside it. It changes no entity, no enum, no wire shape and no existing rule.

#### Lifecycle states

None introduced and none changed. LeaveRequest remains DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED (GP-008 semantics intact: APPROVED terminal and immutable, reversal rows born CANCELLED and inert); LeaveBalance OPEN | CLOSED; AuditLog RECORDED; Notification PENDING | SENT | READ | ARCHIVED; Employee ACTIVE | TERMINATED | ON_LEAVE; LeavePolicy DRAFT | ACTIVE | SUPERSEDED; LeaveType static. `LeaveStatusLabelMap` is a static vocabulary (the same "no lifecycle" class as LeaveType); `LabelledLeaveStatus` is derived per render and has no states. No transition is added, renamed or re-pointed.

#### Business rules (binding)

1. **Single label source** — every human-readable rendering of a `LeaveStatus` value on any web surface comes from the ONE canonical mapping, exported through the web leave module's index. No page, component, service or fixture spells a status label itself; a label literal anywhere else is a defect, exactly as a second copy of the display rule would be.
2. **Totality over the enum** — exactly one label per value, all five present, compile-time exhaustive; the raw enum remains the wire, storage and filter representation only.
3. **Composition order is binding** — `displayLeaveStatus` first, label second. A reversed request renders "Cancelled" regardless of its stored status (a reversed APPROVED original shows "Cancelled", never "Approved"). Applies to every surface holding `reversed`: LeaveListPage rows and ApprovalsPage queue rows (decided rows pass `reversed=false` through the same composition). The label layer never replaces, reorders or absorbs the display rule.
4. **Detail page labels the STORED status** — LeaveDetailPage renders `leaveStatusLabel(request.status)` with no display-rule application, because `GET /leaves/:id` carries no `reversed` and stays unchanged. The resulting list-vs-detail asymmetry for a reversed request's original row is decided behaviour, not a defect; the client must never infer reversal from matching dates, employeeId or the existence of a CANCELLED reversal row (GP-008 wire honesty). Closing it would require a wire change — out of scope.
5. **Presentation-only** — labels never cross the wire, are never persisted, and never mutate `LeaveRequestView.status` or `LeaveRequestListItem.status`; the `?status=` filter keeps filtering on the stored enum.
6. **Canonical label text** — the five exact strings, title case, one word each, no punctuation, no abbreviation, no locale variation; they are what the pages render and what the mapping's unit test asserts for all five values plus the reversed case (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`).

#### Conceptual table specifications

**None.** The feature persists no state. The canonical `leave_requests` table — defined exactly once in the GP-008 conceptual spec — is referenced by name only and gains no column, index or migration; `employees`, `leave_types`, `leave_policies`, `leave_balances`, `audit_logs`, `notifications` are equally untouched. Inventing persistence here (a `leave_status_labels` catalog table, a label repository) would contradict the feature contract and add a database dependency to a pure client-side render path — the same anti-pattern the "PORT environment variable" and "Readiness endpoint" persistence sections rejected.

#### Repository interfaces and concrete implementations

**None.** Per the recorded web-root decisions, transport is `IApiClient`/`ApiClient` and no database repositories exist in `web/`; this feature adds no transport method. `ILeaveService`/`LeaveService` and `IApprovalsService`/`ApprovalsService` are UNCHANGED — no method is added, because this is a display concern, not a transport concern. The new public surface is the exported pure function `leaveStatusLabel(status)`, matching the established `displayLeaveStatus`/`getAvailableLeaveActions`/`validateLeaveRequestInput` exported-function pattern rather than a service interface.

#### Module boundaries

Four modules, all existing — the feature extends them, it creates none. Placement rule applied mechanically: `LeaveStatus` is a behaviourless enum consumed by three modules, so it stays in `web-shared-types` (unchanged); the label record is behaviour-bearing and single-module, so it lives in its owning module directory, not in shared-types.

- **web-leave** — owns the ONE new piece of logic: the `LEAVE_STATUS_LABELS` record and `leaveStatusLabel(status)` in `leave.display.ts`, re-exported through `index.ts` alongside `displayLeaveStatus`; new co-located Vitest unit test `leave.display.test.ts` (pattern of `leave.actions.test.ts`) covering all five values plus the reversed composition.
- **web-presentation-pages** — owns the three render sites: LeaveListPage labels `displayLeaveStatus(request.status, request.reversed)` per row; ApprovalsPage labels queue rows with `(item.status, item.reversed)` and decided rows with `(view.status, false)`, the composition it already uses; LeaveDetailPage labels the stored `request.status`. The three existing page tests are updated to assert label text instead of raw enums. DashboardPage, LoginPage, RequestLeavePage and their tests are unchanged (they render no leave status).
- **web-approvals** — unchanged; `ApprovalsQueueItem.reversed` already flows to the page and is the input the labelling composition needs.
- **web-shared-types** — unchanged.

#### Dependency map

The feature adds ZERO new edges — the label function rides the existing `web-presentation-pages -> web-leave` edge through the module index. The six edges its modules rely on, all pre-existing in the union map:

- web-leave -> web-shared-types
- web-approvals -> web-leave, web-shared-types
- web-presentation-pages -> web-approvals, web-leave, web-shared-types

Direction is unchanged and inward-only: `web-presentation-pages` → `web-approvals`/`web-leave` → `web-shared-types`; `web-approvals` still does not reach `web-infrastructure-api` directly. Verified acyclic.

#### Cross-cutting contracts

- **authContract: EMPTY** — no endpoint, route guard, role check or identity read is added or changed; the pages keep their existing wrappers (RequireAuth; /approvals additionally RequireApprover), identity/role still coming solely from `EmployeeProfile` via `GET /employees/me`, the JWT never decoded in the browser.
- **errorResponseContract: EMPTY** — no new request-handling surface; failures keep surfacing the backend's own `ApiError { error, code }` message verbatim in a `role="alert"` element, and the label mapping is a total pure function that introduces no new error path (an unknown status cannot reach it — `LeaveStatus` is a closed enum and the record is compile-time exhaustive).
- **transactionContract: EMPTY** — zero writes; no unit of work is owned or needed.

#### Reconciliation decisions

- **Naming, harmonised across three layers:** domain concept `LeaveStatusLabelMap`; implementation constant `LEAVE_STATUS_LABELS` (module-private); public surface `leaveStatusLabel(status)` exported through the module index. The domain slice's "the mapping is exported through the module's public index" is satisfied by the index-exported function; the record stays module-private so the mapping exists in exactly one place.
- **Stack compliance verified across all three slices:** TypeScript throughout; only the React (Vite SPA) web root is touched; web tests are Vitest per the declared test framework; no Fastify, PostgreSQL, Knex or transport code is added; no `any`. No corrections were required.
- **Data slice intentionally empty, ratified:** no tables, no repositories, no transaction contract — reconciled as recorded, not filled in.
- **Open questions: none.** All three slices recorded zero; the label strings, composition order, affected pages and unchanged API/filter/storage are decided by the feature, and the detail-page asymmetry is decided behaviour (binding rule 4), not a carried question.

#### Recommended phases

Two phases; the split is forced by the stated 5-files-per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase = 5`) — the feature touches 9 files in total.

- **Phase 1 — Leave-status label mapping in web-leave, rendered by the leave list** (5 files): `leave.display.ts` (record + `leaveStatusLabel`), `index.ts` (re-export), `leave.display.test.ts` (new), `LeaveListPage.tsx` and `LeaveListPage.test.tsx` — delivering the done-criterion that a reversed list row shows "Cancelled". Dependency root first.
- **Phase 2 — Detail and approvals pages render the label** (4 files): `LeaveDetailPage.tsx` and its test, `ApprovalsPage.tsx` and its test. Depends only on Phase 1's index export; no new dependency edges. The bound forcing this second phase: the 5-files-per-phase cap — Phase 1 already holds the maximum 5 of the feature's 9 files.