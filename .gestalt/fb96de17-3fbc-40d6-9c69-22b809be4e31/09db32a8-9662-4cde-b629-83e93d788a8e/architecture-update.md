## Human-readable leave-status labels (m1214 #16)

_Web presentation only: every API response, the stored status and the `?status=` filter are unchanged. The backend is byte-identical. Stack compliance verified: TypeScript, React (Vite SPA) web root, Vitest for web tests; no framework outside the declared stack, no new dependency._

### Module dependency map

Zero new edges, zero new modules. The label export rides the existing `web-presentation-pages -> web-leave` and `web-leave -> web-shared-types` edges; the pages' other existing edges (→ `web-approvals`, `web-auth`, `web-employee`, `web-presentation-components`, `web-shared-date`) are untouched. Direction is unchanged: presentation → modules → infrastructure → shared.

### Domain entities

- **LeaveStatusLabel** (value object, no lifecycle) — the single, exhaustive mapping from each `LeaveStatus` value to its human-readable label: DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled". Key type `LeaveStatus` (`web/src/shared/types`); value type string literal, declared exhaustively so every enum key is present. It labels the output of the existing `displayLeaveStatus` projection and is consumed by every surface that renders a status (LeaveListPage, ApprovalsPage queue and decided rows, LeaveDetailPage). It relates to no persisted entity and adds no field to `LeaveRequest`, `LeaveRequestView` or `LeaveRequestListItem`. Pure and presentation-only: it relabels nothing stored, mutates nothing, and never crosses the wire.

### Lifecycle states

**None introduced or changed.** `LeaveStatusLabel` is a static, total, pure mapping (same shape as the LeaveType static catalog). `LeaveStatus` remains exactly DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED; the LeaveRequest, LeaveBalance, AuditLog, Notification, Employee, LeaveType and LeavePolicy lifecycles are untouched.

### Business rules (binding)

1. **Canonical label mapping** — the five exact strings above are the only labels anywhere a leave status is displayed in the web app; no surface renders the raw enum value ("SUBMITTED", …) or any other wording for a leave status.
2. **Totality and exhaustiveness** — one label per value, no default, no fallback, no runtime lookup that can miss; typed exhaustively (a `Record<LeaveStatus, string>` backing the exported function) so adding a `LeaveStatus` value without a label is a compile error, never a silently raw-rendered status.
3. **Single source of truth** — exactly one mapping exists, beside `displayLeaveStatus` (the module's existing ONE home for status display rules), exported through `web/src/modules/leave/index.ts`. Every page renders through it and spells no label literal itself; a second mapping, or a label literal in a page or component, is a violation. (`LeaveDetailPage`'s `actionLabels` — Submit/Cancel/Approve/Reject buttons — is action vocabulary, not status labels, and is untouched.)
4. **Composition order** — the existing reversal display rule is applied FIRST and its result is what gets labelled: pages render `leaveStatusLabel(displayLeaveStatus(status, reversed))`. A reversed request shows "Cancelled" wherever reversal data is available (leave list rows, approvals queue rows). The reversed case needs no sixth mapping entry: CANCELLED → "Cancelled" covers it precisely because this order is binding.
5. **Presentation-only** — labels never persist, never cross the wire, never serve as `?status=` filter values (the filter matches the stored enum), and are never written back into `LeaveRequestView.status` or `LeaveRequestListItem.status`, which stay the STORED status (GP-008 wire honesty). `getAvailableLeaveActions` and all status-driven logic keep consuming the raw `LeaveStatus` enum.
6. **Data-available asymmetry** — a surface without reversal information — today only LeaveDetailPage, because `GET /leaves/:id` carries no `reversed` field and stays unchanged — labels the STORED status. This is a property of the data available to the surface, never a reason to add a second mapping, to infer reversal from matching dates or employeeId (GP-008 rule 7), or to change the API.

### Conceptual table specifications

**None.** The label mapping is compile-time data in TypeScript, not database rows — inventing a `leave_status_labels` catalog table would contradict the feature contract and would duplicate the architecture's standing rejection of persistence for non-persisted concerns (the PORT feature's refusal to invent a `server_config` table). `sqlSchemas` is intentionally empty; the code agent has NO migration to generate. `leave_requests.status` keeps storing the raw enum; all existing tables are unchanged and remain specified once, in the earlier features' specs.

### Repository interfaces and implementations

**None.** No database access (GP-001 not engaged). The web root's data-access boundary remains `IApiClient`/`ApiClient`; no database repository is introduced on the web root. All existing repositories are untouched.

### Module boundaries

Three existing web modules, zero new ones:

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` and the other canonical web enums/DTOs. UNCHANGED. The label mapping is NOT placed here: it is a function with owned display semantics (totality over the enum, composition after `displayLeaveStatus`), and the feature pins it beside `displayLeaveStatus` in the leave module.
- **web-leave** (`web/src/modules/leave/`) — the ONE home. `leave.display.ts` gains `leaveStatusLabel(status)` beside the existing `displayLeaveStatus(status, reversed)`: a total function `(status: LeaveStatus) => string` backed by an exhaustive `Record<LeaveStatus, string>` so exhaustiveness is compiler-enforced at the definition site; the Record is an implementation detail of `leave.display.ts`, not a second export. Exported through the module index, the only import path pages use. New `leave.display.test.ts` covers all five labels plus the reversed case (`leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)) === 'Cancelled'`). `ILeaveService`/`LeaveService`, `getAvailableLeaveActions`, `validateLeaveRequestInput`, `BalanceService`: unchanged — no service method is added; the exported-functions pattern for display rules (same as `getAvailableLeaveActions`, `formatUtcDate`) is the public surface.
- **web-presentation-pages** (`web/src/presentation/pages/`) — LeaveListPage, ApprovalsPage, LeaveDetailPage (+ their tests). Every status renders through the mapping; no page spells a label itself. LeaveListPage renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows "Cancelled". ApprovalsPage labels queue rows via `displayLeaveStatus(item.status, item.reversed)` and decided rows via `displayLeaveStatus(view.status, false)`, each result passed through `leaveStatusLabel`. LeaveDetailPage labels the STORED `request.status` directly (no `displayLeaveStatus`).

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint, no role-gated access change. The pages keep their existing RequireAuth/RequireApprover wrapping.
- **errorResponseContract: EMPTY.** No request-handling surface is added or changed; the pages' existing `ApiError { error, code }` handling is untouched.
- **transactionContract: EMPTY.** Zero writes — no unit of work is opened, joined, or extended.

### Ownership and naming decisions

- **Canonical symbol:** `leaveStatusLabel` — the total function form is canonical; the exhaustive `Record<LeaveStatus, string>` is the backing table inside `leave.display.ts`. The domain slice explicitly delegated the exported symbol's exact shape (function vs. record) to the application slice, whose spec resolves it: every consumer statement and the mandated unit-test assertion use call syntax.
- **Canonical dependency-map entries:** the app slice's three-edge delta view is subsumed by the full canonical edge sets of the touched modules (`web-leave -> web-infrastructure-api, web-shared-types`; `web-presentation-pages -> web-approvals, web-auth, web-employee, web-leave, web-presentation-components, web-shared-date, web-shared-types`), so no already-constrained import becomes unconstrained.

### Recommended phases

1. **Label mapping in web-leave (one home, exhaustive unit test) + leave list renders it** — 5 files: `leave.display.ts`, `index.ts`, `leave.display.test.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`. Establishes the single home, its index export, the exhaustive unit test, and the first consumer, delivering the reversed-shows-"Cancelled" acceptance case.
2. **Approvals and detail pages render the label** — 4 files: `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`, `LeaveDetailPage.test.tsx`. Both existing page tests updated to assert the label instead of the raw enum. **Bound forcing this phase:** the stated 5-files-per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase = 5`) — the feature touches 9 files in total, so the 4 remaining files cannot join Phase 1.

### Open questions

**None.** All three specialist slices recorded none. The feature brief pins every boundary semantic — the five exact label strings, totality over `LeaveStatus`, the composition order, the detail page's stored-status labelling (an available-data consequence, not a second rule), and the unchanged `?status=` filter semantics. The one shape fork (function vs. Record export) was decided by the application architect, who owns it, and is recorded above.