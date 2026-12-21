<!-- gestalt:architecture feature=5ae0f335-f39d-47ce-a47d-53094cdbc038 START -->

## Human-readable labels for every leave status — Architecture

_Web-presentation-only feature. No API response, stored status, or `?status=` filter changes; the backend (`src/`) is untouched. All three specialist slices were stack-compliant (TypeScript, React Vite SPA, Vitest for web tests); no symbol-name conflict existed to resolve — all three already agreed on `leaveStatusLabel`, on `LeaveStatusLabelMap` as the domain name of the backing record, and on the home. This block extends, and does not contradict, the established one-home pure-projection pattern of `displayLeaveStatus` and the display-only-projection precedent of the balance `available` field._

### Domain entities

- **LeaveStatus** (existing, UNCHANGED) — the canonical enum in `web/src/shared/types/index.ts`: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED. It remains what is stored, what every API returns, and what the `?status=` filter matches. The feature adds nothing to the enum: no value, no alias, no label field. Lifecycle: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED (pre-existing LeaveRequest lifecycle, unchanged — GP-008 semantics intact).
- **LeaveStatusLabelMap** (new presentation value object, NO lifecycle) — the ONE home of the human-readable label for every `LeaveStatus` value in the web leave module: a total `Record<LeaveStatus, string>` (DRAFT→'Draft', SUBMITTED→'Submitted', APPROVED→'Approved', REJECTED→'Rejected', CANCELLED→'Cancelled'), compile-time exhaustive so a sixth enum value fails compilation until a label is supplied. Accessed via the pure, total `leaveStatusLabel(status: LeaveStatus): string` — no I/O, no fallback branch, fixed English literals, no i18n, no per-page overrides. It relabels nothing on the wire, mutates nothing, and holds no state; it composes with the existing `displayLeaveStatus` projection (reversed → CANCELLED), which is applied first.

### Lifecycle states

**No lifecycle state is introduced, removed, renamed, or re-transitioned.** The states the labels attach to are entirely pre-existing and unchanged: LeaveRequest/LeaveStatus lifecycle DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED. `LeaveStatusLabelMap` is a static, immutable mapping with no lifecycle.

### Business rules (binding)

1. **Single home** — every human-readable leave status rendered anywhere in the web app comes from the ONE label mapping owned by the web leave module (`leave.display.ts`, exported through the module's public entry point `index.ts`). No page, component, or other module spells a status label itself, and no second copy of the mapping may exist — the same one-home discipline `displayLeaveStatus` and `getAvailableLeaveActions` already hold.
2. **Totality and exactness** — the mapping is total over `LeaveStatus` with exactly one fixed label per value, typed `Record<LeaveStatus, string>` so exhaustiveness is enforced by the type, not by convention.
3. **Composition order** — a page renders `leaveStatusLabel(displayLeaveStatus(status, reversed))`: the reversed→CANCELLED projection is applied FIRST and its result is what gets labelled; the label function never re-derives reversal itself. The fallback is part of the rule: a surface without reversal data labels the stored status. A reversed request therefore shows "Cancelled" on every surface that knows it was reversed (the leave list, whose rows carry `reversed`).
4. **Presentation-only boundary** — a label never crosses the wire in either direction, never replaces or mutates the stored LeaveStatus, and never feeds the `?status=` filter. GET /leaves, GET /leaves/:id and the decision endpoints keep returning the raw enum values (mirrors the display-only rule for the balance `available` field).
5. **Detail-page asymmetry (DECIDED, not open)** — `LeaveDetailPage` labels the STORED status: GET /leaves/:id carries no `reversed` and stays unchanged, so a reversed original shows "Approved" there while the leave list shows "Cancelled" for the same request. Accepted as a data-availability consequence of rule 3, not a defect; removing it would require wire changes that are out of scope.

### Conceptual table specifications

**None.** No new table, column, index, or migration; the code agent generates nothing. No existing table (`leave_requests`, `employees`, `leave_balances`, `audit_logs`, `notifications`, `leave_types`, `leave_policies`) gains a column or index. Inventing a `leave_status_labels` lookup table would contradict the feature contract (the mapping lives in ONE place in the web leave module) and would add a database dependency the web build does not have — its only data-access boundary is `IApiClient`/`ApiClient` (HTTP).

### Repository interfaces and concrete implementations

**None.** No database access exists on this path (GP-001 not engaged — no persisted entity; GP-002 not engaged — no state change). The single artifact the code agent delivers is the pure mapping beside `displayLeaveStatus`, with its Vitest unit test.

### Module boundaries

No new module, and no service interface gains a method — `ILeaveService`, `IApprovalsService` and `IBalanceService` are untouched. The public surface is the exported-function pair on web-leave (`displayLeaveStatus`, `leaveStatusLabel`), matching the precedent that display helpers are exported functions, not interface methods.

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus`, `LeaveRequestView` (single-read projection, no `reversed`), `LeaveRequestListItem`, `EmployeeProfile`, `LeaveTypeCode`. All unchanged. The label function is not a shared value type: it carries owned behaviour (the canonical mapping plus its composition with the display rule), so it lives in web-leave, exactly as the architecture already ratified for `displayLeaveStatus`.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE label home: `leave.display.ts` gains `leaveStatusLabel(status)` beside `displayLeaveStatus(status, reversed)`; `index.ts` exports it (the only way other modules may reach it); new co-located Vitest unit test `leave.display.test.ts` covers all five values plus the reversed case (display applied first, its result labelled → "Cancelled"). Unchanged for continuity: `ILeaveService`/`LeaveService`, `getAvailableLeaveActions`/`canApproveLeave`, `validateLeaveRequestInput`, `IBalanceService`/`BalanceService`.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three render sites: `LeaveListPage` and both `ApprovalsPage` row kinds (queue rows and decided rows) compose `leaveStatusLabel(displayLeaveStatus(...))`; `LeaveDetailPage` calls `leaveStatusLabel(request.status)`, labelling the STORED status. No page spells a label. Their three existing tests flip from asserting the raw enum to asserting the label text. Unchanged for continuity: `DashboardPage`, `LoginPage`, `RequestLeavePage` and their tests.

Pages compose the two exported functions rather than a third composed export — the feature names one new artifact "beside displayLeaveStatus", and the detail page's honest call is `leaveStatusLabel(request.status)` with no reversal argument. The composition is pinned by the mapping's unit test and each page's test. The existing `displayLeaveStatus` describe block in `leave.service.test.ts` is not moved (no churn to passing tests), so display tests deliberately live in two files. `web-approvals` is untouched — `ApprovalsPage` keeps importing only its types from there.

### Dependency map

**Zero new edges.** The label travels the existing `web-presentation-pages -> web-leave -> web-shared-types` path, plus the existing `web-presentation-pages -> web-shared-types` edge; every edge this feature relies on is already in the map, and `web-approvals` is untouched. Reconciliation added completeness entries for modules the earlier feature blocks never declared as a source (`status`, `shared-config`, and the leaf shared modules, marked `(none)`) — a module absent from the map is a module the dependency check cannot constrain.

### Cross-cutting contracts

- **authContract: EMPTY.** No API endpoint, no role-gated access, no identity decision. The pages' existing RequireAuth/RequireApprover wrapping is untouched.
- **errorResponseContract: EMPTY.** No request-handling surface is added or changed; API responses, the stored status and the `?status=` filter are unchanged, and the pages' existing error rendering is untouched.
- **transactionContract: EMPTY.** Read-only presentation change: no writes, no unit of work, no `PoolClient` to propagate.

### Recommended phases

1. **Label mapping in web-leave + leave list renders labels** (5 files) — dependency order: the inner module lands before any consumer. Add `leaveStatusLabel` to `leave.display.ts`; export it from `index.ts`; add `leave.display.test.ts` (all five values + the reversed case); render the composed label in `LeaveListPage.tsx` and flip its test — landing the reversed-row "Cancelled" acceptance criterion as a verifiable increment. Exactly 5 files, within the stated per-phase bound.
2. **Approvals and detail pages render labels** (4 files) — forced by the stated at-most-5-files-per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase: 5`): the feature touches 9 files, so one phase cannot hold them. Wrap both `ApprovalsPage` render sites (queue rows and decided rows) and flip its test; render `leaveStatusLabel(request.status)` in `LeaveDetailPage.tsx` (stored status) and flip its test. No API, stored status, or `?status=` filter change in either phase.

### Reconciliation decisions

- **No symbol conflict existed to resolve.** Canonized: the exported symbol is the function `leaveStatusLabel(status: LeaveStatus): string`; `LeaveStatusLabelMap` is the domain name of its module-local backing `Record<LeaveStatus, string>`.
- **Stack compliance verified across all three slices** — TypeScript, React (Vite SPA), Vitest for the web tests; Fastify/PostgreSQL untouched; no persistence or API surface invented for a web-presentation-only feature.
- **`src/modules/status/` remains dead code** (unregistered in `src/app.ts`); it is now at least present in the dependency map as a constrained leaf.

### Open questions

**None.** No slice recorded an open question and the reconciliation found none: the five label strings, the single home, the composition order, and the detail page's stored-status labelling are all bound by the feature text; no count/range/rounded/unit value is derived. The detail-page asymmetry is recorded above as a decided rule, not a question.

<!-- gestalt:architecture feature=5ae0f335-f39d-47ce-a47d-53094cdbc038 END -->