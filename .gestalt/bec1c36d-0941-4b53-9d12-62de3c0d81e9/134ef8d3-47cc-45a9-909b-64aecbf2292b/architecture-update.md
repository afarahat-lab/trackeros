# Human-readable labels for every leave status (web) — Architecture update (s1215 #13)

A web-presentation-only change: every status a page renders goes through one canonical
enum→label mapping. No API response, stored status, or `?status=` filter changes; no
persistence, no endpoint, no new dependency edge.

## Domain entities

- **LeaveStatusLabel** — the canonical enum→label mapping: a compile-time-exhaustive
  `Record<LeaveStatus, string>` with exactly one entry per value (DRAFT→"Draft",
  SUBMITTED→"Submitted", APPROVED→"Approved", REJECTED→"Rejected", CANCELLED→"Cancelled"),
  exposed as the single pure function `leaveStatusLabel(status: LeaveStatus): string` —
  total, no fallback, no default branch. Home: `web/src/modules/leave/leave.display.ts`,
  beside `displayLeaveStatus`, exported through `web/src/modules/leave/index.ts` — the only
  place a status-label literal exists in the web root. Static catalog over the enum (like
  LeaveType): no persistence, no lifecycle.
- **DisplayedLeaveStatus** — the status as a surface displays it, and the value the label is
  applied to: `status` (the projected value — CANCELLED when the row is reversed, else the
  row's stored status; the existing `displayLeaveStatus` output), `source: { storedStatus,
  reversed }` (`reversed` is read-only projection data — `LeaveRequestListItem.reversed` —
  never written back), and `label` (`leaveStatusLabel(status)`, derived per render, never
  cached or persisted). Derived per render; no lifecycle. A surface without reversal data is
  the same entity with `reversed` unknown, treated as false.
- **Relationship:** DisplayedLeaveStatus —labelled by→ LeaveStatusLabel. One composition
  order everywhere: `leaveStatusLabel(displayLeaveStatus(storedStatus, reversed))`.

## Lifecycle states

**None introduced and none changed.** LeaveStatusLabel is a static catalog (no lifecycle,
like LeaveType); DisplayedLeaveStatus is derived per render (no lifecycle). The mapping's
domain is the existing, unchanged LeaveRequest lifecycle DRAFT | SUBMITTED | APPROVED |
REJECTED | CANCELLED; LeaveBalance OPEN|CLOSED, AuditLog RECORDED, Notification
PENDING|SENT|READ|ARCHIVED, Employee ACTIVE|TERMINATED|ON_LEAVE are all untouched.

## Business rules (binding)

1. **Single canonical label mapping** — every human-readable rendering of a LeaveStatus in
   the web app is produced by `leaveStatusLabel`, defined once beside `displayLeaveStatus`
   in `web/src/modules/leave/leave.display.ts` and exported through the module barrel. No
   page, component, test helper, or other module spells a status label literal itself; a
   second copy of any label string anywhere in the web root is a violation.
2. **Totality and exact label values** — the mapping is a compile-time-exhaustive
   `Record<LeaveStatus, string>` with exactly the five values above; no fallback, no default
   branch, no partial map. Adding a sixth LeaveStatus without a label is a compile error,
   never a silent raw-enum render.
3. **Label the DISPLAYED status, not the stored status** — display-then-label at every render
   site: `leaveStatusLabel(displayLeaveStatus(storedStatus, reversed))`, never the stored
   status while a reversal is known, and no surface re-derives the reversed→CANCELLED
   projection locally. A reversed request shows "Cancelled" on every surface that has the
   `reversed` input (leave list rows, approvals queue rows).
4. **A surface without reversal information labels the stored status** — the same composition
   with `reversed` treated as false; never infer a reversal from matching dates, employeeId,
   or any other field (GP-008 wire-honesty rule 7). Today exactly one such surface:
   LeaveDetailPage, whose single read (`LeaveRequestView`) carries no reversal fields and
   stays unchanged — an original APPROVED row honestly shows "Approved" (the reversal is a
   separate row), a CANCELLED reversal row shows "Cancelled".
5. **Presentation-only projection** — the mapping never crosses the wire in either direction:
   no stored status mutated, no API request/response altered, no effect on the `?status=`
   filter (which filters on the stored enum), extending the existing `displayLeaveStatus`
   contract verbatim.

**Verified render sites** (all of them; DashboardPage renders no status): `LeaveListPage.tsx:53`,
`ApprovalsPage.tsx:123` (decided rows) and `:141` (queue rows) already project through
`displayLeaveStatus` and need only the label wrapped around the existing call;
`LeaveDetailPage.tsx:104` (`<p>Status: {request.status}</p>`) is the one raw-enum render this
feature eliminates. The `request.status` at `LeaveDetailPage.tsx:94` feeds
`getAvailableLeaveActions` (action availability, not a render) and is out of scope. Existing
page tests assert raw enum text (`findByText(LeaveStatus.CANCELLED/APPROVED/REJECTED)` in
`ApprovalsPage.test.tsx`, `toHaveTextContent(LeaveStatus.CANCELLED)` in
`LeaveListPage.test.tsx`); those assertions flip to the label strings, and the mapping's own
unit test covers all five values plus the reversed composition
(`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === "Cancelled"`).

## Conceptual table specifications

**No tables.** This feature persists no state. `sqlSchemas` is intentionally empty and the
code agent has no migration to generate. The labels are compile-time constants over the
existing `LeaveStatus` enum (`web/src/shared/types/index.ts`); persisting them (e.g. a
`leave_status_labels` lookup table) would contradict the feature's no-API/no-storage
contract, duplicate the canonical enum defined once in `web-shared-types`, and add a database
dependency to a pure presentation rule — the same anti-pattern this document rejected for the
PORT feature. No existing table is altered or redefined.

## Repository interfaces and concrete implementations

**None.** No database access, so GP-001 is not engaged. The web root's data-access boundary
remains `IApiClient`/`ApiClient` (HTTP fetch, `web/src/infrastructure/api/api-client.ts`);
the label map is a pure function, not a data access. All backend repositories are untouched.

**Module-public surface (not a service method):** `leaveStatusLabel(status: LeaveStatus):
string` is an exported pure function in `web/src/modules/leave/leave.display.ts`, re-exported
from `web/src/modules/leave/index.ts` — the same pattern as the existing `displayLeaveStatus`,
`getAvailableLeaveActions` and `formatUtcDate`. It is NOT a method on `ILeaveService`: that
interface owns HTTP data transport and gains nothing.

## Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` (UNCHANGED; the enum the
  label map is total over), `LeaveRequestView` (detail page's shape — no `reversed` field,
  unchanged) and `LeaveRequestListItem` (carries `reversed`/`reversedAt` — the projection
  input the list page feeds `displayLeaveStatus`). Nothing added, nothing moved.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE label mapping: `leaveStatusLabel`,
  added beside `displayLeaveStatus` in `leave.display.ts`, total over `LeaveStatus`, exported
  through `index.ts`. Module-local because it is behavior (a display rule), not a data shape —
  exactly where the feature mandates it, matching the ratified `displayLeaveStatus` precedent.
  New unit test `leave.display.test.ts` (Vitest) covers all five values and the reversed case.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their
  tests. `LeaveListPage`: `leaveStatusLabel(displayLeaveStatus(request.status,
  request.reversed))` → a reversed row shows "Cancelled". `ApprovalsPage`: queue rows
  `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; decided rows
  `leaveStatusLabel(displayLeaveStatus(view.status, false))`. `LeaveDetailPage`:
  `leaveStatusLabel(displayLeaveStatus(request.status, false))` — the STORED status, because
  `GET /leaves/:id` carries no `reversed` and stays unchanged. No page spells a label literal.

Dependencies flow inward: presentation → modules → shared. `web-approvals` is untouched
(ApprovalsPage already imports the display rule from `web-leave` directly).

## Module dependency map

**No new edge.** `web-presentation-pages` already imports `web-leave` and `web-shared-types`,
and `web-leave` already imports `web-shared-types` — the three edges this feature relies on
are already in the map, inward-only (presentation → modules → shared), acyclic. No other
module's entry changes.

## Cross-cutting contracts

- **authContract: EMPTY.** No new API surface and no new access control; the pages sit behind
  the existing `RequireAuth` (and `ApprovalsPage` behind `RequireApprover`) unchanged.
- **errorResponseContract: EMPTY.** No endpoint added or changed; no new status code or error
  path. The label mapping is a total pure function with no failure mode.
- **transactionContract: EMPTY.** Zero writes, no unit of work, no `PoolClient` forwarding;
  the existing service-owned `IUnitOfWork.withTransaction` contract is unaffected and not
  extended.

## Reconciliation decisions

- **No symbol conflicts existed to resolve.** All three slices independently used
  `leaveStatusLabel` for the lookup and placed it in `web/src/modules/leave/leave.display.ts`;
  the canonical exported symbol is `leaveStatusLabel(status: LeaveStatus): string`, with the
  exhaustive `Record<LeaveStatus, string>` as its private backing in the same file. The domain
  slice's `LeaveStatusLabel` and `DisplayedLeaveStatus` are the canonical entity names.
- **Composition form harmonised:** the domain slice's no-reversal composition
  (`leaveStatusLabel(displayLeaveStatus(storedStatus, false))`) and the application slice's
  shorthand (`leaveStatusLabel(request.status)`) are equivalent; the canonical form everywhere
  is the full composition with `reversed` treated as false, keeping the display-then-label
  rule literally true at every render site.
- **Stack compliance verified:** TypeScript throughout; the new unit test is Vitest (the
  declared web test framework — the application slice left the framework unnamed, pinned
  here); React + Vite SPA pages; no Fastify, PostgreSQL, or backend construct used by any
  slice. The data slice's empty output is correct for a presentation-only feature and is
  recorded above rather than filled with an invented lookup table.
- **Phasing kept, bound named:** two phases, split forced by the stated at-most-5-files-per-phase
  bound (the feature touches 9 files; Phase 1 holds 5, Phase 2 the remaining 4), Phase 2
  ordered after Phase 1 by dependency.

## Recommended phases

1. **Phase 1 — Label mapping in web-leave + leave list renders it** (5 files:
   `leave.display.ts`, `index.ts`, `leave.display.test.ts`, `LeaveListPage.tsx`,
   `LeaveListPage.test.tsx`). Innermost dependency first: add `leaveStatusLabel` beside
   `displayLeaveStatus`, export it from the barrel, add the unit test (all five values plus
   the reversed case), then wire the leave list through it — delivering the
   reversed-shows-"Cancelled" acceptance criterion in the same phase as the mapping it
   depends on.
2. **Phase 2 — Approvals page (queue + decided rows) and detail page render the label**
   (4 files: `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`,
   `LeaveDetailPage.test.tsx`). Bound that forces this phase: the stated
   at-most-5-files-per-phase limit — 9 files total, 5 already in Phase 1. Ordered after
   Phase 1 by dependency; `ApprovalsPage.test.tsx` flips its raw-enum assertions to label
   strings, `LeaveDetailPage.test.tsx` updates `Status: SUBMITTED` to `Status: Submitted`.

## Open questions

**None.** All three specialist slices recorded none, and reconciliation found no undecided
foundational semantics: the five label strings, the totality requirement, the display-then-label
composition order, and the detail page's stored-status behaviour are all decided by the
feature itself.