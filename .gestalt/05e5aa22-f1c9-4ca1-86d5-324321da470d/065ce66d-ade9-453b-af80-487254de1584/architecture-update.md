### Human-readable labels for every leave status

_Web presentation-only feature (`.gestalt/05e5aa22-f1c9-4ca1-86d5-324321da470d`). It extends the existing web build's display rules; no backend module, table, endpoint, or dependency edge is added._

#### Domain entities

- **LeaveStatusLabelMap** (value object / static catalog — no table, no persistence) — `Record<LeaveStatus, string>`, total over the enum, exactly five entries: `DRAFT → 'Draft'`, `SUBMITTED → 'Submitted'`, `APPROVED → 'Approved'`, `REJECTED → 'Rejected'`, `CANCELLED → 'Cancelled'`. The accessor is the pure function `labelLeaveStatus(displayed: LeaveStatus): string`.
  - ONE home: beside `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts`, exported through the web leave module's public entry point (`web/src/modules/leave/index.ts`). Every surface that renders a leave status — `LeaveListPage` rows, `ApprovalsPage` queue rows and decided rows, `LeaveDetailPage` — renders through it and spells no label itself.
  - Render-time projection only: never persisted, never crosses the wire, never written back into `LeaveRequestView.status` / `LeaveRequestListItem.status`, never a `?status=` filter value.
  - Like `LeaveType`, it has NO lifecycle — a fixed catalog, not a stateful entity.

#### Lifecycle states

**No lifecycle states introduced and none changed.** `LeaveStatus` remains `DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED` with no new values and no new transitions; the labelling is a stateless render-time projection over the existing enum. `LeaveRequest`, `LeaveBalance`, `AuditLog`, `Notification`, `Employee`, `LeavePolicy` and `LeaveType` lifecycles are untouched.

#### Binding rules

1. **Composition order** — rendered status text is always `labelLeaveStatus(displayLeaveStatus(status, reversed))`: the existing display rule is applied FIRST and its RESULT is what gets labelled, so a reversed request renders "Cancelled". The reversal projection is never re-implemented inside the label mapping — the two rules compose, one per concern. Applies to every surface that renders a `LeaveStatus`.
2. **Single home** — the mapping exists in exactly one place, beside `displayLeaveStatus` and exported via `web/src/modules/leave/index.ts`; no page, component, or test helper spells a status label literal. This mirrors the established one-home rule for `displayLeaveStatus` itself.
3. **Totality and exact strings** — the MAP is total over `LeaveStatus` with exactly one fixed label per value and no fallback key, typed `Record<LeaveStatus, string>` so a missing or extra key is a compile error: a future `LeaveStatus` value forces an explicit label decision instead of silently rendering raw. The five strings are fixed verbatim — no pluralization, casing, or locale variation. (Reconciled accessor convention: the ACCESSOR `labelLeaveStatus` composes the lookup with the codebase's established raw-value drift guard `LEAVE_STATUS_LABELS[status] ?? status`, per the existing `actionLabels[action] ?? action` precedent in `LeaveDetailPage` — unreachable for any value the type system admits, so server/client enum drift degrades to the pre-feature raw rendering and the function never throws.)
4. **Presentation-only** — the label is never persisted, never sent to or received from any API, never written back into a view type, and never a `?status=` filter value; the filter continues to match the STORED enum (GP-008). No API response, stored status, or query parameter changes.
5. **Input is the displayed status** — `labelLeaveStatus` takes only the result of `displayLeaveStatus`, no `reversed` flag of its own. Where a surface has no reversal information — `LeaveDetailPage`, because `GET /leaves/:id` carries no `reversed` and stays unchanged — the displayed status IS the stored status and is labelled directly. No surface infers reversal from dates, ids, or `reversesRequestId` (GP-008 wire honesty).

#### Module boundaries

Four pre-existing web modules; the feature adds NO module and NO dependency edge — the label imports ride the existing `web-presentation-pages -> web-leave` edge.

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` and the read projections (`LeaveRequestView`, `LeaveRequestListItem` with `reversed`). `LeaveStatus` is already in its mandated shared location; nothing moves.
- **web-leave** (`web/src/modules/leave/`) — owns the ONE home for the display rules: `leave.display.ts` with the existing `displayLeaveStatus(status, reversed)` and the NEW `labelLeaveStatus(status)`, both re-exported through `index.ts`. The label map is a behavior-bearing projection rule, not a pure data shape, so it does NOT go to shared-types (same ratified single-home reasoning the architecture records for `displayLeaveStatus`). Also owns `leave.actions.ts`, `leave.validation.ts`, `ILeaveService`/`LeaveService`, `IBalanceService`/`BalanceService`.
- **web-approvals** (`web/src/modules/approvals/`) — UNCHANGED; declared because `ApprovalsPage` consumes `IApprovalsService`/`ApprovalsQueueItem`. The approvals module stays display-blind.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` renders `labelLeaveStatus(displayLeaveStatus(request.status, request.reversed))` (a reversed row shows "Cancelled"); `ApprovalsPage` labels its queue rows `labelLeaveStatus(displayLeaveStatus(item.status, item.reversed))` and its decided rows `labelLeaveStatus(displayLeaveStatus(view.status, false))`; `LeaveDetailPage` renders `labelLeaveStatus(request.status)` — the STORED status. `DashboardPage`, `RequestLeavePage`, `LoginPage` and their tests are untouched.

#### Dependency map — delta

No new edge. The map is completed with the seven zero-dependency modules (`shared-config`, `shared-db`, `shared-errors`, `shared-types`, `status`, `web-shared-date`, `web-shared-types` — verified to import no project module) so every module in both declared application roots (`src`, `web/src`) appears as a source and the dependency check constrains all of them. Topological order is unchanged: `web-shared-types` < `web-leave` < `web-approvals` < `web-presentation-pages`; all imports go through module `index.ts` entry points.

#### Conceptual tables

**None.** This feature persists no state: the stored `status` on `leave_requests`, every API response, and the `?status=` filter are unchanged by explicit contract. No table, column, index, or migration; `migrations/` gains no file. The existing tables (`leave_requests`, `leave_balances`, `employees`, `leave_types`, `leave_policies`, `audit_logs`, `notifications`) are consumed via the unchanged HTTP API and referenced by name only.

#### Repository interfaces and concrete implementations

**None in `web/`.** The web data-access boundary remains `IApiClient`/`ApiClient`; no new transport method is needed — the pages already hold the status values they render. No method is added to `ILeaveService`, `IBalanceService`, or `IApprovalsService`. The feature's public surface is one exported-function module (this project's public surface for pure helpers, per the `displayLeaveStatus` precedent — stateless, nothing to mock behind):

- `web/src/modules/leave/leave.display.ts` (re-exported from `web/src/modules/leave/index.ts`):
  - `labelLeaveStatus(status: LeaveStatus): string` — **NEW**, total over `LeaveStatus`.
  - `displayLeaveStatus(status: LeaveStatus, reversed: boolean): LeaveStatus` — **EXISTING, unchanged**; the reversed→CANCELLED projection applied first, whose result `labelLeaveStatus` labels.

#### Cross-cutting contracts

- **Auth: EMPTY.** No API endpoint and no access-control change; the three pages remain behind the existing `RequireAuth`/`RequireApprover` guards, untouched.
- **Error/response: EMPTY.** No request-handling surface is added or changed; pages keep their existing error rendering (`role="alert"` with the `ApiError` message verbatim).
- **Transaction: EMPTY.** Zero writes — the label is a render-time projection; no table, repository, or unit of work is involved.

#### Reconciliation decisions

- **Canonical accessor name: `labelLeaveStatus(status)`** (domain slice) supersedes the application slice's `leaveStatusLabel(status)` — verb-first, exactly parallel to its sibling `displayLeaveStatus` in the same file, and consistent with every other exported helper in the web leave module (`canApproveLeave`, `getAvailableLeaveActions`, `validateLeaveRequestInput`) and shared date (`formatUtcDate`). The map's type name `LeaveStatusLabelMap` had no competitor and stands.
- **Map vs accessor fallback (the one cross-slice conflict, resolved explicitly):** the domain slice bound the mapping to "no default/fallback branch"; the application slice stated a raw-enum fallback for enum drift. Both hold at their own layer: the map carries no fallback key (compile-enforced totality, the domain rule's stated purpose); the accessor adds the drift guard so drift degrades to the pre-feature raw rendering and never throws. Neither specialist's decision is silently overridden.
- **Stack compliance:** all three slices are TypeScript on the declared stack; none named a framework outside it. Web tests run on Vitest per the owner decision recorded under Stack (2026-11-20) and `web/package.json`; the API runs Jest. No correction required.
- **Data slice verdict preserved, not regenerated:** the data architect's NOT-APPLICABLE verdict (no schemas, no repositories, no transaction contract) is kept — declaring a table or repository here would contradict the feature contract and duplicate existing decisions.

#### Recommended phases

1. **Phase 1 — Add the `labelLeaveStatus` mapping to web-leave** (3 files: `leave.display.ts`, `leave.display.test.ts` new, `index.ts`). Foundation phase, no consumer changes: the `LeaveStatusLabelMap` and accessor land beside `displayLeaveStatus`, are re-exported from `index.ts`, and `leave.display.test.ts` covers all five values plus the reversed composition (`displayLeaveStatus(status, true)` → `CANCELLED` → 'Cancelled'). The mapping is proven total before any page switches to it.
2. **Phase 2 — Label the reversal-aware surfaces: `LeaveListPage` and `ApprovalsPage`** (4 files: the two pages and their tests). Depends on Phase 1. Both surfaces already project through `displayLeaveStatus`; each wraps its result in `labelLeaveStatus`, and both tests assert label text ('Submitted', 'Approved', 'Rejected', 'Cancelled') instead of the raw enum — including the reversed list row showing 'Cancelled'. Kept separate from Phase 3 because these are the reversal-aware surfaces with the composed rule.
3. **Phase 3 — Label the detail page: `LeaveDetailPage`** (2 files: the page and its test). Depends on Phase 1 only, independent of Phase 2. Replaces the raw `{request.status}` render with `labelLeaveStatus(request.status)` — no `displayLeaveStatus` call here, since the single read carries no `reversed`. Completes the done-when: all three pages render labels, the reversed list row shows 'Cancelled', and the mapping has its unit test.

#### Open questions

**None.** No specialist carried an open question: the five label strings, the composition order, the single home, the detail-page behaviour, and the unchanged filter are fixed by the feature contract, and the one cross-slice conflict (accessor name; map-vs-accessor fallback) was resolved above rather than deferred.