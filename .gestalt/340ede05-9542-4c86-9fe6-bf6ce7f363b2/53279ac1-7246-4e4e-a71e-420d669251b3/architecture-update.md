<!-- gestalt:architecture feature=340ede05-9542-4c86-9fe6-bf6ce7f363b2 START -->

## Human-readable leave status labels (web) — s1215 #14

A web presentation-only change: every place the web app renders a leave request's status
renders its human-readable label instead of the raw enum. The API, the stored status and the
`?status=` filter are unchanged; no label crosses the wire in either direction.

### Domain entities

- **LeaveStatusLabel** — the sole label mapping for leave statuses on the web: a pure, total,
  stateless `Record<LeaveStatus, string>` owned by the web leave module beside
  `displayLeaveStatus` and exported through the module index. Pairs: DRAFT -> 'Draft',
  SUBMITTED -> 'Submitted', APPROVED -> 'Approved', REJECTED -> 'Rejected',
  CANCELLED -> 'Cancelled'. Input: a single DISPLAYED `LeaveStatus` — the result of
  `displayLeaveStatus(status, reversed)` — never the `(status, reversed)` pair. It is the
  labelling counterpart of the existing ONE-home display rule: `displayLeaveStatus` projects
  `(status, reversed)` onto the displayed `LeaveStatus`, and `LeaveStatusLabel` projects that
  displayed status onto its label.

### Lifecycle states

**None introduced or changed.** `LeaveStatusLabel` is a total function, not a stateful entity,
and has no lifecycle. `LeaveRequest` remains DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED
(APPROVED terminal and immutable per GP-008; a reversal row born CANCELLED and inert);
LeaveBalance OPEN|CLOSED, AuditLog RECORDED, Notification PENDING|SENT|READ|ARCHIVED, Employee
ACTIVE|TERMINATED|ON_LEAVE — all untouched. Page-level presentation states (loading/error/
empty/populated, queue rows) are unchanged.

### Binding business rules

1. **Single exhaustive mapping** — every human-readable label comes from exactly ONE total
   mapping owned by the web leave module, beside `displayLeaveStatus` and exported through the
   module index, typed `Record<LeaveStatus, string>`: one label per value, all five values, no
   runtime fallback to the raw enum — a future `LeaveStatus` value fails to compile until it is
   labelled. No page spells a label itself; no second label table may exist anywhere in the web
   root.
2. **Label source / composition order** — `displayLeaveStatus(status, reversed)` is applied
   FIRST and its result is what gets labelled; the label function never re-derives reversal. A
   reversed request renders 'Cancelled' wherever reversal information is available
   (LeaveListPage rows, ApprovalsPage queue rows). The sole, explicit exception:
   **LeaveDetailPage labels the STORED status**, because `GET /leaves/:id` carries no
   `reversed` flag and stays unchanged — an original APPROVED request that was reversed shows
   'Cancelled' in the list and 'Approved' on its detail page. Accepted, documented asymmetry,
   not a defect; no other call site may label a stored status.
3. **Presentation-only boundary** — labels exist only at web render time. They never alter the
   stored `LeaveRequest.status`, never appear in any API request or response, never feed the
   `?status=` filter (which filters on the stored enum, per GP-008 wire honesty), and are never
   persisted. The render-time projection chain on `LeaveRequestListItem` ('applied by the
   client at render time and never written back') is extended, not changed. The web remains
   read-only for leave requests.

### Conceptual tables

**None.** No table, column, index or migration. The label mapping is a pure, total function
over the existing `LeaveStatus` enum — code, not data — and the web root has no database
client at all (its only data-access boundary is `IApiClient`/`ApiClient` over HTTP fetch,
which this feature does not extend). Persisting the labels (e.g. a `status_labels` lookup
table) would contradict the feature's own contract that the mapping lives in ONE place in the
web leave module. `leave_requests` is referenced by name only, unchanged; this follows the
established precedent for presentation features with empty persistence slices (Web leave
workflow, Dashboard leave balances, Manager approvals queue (web), PORT environment variable,
Readiness endpoint).

### Repository interfaces and concrete implementations

**None.** No repository interface, no implementation, and no service method: `ILeaveService`
and `IApprovalsService` gain NO method, and no interface is invented for a presentation
mapping. The feature's entire public surface is the exported pure function
`leaveStatusLabel(status)` beside `displayLeaveStatus(status, reversed)` — the project's
pattern for pure display/decision functions.

### Module boundaries

No new module is created; four existing web-root modules participate, three of them unchanged
in their public surface.

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` (five values, so a
  `Record<LeaveStatus, string>` is total by construction) and the other canonical enums/DTOs.
  UNCHANGED. The label map is NOT placed here: it is a behavior-bearing display rule (like the
  existing `displayLeaveStatus` and `getAvailableLeaveActions`), not a pure data shape, and the
  feature binds it to the web leave module.
- **web-leave** (`web/src/modules/leave/`) — owns `leave.display.ts`: the existing
  `displayLeaveStatus(status, reversed)` plus the NEW `leaveStatusLabel(status)`, declared as
  an exhaustive `Record<LeaveStatus, string>` so totality is compile-enforced; no runtime
  fallback branch, no silent raw-enum passthrough. `leaveStatusLabel` is exported through
  `web/src/modules/leave/index.ts` (the module entry point — pages never deep-import
  `leave.display.ts`) before any page imports it. New unit test `leave.display.test.ts` covers
  all five values and the reversed composition. ILeaveService, leave.actions, leave.validation,
  BalanceService: unchanged.
- **web-approvals** (`web/src/modules/approvals/`) — owns IApprovalsService/ApprovalsService
  and the module-local `ApprovalsQueueItem` (carries `reversed` as read-only projection input).
  UNCHANGED; labelling happens at render time in the page, never in the service.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their
  tests. LeaveListPage renders `leaveStatusLabel(displayLeaveStatus(request.status,
  request.reversed))` (a reversed row shows "Cancelled"); ApprovalsPage labels its queue rows
  (`item.status`, `item.reversed`) and its decided rows (`view.status`, `false`) through the
  same composition; LeaveDetailPage renders `leaveStatusLabel(request.status)` on the STORED
  status — a reversal row (born CANCELLED per GP-008) still shows "Cancelled" via its stored
  status, while the original APPROVED row shows "Approved". No page spells a label itself.
  DashboardPage, RequestLeavePage, LoginPage: unchanged.

### Module dependency map

**No new edge.** All six slice edges already exist in the union map; they are restated to
verify the slice. Direction is inward-only and acyclic (presentation -> modules -> shared);
verified in code, all three pages already import through `../../modules/leave/index`.

- web-presentation-pages -> web-leave
- web-presentation-pages -> web-approvals
- web-presentation-pages -> web-shared-types
- web-approvals -> web-leave
- web-approvals -> web-shared-types
- web-leave -> web-shared-types

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint is added or changed and no access control is touched;
  the three pages remain behind the existing RequireAuth/RequireApprover guards.
- **errorResponseContract: EMPTY.** No API surface is added or changed; the pages keep
  surfacing existing ApiError messages verbatim.
- **transactionContract: EMPTY.** Zero writes — the web stays read-only for leave requests; no
  label is persisted, sent, or received.

### Canonical naming

- **The exported symbol is `leaveStatusLabel(status)`** — the data and app slices' name. The
  domain slice's `LeaveStatusLabel` is the name of the mapping CONCEPT it embodies (the total
  `Record<LeaveStatus, string>`), not a competing symbol; no rename is needed and none is
  applied. One home: `web/src/modules/leave/leave.display.ts`, exported through
  `web/src/modules/leave/index.ts`.
- **Composition is at the call site, no wrapper.** The domain slice left pages free to compose
  the two calls or import a composed convenience wrapper; the application slice decided: pages
  render `leaveStatusLabel(displayLeaveStatus(...))` explicitly. This keeps the label
  function's domain a single displayed `LeaveStatus` (never the `(status, reversed)` pair) and
  avoids a third exported symbol.

### Stack compliance

All three specialist slices comply as produced — TypeScript on the React (Vite SPA) web root,
Vitest for the web tests (`leave.display.test.ts`, `*.test.tsx`), module-barrel imports only,
and correctly NO engagement of Fastify or PostgreSQL (there is no backend change to comply
with). No correction was required.

### Recommended phases

Two phases, because the stated at-most-5-files-per-phase bound forces the split
(HARNESS.json `planner.maxFilesPerPhase = 5`; the feature touches 9 files in total — 3 in
web-leave, 6 in web-presentation-pages — so a single phase is not allowed and two phases are
the minimum). Dependency-ordered: no page phase starts before the map it imports exists.

1. **Phase 1 — The one label map in web-leave, proven on the leave list** (5 files):
   `web/src/modules/leave/leave.display.ts` (add `leaveStatusLabel` beside
   `displayLeaveStatus`), `web/src/modules/leave/index.ts` (export it through the module entry
   point), `web/src/modules/leave/leave.display.test.ts` (NEW — all five values plus the
   reversed composition `displayLeaveStatus(status, true)` → 'Cancelled'),
   `web/src/presentation/pages/LeaveListPage.tsx` and `LeaveListPage.test.tsx` (render the
   composed label; the test asserts 'Cancelled' on a reversed row — the feature's reversed
   acceptance item). No API, no service, no shared-types change.
2. **Phase 2 — Approvals and detail pages label through the same map** (4 files):
   `web/src/presentation/pages/ApprovalsPage.tsx` and `ApprovalsPage.test.tsx` (queue rows and
   decided rows), `web/src/presentation/pages/LeaveDetailPage.tsx` and
   `LeaveDetailPage.test.tsx` (STORED status; `GET /leaves/:id` unchanged). `web-approvals`
   itself is untouched — labelling is render-time only.

### Open questions

**None.** All three specialist slices recorded zero, and reconciliation found none: every
boundary — the five exact label strings, totality over the enum, composition order, the
detail-page exception, and the web-only reach — is decided by the feature contract.

<!-- gestalt:architecture feature=340ede05-9542-4c86-9fe6-bf6ce7f363b2 END -->