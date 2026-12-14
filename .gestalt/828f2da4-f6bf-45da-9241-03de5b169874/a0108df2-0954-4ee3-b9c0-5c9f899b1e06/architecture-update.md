<!-- gestalt:architecture feature=828f2da4-f6bf-45da-9241-03de5b169874 START -->

## Human-readable labels for every leave status

A web-presentation-only change: every page that renders a leave request's status renders it
through ONE total `LeaveStatus` → human-readable label mapping instead of the raw enum. Every
API response, the stored status and the `?status=` filter are unchanged; `src/` is not touched.

### Domain entities

- **LeaveStatus** (EXISTING, unchanged) — canonical enum owned by `web-shared-types` (mirrored
  from `src/shared/types`): DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED. It is the input to
  both display projections: `displayLeaveStatus(status, reversed)` resolves WHAT to show (a
  reversed request projects to CANCELLED), the new label mapping resolves HOW to show it. The
  stored enum value remains what API responses carry and what `?status=` matches on; the label
  never replaces it anywhere.
- **LeaveStatusLabel** (NEW value object) — the single, total, pure mapping
  `leaveStatusLabel(status: LeaveStatus): string` with exactly five pairs: DRAFT→"Draft",
  SUBMITTED→"Submitted", APPROVED→"Approved", REJECTED→"Rejected", CANCELLED→"Cancelled".
  Static catalog (like LeaveType): no lifecycle, no state, no I/O, no locale or browser
  dependence. Relabels nothing, mutates nothing — display text, never a new stored or wire
  value; never persisted, never in an API request/response, never feeds `?status=`.
- **DisplayedLeaveStatus** (NEW derived read-only projection — a concept, not a required named
  type, table, or wire shape) — what a page actually renders:
  `label = leaveStatusLabel(displayLeaveStatus(storedStatus, reversed))`, computed per render.
  Consumes `(status, reversed)` from `LeaveRequestListItem` (leave list), `ApprovalsQueueItem`
  (approvals queue rows), and `LeaveRequestView` with no reversal info (approvals decided rows,
  leave detail page).

### Lifecycle states

**No lifecycle states introduced or changed.** `LeaveStatusLabel` is a static catalog;
`DisplayedLeaveStatus` is a per-render derivation. LeaveRequest remains
DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED; LeaveBalance OPEN | CLOSED; AuditLog
RECORDED; Notification PENDING | SENT | READ | ARCHIVED; LeavePolicy DRAFT | ACTIVE |
SUPERSEDED; Employee ACTIVE | TERMINATED | ON_LEAVE; LeaveType static.

### Business rules (binding)

1. **Single canonical mapping, consumed everywhere** — exactly ONE LeaveStatus→label mapping,
   beside `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts`, exported through the
   module index. Every surface renders through it and spells no label itself — no page,
   component, or test fixture carries its own copy, partial list, or inline ternary. Extends the
   single-home rule `displayLeaveStatus` already enforces; never duplicates or bypasses it.
2. **Exact label strings are the contract** — title case, English, no surrounding whitespace,
   asserted by the unit test for all five values. Never derived from Intl, locale, user
   preferences, or the enum's wire spelling; localizing would be a future feature that relocates
   this one mapping, not a per-call-site variation.
3. **Totality with no fallback** — one label per value, all five covered, no "Unknown" default
   that would silently label a future sixth enum member. Exhaustiveness fails loudly (compile
   time via the exhaustive `Record<LeaveStatus, string>`, or the exhaustive unit test), never a
   stale default. Pure function: deterministic, no I/O, no state, no locale dependence.
4. **Composition order is binding** — the reversal display rule is applied FIRST and its result
   is what gets labelled: `leaveStatusLabel(displayLeaveStatus(status, reversed))`. A reversed
   request renders "Cancelled" on every surface that knows it was reversed. The two projections
   stay separate pure functions: `displayLeaveStatus` keeps its exact signature and behavior and
   is never merged with labelling. Surfaces feed whatever reversal information they already have
   (list: `row.reversed`; queue: `item.reversed`; approvals decided rows and detail page: none) —
   no surface's reversal awareness changes.
5. **Display-only boundary** — the label never mutates `LeaveRequestView.status` or
   `LeaveRequestListItem.status`, never appears in any API request or response body, is never
   persisted, and never feeds the `?status=` filter, which continues to filter on the STORED
   enum value (GP-008 wire honesty, unchanged).
6. **The detail page labels the STORED status** — `LeaveDetailPage` has no reversal information
   (GET /leaves/:id carries no `reversed` and stays unchanged), so it renders
   `leaveStatusLabel(request.status)`. The original APPROVED row of a reversed pair therefore
   shows "Approved" on the detail page while the leave list shows "Cancelled" for it — the
   existing list-projects/detail-does-not asymmetry, preserved exactly: no client-side reversal
   detection may be invented, and the single-read endpoint is not extended.

### Conceptual tables

**None.** No table, column, index, or migration — `sqlSchemas` is intentionally empty and the
code agent has no migration to generate. The label map is a pure TypeScript constant in
`web/src/modules/leave/`, beside the existing in-code presentation constants (`actionLabels`,
`getAvailableLeaveActions`). The web build has no database layer at all; a `leave_status_labels`
lookup table would contradict the feature's contract and add a DB dependency to a client render
path that has none. Data flow end to end is unchanged: stored enum in `leave_requests.status` →
unchanged API responses → unchanged `?status=` filter → label applied only at render time.

### Repositories

**None.** No repository interface or concrete implementation. The web root's data-access
boundary remains `IApiClient`/`ApiClient`; the backend `Pg*` repositories gain no method and no
query change. Zero writes: a read-only render path opens no transaction and forwards no
`PoolClient`. The feature's public surface is the exported pure function `leaveStatusLabel` —
a behavior-bearing display rule owned by `web-leave`, matching how the architecture already
treats `displayLeaveStatus`, `getAvailableLeaveActions` and `validateLeaveRequestInput`. No
service class and no `ILeaveService` method is added.

### Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — unchanged. Owns `LeaveStatus`, the enum the
  mapping is total over, and the read projections (`LeaveRequestListItem`/`LeaveRequestView`)
  whose `status` stays the STORED value; `reversed` on the list item remains render-time-only
  projection input. No new shared type.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE mapping: `leaveStatusLabel` added to
  `leave.display.ts` beside `displayLeaveStatus`, declared as an exhaustive
  `Record<LeaveStatus, string>` so a future enum value without a label is a compile error.
  Re-exported through the module index — the only import path pages may use. New
  `leave.display.test.ts` covers all five values plus the reversed case
  (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`). Also owns the
  composition rule the pages follow: display rule first, label second.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their
  tests. `LeaveListPage` renders
  `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row
  shows "Cancelled". `ApprovalsPage` wraps both its render sites (queue rows and decided rows).
  `LeaveDetailPage` renders `leaveStatusLabel(request.status)` on the STORED status and
  constructs no reversed flag. No API, filter, or fetch change on any page.

### Dependency direction

Verified acyclic; ZERO new edges — all three already exist in the union map, which is what makes
this a presentation-only change:

- web-leave -> web-shared-types
- web-presentation-pages -> web-leave
- web-presentation-pages -> web-shared-types

Direction flows inward (presentation → modules → shared); no circular dependency.

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint is added or changed; pages keep their existing
  `RequireAuth`/`RequireApprover` gating; no new role-gated access.
- **errorResponseContract: EMPTY.** No request-handling surface is added or changed; pages keep
  their existing error rendering (`role="alert"` surfacing the backend message verbatim).
- **transactionContract: EMPTY.** Zero writes — a read-only render path opens no transaction and
  forwards no `PoolClient`. The existing `IUnitOfWork` contract is untouched.

### Recommended phases (2)

1. **Label mapping in web-leave + first consumer (leave list)** — 5 files:
   `leave.display.ts`, `leave.display.test.ts`, `leave/index.ts`, `LeaveListPage.tsx`,
   `LeaveListPage.test.tsx`. Establishes the single dependency everything else consumes, proved
   by the unit test, and ends with a rendered label and a green suite; a reversed list row shows
   "Cancelled".
2. **Render labels on the remaining pages (approvals, detail)** — 4 files:
   `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`,
   `LeaveDetailPage.test.tsx`. Bound forcing the split: the stated cap of at most 5 files per
   phase (HARNESS.json `planner.maxFilesPerPhase = 5`) — the feature touches 9 files in total.
   Purely mechanical consumers of the Phase 1 mapping; each existing page test is updated to
   assert the label it now shows.

### Open questions

**None.** All three specialist slices recorded zero, and nothing foundational is left undecided:
the five label strings, the composition order, the totality-with-no-fallback rule, and the
detail page's stored-status rule are all fixed by the feature contract.

<!-- gestalt:architecture feature=828f2da4-f6bf-45da-9241-03de5b169874 END -->