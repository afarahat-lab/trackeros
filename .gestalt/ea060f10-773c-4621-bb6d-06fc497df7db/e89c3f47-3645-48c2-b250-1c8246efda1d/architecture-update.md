# Human-readable leave-status labels for every leave status (web) — m1214 #13

_A web-presentation-only feature. Every API response, the stored `LeaveStatus`, the `?status=` filter, and every lifecycle transition are byte-identical before and after; labelling changes what a human reads, nothing else. It extends the existing single-home projection pattern (`displayLeaveStatus`, `getAvailableLeaveActions`, `canApproveLeave` all live in `web-leave` and are exported through its index) — it adds no module, no edge, no service method, no table, and no endpoint._

## Domain entities

One new concept, four existing-unchanged projections:

- **LeaveStatusLabel** (new) — the ONE canonical, total mapping from a `LeaveStatus` value to its human-readable label: DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled". A pure, stateless render-time projection — a value object, not a persisted entity — with no lifecycle states. Its canonical accessor is `labelLeaveStatus(status: LeaveStatus): string`, which mirrors the verb-first `displayLeaveStatus` convention (the application slice's spelling `leaveStatusLabel` was reconciled away).
- **LeaveStatus** (existing, unchanged) — the canonical enum, declared identically in `web/src/shared/types/index.ts` and `src/shared/types/index.ts`. The label mapping is a projection over it, never a redefinition of it: no value added, removed, or reordered.
- **LeaveRequestListItem** (existing, unchanged) — the GET /leaves projection; the only leave-list carrier of `reversed`, which feeds the pipeline.
- **LeaveRequestView** (existing, unchanged) — the GET /leaves/:id and mutation-response projection; deliberately carries no `reversed` field, and `GET /leaves/:id` stays unchanged.
- **ApprovalsQueueItem** (existing, unchanged) — the approvals-queue projection; carries `reversed`. Its post-decision rows on the same page are `LeaveRequestView` shapes without a reversal signal.

## Lifecycle states

**None introduced or changed.** `LeaveStatusLabel` is a stateless pure projection with no lifecycle. The `LeaveRequest` lifecycle remains exactly DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED with GP-008 semantics untouched (APPROVED terminal and immutable; reversal rows born CANCELLED, terminal and inert). The existing web presentation lifecycles (AuthSession, DashboardBalanceDisplay, ApprovalsQueueItem AWAITING_DECISION → RESOLVED) are untouched.

## Business rules (binding)

1. **Single home** — every web surface that renders a leave status renders it through `labelLeaveStatus`, which lives beside `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts` and is exported through `web/src/modules/leave/index.ts`. No page or component spells a label literal itself.
2. **Exact strings, identical everywhere** — the five label pairs above are binding; no surface may vary casing, wording, punctuation, or add a per-page variant. A reversed request shows "Cancelled" because CANCELLED is the value that gets labelled, not because it has a special label.
3. **Composition order is display-then-label, everywhere** — the rendered string is `labelLeaveStatus(displayLeaveStatus(status, reversed))`. The reversal projection is applied FIRST and its result is what gets labelled. Where a read model carries no `reversed` field, the composition degenerates to `labelLeaveStatus(displayLeaveStatus(status, false))` — identical in output to `labelLeaveStatus(status)`, since `displayLeaveStatus(status, false)` is the identity.
4. **Labels are presentation-only** — the mapping never mutates a stored `status`, never appears in any API body, never feeds the `?status=` filter, and never gates or renames a transition.
5. **Total over `LeaveStatus`, no fallback** — five values, five labels, no default, "Unknown", or blank. Exhaustive typing (`Record<LeaveStatus, string>` or an exhaustive switch) makes a missing label a compile error, never a raw or empty render.
6. **The reversal projection fires only where a `reversed` signal exists** — `LeaveRequestListItem.reversed` (leave list) and `ApprovalsQueueItem.reversed` (approvals queue) project before labelling; `LeaveRequestView` labels the STORED status. Decided consequence: the detail page of a reversed ORIGINAL shows "Approved" (faithful to its stored status, exactly as the raw enum is today) and a reversal row's detail shows "Cancelled". No surface may invent a reversal signal it was not given.

Explicit non-goal (flagged, not silently dropped): the same pages also render `leaveTypeCode` raw; labelling leave types is adjacent scope, excluded here.

## Persistence

**None.** No table, column, index, or migration; `sqlSchemas` is intentionally empty and the code agent has no migration to generate. A DB-backed `status_labels` lookup table was considered and rejected: it would contradict the feature's "ONE place in the web leave module" requirement and break the web-presentation-only contract. `leave_requests.status` keeps storing the raw enum. No repository interface or concrete implementation either — GP-001 is not engaged; the web data-access boundary `IApiClient`/`ApiClient` gains no transport method, since the pages already hold the rows they render.

## Module boundaries and dependency map

Three existing web modules, no new module; direction stays presentation → modules → shared.

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` and the `LeaveRequestView`/`LeaveRequestListItem` projections. Unchanged; no label field is added to any wire type.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE home for status display: `leave.display.ts` gains `labelLeaveStatus(status)` beside the existing `displayLeaveStatus(status, reversed)`; `index.ts` exports it (the only export change); a new co-located `leave.display.test.ts` (matching the `leave.actions.test.ts` convention) covers all five values and the reversed composition `labelLeaveStatus(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`. No service interface gains a method — `ILeaveService` and `IApprovalsService` are untouched; the public surface for pure helpers is the module's exported functions.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests, each rendering a status only through the mapping and spelling no label itself:
  - `LeaveListPage.tsx` / `.test.tsx` — renders `labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))`; a reversed row shows "Cancelled".
  - `ApprovalsPage.tsx` / `.test.tsx` — queue rows label `displayLeaveStatus(item.status, item.reversed)`; decided rows label the existing `displayLeaveStatus(view.status, false)` expression (minimal diff — the existing call is wrapped, not rewritten).
  - `LeaveDetailPage.tsx` / `.test.tsx` — renders `labelLeaveStatus(displayLeaveStatus(request.status, false))` over the STORED status.

**No new dependency edge.** The four edges this feature exercises already exist in the union map: `web-presentation-pages -> web-leave`, `web-presentation-pages -> web-shared-types`, `web-presentation-pages -> web-approvals`, and `web-leave -> web-shared-types`. Verified acyclic; every edge points inward.

## Cross-cutting contracts

- **authContract: EMPTY.** No endpoint added or changed and no access control introduced or modified: the pages keep their existing RequireAuth / RequireApprover guards, identity still comes from the EmployeeProfile session (GET /employees/me; JWT never decoded in the browser).
- **errorResponseContract: EMPTY.** No request-handling surface added or changed; existing error rendering (role="alert", backend ApiError text verbatim) and the backend `{ error, code }` envelope are untouched and out of scope.
- **transactionContract: EMPTY.** Read-only feature, no writes, no unit of work; the existing service-owned `IUnitOfWork.withTransaction` contract is untouched and must not be extended to cover rendering.

## Recommended phases

Two phases, the split forced by the stated at-most-5-files-per-phase bound (HARNESS.json `planner.maxFilesPerPhase: 5`) — the feature touches 9 files and phase 1 already carries 5.

1. **Leave-status label mapping and the leave list** (5 files) — establishes the single home in `web-leave` (`leave.display.ts`, `index.ts`), proves it with `leave.display.test.ts` (five values + reversed composition), and wires `LeaveListPage.tsx` + its test, meeting the binding criterion "a reversed request on the leave list shows Cancelled" within the phase.
2. **Approvals page and leave detail page render labels** (4 files) — the remaining consumers, dependency-ordered after phase 1's exported mapping: `ApprovalsPage.tsx` + test (queue and decided rows) and `LeaveDetailPage.tsx` + test (stored status). No new module, edge, service, or API change.

## Ownership and naming

- **Canonical accessor: `labelLeaveStatus`.** The domain slice named it `labelLeaveStatus` (explicitly mirroring `displayLeaveStatus`); the application slice recorded the same function as `leaveStatusLabel`. The verb-first form is canonical because it mirrors the sibling in the same file and the domain rules already bind it; `leaveStatusLabel` must not appear in code, tests, or docs. The concept name `LeaveStatusLabel` (the value object) and its accessor `labelLeaveStatus` are both canonical and distinct.
- **Stack compliance verified across all three slices:** TypeScript / React (Vite SPA) / Vitest (web) only; no Fastify, PostgreSQL, Knex, or BullMQ surface introduced.

## Open questions

**None.** All three specialist slices recorded none, and every foundational semantic — the five exact strings, the display-then-label composition order, the single home, totality with no fallback, the presentation-only reach, and the reversal-projection reach — is bound by the feature specification. No counting, boundary, rounding, range, or unit semantics exists in the feature.