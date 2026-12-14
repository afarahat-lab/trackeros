## Human-readable leave-status labels (web) — m1214 #18

_A web-presentation-only feature. No backend module, no API surface, no persistence, no new dependency edge. Everything below extends, and contradicts nothing in, the existing architecture._

### Module dependency map

Zero new edges. The three edges this feature relies on already exist in the canonical map, and the direction is unchanged:

- web-presentation-pages -> web-leave
- web-leave -> web-shared-types
- web-presentation-pages -> web-shared-types

No backend module is touched; the map's backend half is byte-identical to what preceded this feature.

### Domain entities

- **LeaveStatusLabel** (NEW — the feature's one addition): a stateless pure display projection, `mapping: Record<LeaveStatus, string>` with exactly one entry per value — DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. Typed so a sixth `LeaveStatus` value without a label is a compile error, not a runtime fallback. Homed in `web/src/modules/leave/leave.display.ts` beside `displayLeaveStatus` and consumed only through `web/src/modules/leave/index.ts`. Presentation-only: it never mutates stored status, never appears in an API payload, and never feeds the `?status=` filter. No lifecycle.
- **LeaveStatus** (existing, unchanged — value set frozen at exactly five): the canonical enum in `web/src/shared/types/index.ts`; the value stored on `LeaveRequest`, carried verbatim in every API response, and the only value the `?status=` filter accepts. This feature makes it also the input domain of the new mapping. Lifecycle unchanged: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED (APPROVED terminal and immutable per GP-008).
- **LeaveRequestListItem**, **LeaveRequestView**, **ApprovalsQueueItem** (existing, unchanged — no field added, removed, or retyped): recorded to bind what the feature touches. `LeaveRequestListItem` and `ApprovalsQueueItem` carry the read-only `reversed: boolean` projection the composition consumes; `LeaveRequestView` deliberately has no `reversed` field — `GET /leaves/:id` stays unchanged (binding).

### Lifecycle states

None introduced or changed. States in play, all pre-existing: LeaveRequest/LeaveStatus DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED; ApprovalsQueueItem AWAITING_DECISION → RESOLVED. LeaveStatusLabel, LeaveRequestListItem and LeaveRequestView have no lifecycle — read-only projections and a pure function.

### Business rules (binding)

1. **Single home** — every human-readable rendering of a LeaveStatus goes through exactly ONE mapping, `leaveStatusLabel` in `web/src/modules/leave/leave.display.ts`, exported through `web/src/modules/leave/index.ts`. No page, component, or helper spells a status label literal itself; a second label table anywhere is a violation. Extends the established one-home pattern (`displayLeaveStatus`, `requestedDays`, `getAvailableLeaveActions`) with a second display rule in the same file.
2. **Exact strings** — the five pairs are fixed English, not locale-dependent, not derived by casing or transformation; the unit test asserts all five verbatim.
3. **Totality** — `Record<LeaveStatus, string>`, so a future enum value without a label fails compilation; no runtime fallback, and the raw enum string is never rendered as a status anywhere in the web app.
4. **Composition order** — wherever a surface has a reversal input, the display rule runs FIRST and its result is what gets labelled: `leaveStatusLabel(displayLeaveStatus(status, reversed))`. A reversed request shows 'Cancelled'. Applies to `LeaveRequestListItem` on LeaveListPage and `ApprovalsQueueItem` on the approvals queue rows.
5. **Presentation-only** — labels never cross the API boundary; the `?status=` filter keeps filtering on the stored enum (a filter control may display labels but must send enum values); every API response, the stored status and `GET /leaves/:id` are unchanged.
6. **No reversal inference** — a surface whose projection carries no `reversed` flag (`LeaveRequestView` on LeaveDetailPage and on the approvals decided rows) labels the STORED status verbatim and never infers reversal from dates, ids, employeeId or status values (GP-008 wire honesty): a reversed original shows 'Approved' on the detail page; a reversal row (stored CANCELLED) shows 'Cancelled'.

### Conceptual table specifications

**None.** No table, column, index, or migration. The label mapping is deliberately not persisted — it is a total pure function over `LeaveStatus`, derived at render time from the stored `status` plus the already-wired `reversed` projection. A `status_labels` lookup table would contradict the feature contract, add a database dependency to a client-side render that has none, and duplicate a mapping the feature requires to live in exactly ONE place. The canonical tables (`employees`, `leave_types`, `leave_policies`, `leave_requests`, `leave_balances`, `audit_logs`, `notifications`) are referenced by name only, unchanged.

### Repository interfaces and concrete implementations

None. No repository interface is introduced and none gains a method; the web data-access boundary remains `IApiClient`/`ApiClient` (HTTP fetch). The feature's public surface is two module-exported display functions in `leave.display.ts`, re-exported through the module index — deliberately not methods on `ILeaveService`, which owns transport-backed operations:

- `displayLeaveStatus(status, reversed)` — existing, unchanged.
- `leaveStatusLabel(status)` — NEW, total over `LeaveStatus`.

### Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — owns the `LeaveStatus` enum (multi-module, so it stays here per the placement rule) and the read projections; no new type is introduced by this feature.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE label mapping beside `displayLeaveStatus`, its export through `index.ts` (the only import path pages may use), and the new `leave.display.test.ts` (all five labels plus the reversed composition). No interface gains a method.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests; each renders a status only through the mapping and spells no label itself. `DashboardPage`, `LoginPage`, `RequestLeavePage` are unchanged (they render no leave status).

Dependencies flow inward — pages → leave → shared-types — with no cycles and no new edges.

### Cross-cutting contracts

- **authContract: EMPTY** — no endpoint, no role-gated access; the pages' existing guards (RequireAuth; RequireApprover on /approvals) are untouched.
- **errorResponseContract: EMPTY** — no request-handling surface added or changed; the pages keep their existing `role="alert"` rendering of backend `ApiError` text, and the `{ error, code }` envelope is unaffected because no API response changes.
- **transactionContract: EMPTY** — zero writes; the existing backend `IUnitOfWork.withTransaction` contract is untouched.

### Phases

1. **Phase 1 — The single label map in web-leave, proven on the leave list** (5 files, at the stated per-phase cap). Adds `leaveStatusLabel` beside `displayLeaveStatus`, exports it from the module index, adds the exhaustive unit test (all five values plus `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'`), and adopts the label on `LeaveListPage` — the surface where `reversed` actually varies, so the reversed→'Cancelled' acceptance case is proven end to end. Its test flips from asserting `LeaveStatus.CANCELLED` to 'Cancelled'.
2. **Phase 2 — Detail and approvals pages adopt the label** (4 files). Bound forcing the split: the stated at-most-5-files-per-phase cap (HARNESS.json `planner.maxFilesPerPhase = 5`) — the feature touches 9 files, so one phase cannot hold them. `LeaveDetailPage` replaces the raw `{request.status}` with `leaveStatusLabel(request.status)` (stored status; `GET /leaves/:id` carries no `reversed` and stays unchanged); `ApprovalsPage` routes both render sites — queue rows `displayLeaveStatus(item.status, item.reversed)`, decided rows `displayLeaveStatus(view.status, false)` — through the same label function. Both tests assert label text instead of enum values.

### Reconciliation decisions

- **No symbol conflict existed to resolve** — all three slices agreed on the mapping's home, its export path, and the name `leaveStatusLabel`; canonical names applied everywhere.
- **Stack compliance verified** — TypeScript throughout; web tests use Vitest (the declared web test framework); no Fastify/PostgreSQL surface is touched. No correction needed.
- **Data slice reconciled as intentionally empty, not missing** — the data architect recorded `not_applicable` with evidence; the refusal to persist the mapping is the feature's one data-level decision, recorded above.
- **Interaction with the pending owner-ruled `GET /leaves` change** (one row per request, reversal rows excluded — 2026-11-25): none. This feature consumes the existing `reversed` projection flag at render time and is unaffected by that API-shape change; the reversed→'Cancelled' composition holds under either shape.

### Open questions

**None.** Every semantic the feature depends on — the five label strings, the composition order, the single home, totality over the enum, the unchanged wire — is decided by the feature itself; no counting, boundary, rounding, range or unit semantics is left undecided.