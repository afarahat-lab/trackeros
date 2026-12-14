## Architecture update — Human-readable leave-status labels (m1214 #11)

A web-presentation-only change. Every page that renders a leave request's status today shows the raw enum value (`SUBMITTED`, `APPROVED`, …); this feature routes every such rendering through one human-readable label mapping that lives beside the existing reversal display rule. No API response, no stored status, no `?status=` filter, no module, no service method, and no dependency edge changes.

### Domain entities

**LeaveStatus** — existing, unchanged anchor. DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED, declared in `web/src/shared/types/index.ts` (mirrored in `src/shared/types/index.ts`). It remains what the API returns, what the stored status holds, and what the `?status=` filter matches. The feature adds a display projection over it; the enum itself gains no value, loses none, and gains no alias.

**LeaveStatusLabel** — new value object and pure display projection: a mapping exhaustive over the enum (`Record<LeaveStatus, string>`) with DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled', accessed through the pure, total accessor `leaveStatusLabel(status: LeaveStatus): string`. Its input is the displayed status — the result of `displayLeaveStatus` — never a `(status, reversed)` pair. It is a static immutable mapping with no lifecycle. The relationship chain is the heart of the feature: stored status → `displayLeaveStatus(status, reversed)` → displayed status (a role of the same type, not a new entity) → `leaveStatusLabel` → label string.

### Lifecycle states

None introduced, changed, or renamed. LeaveRequest remains DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED with GP-008 semantics untouched (APPROVED terminal and immutable; reversal rows born CANCELLED, terminal and inert). LeaveBalance, AuditLog, Notification, Employee and LeavePolicy lifecycles are all untouched.

### Business rules (binding)

1. **Single source** — every human-readable rendering of a leave status in the web app is produced by the one mapping in the web leave module; no page, component, or other module spells a label literal. LeaveListPage, ApprovalsPage (queue rows and decided rows) and LeaveDetailPage each render through it. This is the same one-home reasoning that created `displayLeaveStatus`.
2. **Totality** — exactly one label per enum value, enforced at compile time by `Record<LeaveStatus, string>`: no value may lack a label, none may carry two, and there is no fallback branch. Adding a sixth `LeaveStatus` value without a label fails compilation. The mapping's unit test over all five values is this rule's check.
3. **Composition order** — the reversal projection is applied first and its result is what gets labelled: `leaveStatusLabel(displayLeaveStatus(status, reversed))`. A reversed request shows 'Cancelled' on every surface that knows the reversal (leave list rows; approvals queue rows). The label function never takes `reversed`, never re-derives the reversal, and never inspects `reversesRequestId`.
4. **Presentation-only** — labels never cross the wire, are never persisted, never written back into a view model, never compared or branched on, and never used as filter values. Labelling adds no read, no write, no endpoint, no dependency edge.
5. **Detail page labels the stored status** (narrow, justified) — LeaveDetailPage renders `leaveStatusLabel(request.status)` because GET /leaves/:id carries no `reversed` and stays unchanged. The broad rules above govern the page like every other call site; this rule only records which status value one read model feeds into that single path.

**Documented asymmetry (decided by the feature, not open):** for a reversed-after-approval request the leave list shows 'Cancelled' while LeaveDetailPage shows 'Approved' for the original row. If the owner ever wants them to agree, that is a wire change (add `reversed` to the single read) and a separate feature.

### Conceptual table specifications

**None.** No table, column, index, or migration. In particular no `leave_status_labels` lookup table: persisting labels would contradict the feature contract and add a DB dependency to a client-side rendering concern, the same reason the PORT feature refused a `server_config` row. `leave_requests` and `employees` are referenced by name only; their canonical definitions live in the GP-008 and authentication specs and gain nothing here. Four prior features recorded an empty persistence slice for exactly this shape of change.

### Repository interfaces and implementations

**None.** The web root's data-access boundary remains `IApiClient`/`ApiClient` with `ILeaveService`, `IApprovalsService` and `IEmployeeService` delegating to it — all unchanged; no service or transport method is added. The backend `Pg*Repository` convention applies to the API build, which this feature does not touch. The feature's only new surface is the module's exported display functions in `web/src/modules/leave/leave.display.ts`, re-exported via `web/src/modules/leave/index.ts`: `displayLeaveStatus(status, reversed)` (existing, unchanged) and `leaveStatusLabel(status)` (new) — exported functions in the module's established pattern, not service-interface methods.

### Module boundaries

No new module. Three existing modules, path-derived under the `web/src` application root:

- **web-shared-types** (`web/src/shared/types/`) — unchanged. Owns the `LeaveStatus` enum, a pure shared value type it already owns. The label strings deliberately do NOT live here: a label is presentation wording owned by the display rule's module, and the feature requires one home in the web leave module.
- **web-leave** (`web/src/modules/leave/`) — owns `leave.display.ts`, which keeps `displayLeaveStatus` unchanged and gains `leaveStatusLabel`; owns the re-export in `index.ts` and the new `leave.display.test.ts` (Vitest: all five values plus the reversed case, `leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`). `ILeaveService`/`LeaveService`, `IBalanceService`/`BalanceService`, `leave.actions.ts` and `leave.validation.ts` are untouched.
- **web-presentation-pages** (`web/src/presentation/pages/`) — the three pages that render a status today (verified in code; DashboardPage and RequestLeavePage render none): LeaveListPage wraps its existing `displayLeaveStatus(request.status, request.reversed)` call; ApprovalsPage wraps both its calls (queue rows `item.status`/`item.reversed`, decided rows `view.status`/`false`); LeaveDetailPage replaces its raw `{request.status}` with `leaveStatusLabel(request.status)`. Each page spells no label itself. The three existing page tests are updated to assert labels ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of enum text.

### Module dependency map

**Zero new edges.** The feature relies on three edges the union map already carries, all flowing inward (presentation → modules → shared), and the map stays acyclic:

- web-presentation-pages -> web-leave
- web-leave -> web-shared-types
- web-presentation-pages -> web-shared-types

The pages' other declared dependencies (web-auth, web-employee, web-approvals, web-shared-date, web-presentation-components) are untouched.

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint, no role-gated access. Existing RequireAuth/RequireApprover guards and profile-derived role are untouched.
- **errorResponseContract: EMPTY.** No API surface added or changed; existing page error handling (role="alert", ApiError message verbatim) is untouched. Labelling cannot fail, so it introduces no error path.
- **transactionContract: EMPTY.** Zero writes — a read-only, client-side rendering change over data existing endpoints already return. GP-002 is not engaged; the existing `IUnitOfWork` contract is untouched and must not be extended to cover web presentation code.

### Open questions

**None.** All three specialist slices recorded zero, each with the same justification: the five label strings, the composition order, the single placement, and the detail page's stored-status behaviour are fixed verbatim by the feature; nothing is genuinely undecided. The one visible consequence — list shows 'Cancelled', detail shows 'Approved' for the same pair — is the documented asymmetry above, decided by the feature text, with its escape hatch named.

### Recommended phases

**Phase 1 — Label mapping in web-leave, exported and unit-tested, rendered by the leave list** (5 files: `leave.display.ts`, `leave.display.test.ts` new, `leave/index.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`). Foundation first: the total mapping beside the unchanged `displayLeaveStatus`, its exhaustive unit test, the module-index re-export, then the first consumer — the surface that makes the reversed-shows-'Cancelled' done-criterion verifiable. No API, DB, or shared-types change.

**Phase 2 — Approvals queue/decided rows and the leave detail page render through the same mapping** (4 files: `ApprovalsPage.tsx` + test, `LeaveDetailPage.tsx` + test). Forced by the stated at-most-5-files-per-phase bound (HARNESS.json `planner.maxFilesPerPhase = 5`): the feature touches 9 files, phase 1 caps at 5, and these 4 remain — no smaller bound forces a third phase, so two phases is the minimum. These are the two surfaces that do not yet route every status through the web-leave display path; no new page, component, service, or dependency edge.