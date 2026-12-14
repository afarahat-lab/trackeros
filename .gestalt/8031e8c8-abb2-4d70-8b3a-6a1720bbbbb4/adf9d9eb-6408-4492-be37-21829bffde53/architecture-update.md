<!-- gestalt:architecture feature=8031e8c8-abb2-4d70-8b3a-6a1720bbbbb4 START -->

## Human-readable leave-status labels (web)

Web presentation-only change: every leave status renders as a human-readable label
instead of its raw enum value (`SUBMITTED` → "Submitted", …). The stored status, every
API response, and the `?status=` filter are unchanged.

### Module dependency map

No edge is added. `web-leave -> web-shared-types` and
`web-presentation-pages -> { web-leave, web-shared-types, … }` already cover every import
the feature makes; the map above is carried forward unchanged. Flow stays inward:
presentation → modules → shared.

### Domain entities

- **LeaveStatus** (existing, unchanged) — canonical enum `DRAFT | SUBMITTED | APPROVED |
  REJECTED | CANCELLED` in `web/src/shared/types/index.ts` (mirrored in `src/shared/types`).
  It remains the stored status on every row, the value on every API response, and the
  domain of the `?status=` filter. No member is added, removed, or renamed — the feature
  adds a label FOR each value, not a value.
- **LeaveStatusLabelMap** (new value object) — the one home for the labels:
  `DRAFT→'Draft'`, `SUBMITTED→'Submitted'`, `APPROVED→'Approved'`, `REJECTED→'Rejected'`,
  `CANCELLED→'Cancelled'`. Declared `Record<LeaveStatus, string>` so a future `LeaveStatus`
  member without a label is a compile-time error, never a silent raw-enum fallback.
  Realized by the exported constant `LEAVE_STATUS_LABELS` and the pure accessor
  `leaveStatusLabel(status: LeaveStatus): string` — no state, no I/O, never persisted,
  never crosses the API boundary. No lifecycle: a static, immutable mapping (same standing
  as the LeaveType static catalog).
- **DisplayedLeaveStatus** (existing projection, now load-bearing) — the value produced by
  the existing `displayLeaveStatus(status, reversed)`: `CANCELLED` when reversed, otherwise
  the stored status. This feature makes it the sole input to labelling: a surface renders
  `leaveStatusLabel(displayLeaveStatus(status, reversed))`, never the raw stored status
  when a reversal flag is available.

### Lifecycle states

None introduced or changed. Labelling is a pure read-side projection over existing states;
no transition is named, added, or altered. States in force, all unchanged: LeaveRequest
DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED (GP-008 semantics intact: APPROVED
terminal/immutable; a reversal row is born CANCELLED, terminal and inert); LeaveBalance
OPEN | CLOSED; AuditLog RECORDED; Notification PENDING | SENT | READ | ARCHIVED;
LeavePolicy DRAFT | ACTIVE | SUPERSEDED; Employee ACTIVE | TERMINATED | ON_LEAVE;
LeaveType static.

### Business rules (binding)

1. **Totality/exactness** — the mapping is total and exhaustive over `LeaveStatus`; the
   five canonical strings are fixed; `Record<LeaveStatus, string>` makes a missing label a
   compile error, never a silent raw-enum fallback. No call site spells a label literal.
2. **Single home** — one mapping, beside `displayLeaveStatus` in
   `web/src/modules/leave/leave.display.ts`, exported through the web-leave module index
   (`web/src/modules/leave/index.ts`). A second copy, or a label literal spelled inside a
   page, is a violation. This extends the existing "ONE home" rule for
   `displayLeaveStatus` rather than duplicating it.
3. **Composition order** — `displayLeaveStatus` is applied FIRST and its result is what
   gets labelled: `label = leaveStatusLabel(displayLeaveStatus(status, reversed))`. A
   reversed request renders "Cancelled" on the leave list and on the approvals queue (the
   surfaces whose read models carry `reversed`). A surface whose read model carries no
   reversal flag labels the stored status — the same rule with no reversal projection
   applied: `LeaveDetailPage` (`LeaveRequestView` has no `reversed` field; `GET /leaves/:id`
   stays unchanged) and the approvals page's decided rows (which keep passing
   `reversed = false`). `leaveStatusLabel` takes the already-projected status and never
   sees `reversed`, keeping the two rules separately testable.
4. **Presentation-only boundary** — labels never cross the API boundary: no API response,
   no stored status, and no `?status=` filter semantics change. The filter continues to
   match the STORED enum, so any labelled filter option must still send the raw enum
   value. `leaveStatusLabel` adds no wire field to `LeaveRequestView` or
   `LeaveRequestListItem`.

### Conceptual table specifications

**None.** No table, column, index, or migration. `leave_requests` remains defined once in
the earlier leave/cancellation/GP-008 specs and is referenced by name only. The code agent
has no migration to generate. Follows the architecture's precedent for stateless features
(PORT environment variable, readiness endpoint, dashboard balances, both prior web
features).

### Repository interfaces and concrete implementations

**None.** GP-001 is not engaged — zero database access; the mapping is a pure in-memory
function. No service interface gains a method: `ILeaveService`, `IBalanceService` and
`IApprovalsService` are untouched. Consistent with the established precedent
(`displayLeaveStatus`, `getAvailableLeaveActions`, `canApproveLeave` are exported module
functions, not interface methods), the feature's public surface is the exported pure
function `leaveStatusLabel(status)` beside `displayLeaveStatus` in `leave.display.ts`,
re-exported from the web-leave index. The web root's data-access boundary remains
`IApiClient`/`ApiClient`.

### Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — unchanged owner of the canonical
  `LeaveStatus` enum, `LeaveRequestView` (carries no `reversed` field), and
  `LeaveRequestListItem` (carries `reversed` — the projection input). Nothing is added to it.
- **web-leave** (`web/src/modules/leave/`) — owns the one label map: `LEAVE_STATUS_LABELS`
  + `leaveStatusLabel` beside `displayLeaveStatus` in `leave.display.ts`, exported through
  the module index, plus the new `leave.display.test.ts`. The map has owned presentation
  semantics (the single label vocabulary), so it lives in the module directory per the
  feature's explicit placement — not promoted to shared-types, not a page-local copy.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and
  their tests. Binding rule owned here: a page spells no label itself; every status string
  comes from the web-leave display surface.

No module boundary is altered and no new module is introduced.

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint is added or changed and no role-gated access is
  introduced; the pages keep their existing RequireAuth/RequireApprover wrappers untouched.
- **errorResponseContract: EMPTY.** No request-handling surface is added; the pages keep
  their existing error rendering, and the `{error, code}` envelope is out of scope because
  no API behavior changes.
- **transactionContract: EMPTY.** Zero writes — `IUnitOfWork`/`PgUnitOfWork` untouched.

### Canonical naming decision

The domain slice's conceptual entity `LeaveStatusLabelMap` and the application slice's
constant `LEAVE_STATUS_LABELS` are the same thing at two levels, harmonized as: concept
**LeaveStatusLabelMap**, realized by the exported constant
**`LEAVE_STATUS_LABELS: Record<LeaveStatus, string>`** and the exported pure accessor
**`leaveStatusLabel(status: LeaveStatus): string`**, both in `web/src/modules/leave/leave.display.ts`
and re-exported from `web/src/modules/leave/index.ts`. No third name may be introduced.
The projection function keeps its existing name `displayLeaveStatus`; the label function
takes its output and never sees `reversed`.

### Recommended phases

1. **Leave-status label map in web-leave — declared, exported, unit-tested, consumed by
   LeaveListPage** (5 files). Dependency-first: the map must exist and be exported through
   the web-leave index before any page imports it. Delivers `leave.display.ts`
   (`LEAVE_STATUS_LABELS` + `leaveStatusLabel`), the `index.ts` export, the new
   `leave.display.test.ts` (all five labels plus the reversed composition case
   `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`), and
   `LeaveListPage.tsx` + its test — the first consumer, meeting the acceptance criterion
   "a reversed request on the leave list shows 'Cancelled'". Five files — the phase-scope
   bound's maximum.
2. **Label the approvals queue and decided rows, and the leave detail page** (4 files).
   Bound forcing this phase: the stated ≤5-files-per-phase cap
   (`HARNESS.json` `planner.maxFilesPerPhase: 5`) — the four remaining files cannot join
   Phase 1 without taking it to nine, so 5+4 is the minimum compliant split.
   `ApprovalsPage.tsx` + test (queue rows label
   `leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))`; decided rows label
   the stored status, `reversed = false`) and `LeaveDetailPage.tsx` + test (labels the
   STORED status; `GET /leaves/:id` carries no `reversed` and stays unchanged), in one
   pass because they are independent of each other. Each existing page test is updated to
   assert the label it now shows.

### Open questions

None. All three specialist slices recorded zero, and the feature pins every foundational
semantic itself: the five label strings, totality over the enum, the composition order,
the single home, the three surfaces, and the presentation-only boundary. The detail-page
asymmetry (labels the STORED status because `GET /leaves/:id` carries no `reversed`) is
the pre-existing wire shape, not a new decision.

<!-- gestalt:architecture feature=8031e8c8-abb2-4d70-8b3a-6a1720bbbbb4 END -->