# BVB-003 S5 — Human-readable leave status labels (web)

A web-presentation-only feature. Every surface that renders a leave request's status today renders the raw enum (`SUBMITTED`, …); after this feature each renders a human-readable label. No API response changes, the stored status is unchanged, and the `?status=` filter keeps comparing the stored enum.

## How it fits the existing design

The web leave module already owns the ONE home for status display rules: `displayLeaveStatus(status, reversed)` in `web/src/modules/leave/leave.display.ts`, exported through the module barrel. This feature adds a second one-home rule beside it, in the same file and through the same barrel — the established "a rule expressed twice will eventually be expressed inconsistently" pattern extended one layer further. The result is a three-layer model where only the third is new:

1. **STORED status** — `LeaveRequestView.status` / `LeaveRequestListItem.status`, the raw enum; what the API returns and what `?status=` filters on (GP-008).
2. **DISPLAYED status** — the existing `displayLeaveStatus(status, reversed)`; reversal-aware where the wire row carries `reversed`.
3. **LABEL** — new; the human-readable text of the displayed status, render-time only.

`displayLeaveStatus` is applied first and its result is what gets labelled, so a reversed request on a reversal-aware surface shows "Cancelled". Surfaces with no reversal flag — `LeaveDetailPage` (GET /leaves/:id carries no `reversed` and stays unchanged) and the ApprovalsPage decided rows — label the stored status as-is and must not fabricate or infer reversal (GP-008 wire honesty). A reversed request's original APPROVED row therefore shows "Approved" on the detail page: correct, not a bug.

## Domain

New value object **LeaveStatusLabel**: a total `Readonly<Record<LeaveStatus, string>>` with exactly one fixed label per value — DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled' — no default branch, no fallthrough to the raw enum, labels never derived from the enum name at runtime. A sixth `LeaveStatus` value without a mapping entry is a compile-time exhaustiveness failure, never a silent raw-enum render.

Canonical naming: the one new code symbol is the exported pure function `leaveStatusLabel(status: LeaveStatus): string`, joining `displayLeaveStatus`, `getAvailableLeaveActions` and `validateLeaveRequestInput` as recorded web-leave module-level public surface — no service interface is added or changed. `LeaveStatusLabel` is the domain entity's conceptual name only, never an exported type or constant, so it cannot collide with the function.

**Lifecycle states: none introduced and none changed.** `LeaveRequest` keeps DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED with GP-008 semantics untouched; `LeaveRequestView`, `LeaveRequestListItem` and `ApprovalsQueueItem` keep their read-only, displayed-only lifecycle; the mapping is stateless.

## Binding rules

1. **ONE home** — the mapping lives only in `web/src/modules/leave/leave.display.ts`, beside `displayLeaveStatus`, exported through `web/src/modules/leave/index.ts`. Every status-rendering surface — `LeaveListPage`, `ApprovalsPage` (queue rows and decided rows), `LeaveDetailPage`, and any future one — renders through it and spells no label text itself; no page, component, service or test fixture carries a second copy of any label string.
2. **Total and exact** — the five fixed literals above; no default, no runtime derivation.
3. **Composition order** — `displayLeaveStatus` first, then label; no surface with reversal information labels the stored status, and reversal is never inferred from matching dates or `employeeId`.
4. **No-reversal-flag surfaces label the stored status as-is** — `LeaveDetailPage` and the decided rows must not fabricate a `reversed` value or reach for reversal data they do not carry.
5. **Render-time only** — a label is never sent to the API, never persisted, never written back into a wire field, and never used as a filter value. No state, no transition, no wire field, no audit record (GP-002 not engaged).

## Persistence

**None.** No table, column, index or migration is added; inventing a `leave_status_labels` catalog table would contradict the feature's contract and move a presentation concern into the database. `leave_requests` — the only table whose `status` is displayed — remains defined once in the earlier leave/cancellation/GP-008 specs. No repository interface or concrete implementation: zero database access occurs anywhere in the feature (GP-001 not engaged); the web root's data-access boundary remains `IApiClient`/`ApiClient`.

## Modules and dependencies

- **web-shared-types** (`web/src/shared/types/`) — unchanged; `LeaveStatus` is a pure enum consumed by more than one module, so it stays here and is not copied or redefined by the mapping. The doc comment on `LeaveRequestListItem`, which today names `displayLeaveStatus` as the sole render-time projection, is refreshed to name the label step that follows it.
- **web-leave** (`web/src/modules/leave/`) — gains `leaveStatusLabel` in `leave.display.ts`, its barrel export in `index.ts`, and the NEW `leave.display.test.ts` (all five labels plus the reversed case). `ILeaveService`/`LeaveService`, `leave.actions.ts`, `leave.validation.ts`, `balance.service.ts` untouched.
- **web-presentation-pages** (`web/src/presentation/pages/`) — the three render surfaces go through the label: `LeaveListPage` and both `ApprovalsPage` render sites via `leaveStatusLabel(displayLeaveStatus(...))`, `LeaveDetailPage` via `leaveStatusLabel(request.status)`. The three pages' existing tests are updated to assert the label each page now shows (e.g. 'Status: Submitted' instead of 'Status: SUBMITTED'). `DashboardPage`, `LoginPage`, `RequestLeavePage` and the App router are unchanged.

Direction stays presentation → modules → shared, with **no new dependency edge**: `web-presentation-pages -> web-leave` and `web-presentation-pages -> web-shared-types` already exist, as does `web-leave -> web-shared-types` — the label rides the same barrel `displayLeaveStatus` already uses. `web-approvals` is untouched; `ApprovalsPage` imports the display surface directly from `web-leave`, not through the approvals service.

## Cross-cutting contracts

- **authContract: EMPTY** — no endpoint, no role-gated access, no identity surface added or changed; the pages keep their existing RequireAuth/RequireApprover wrapping.
- **errorResponseContract: EMPTY** — no request-handling surface added or changed; pages keep surfacing backend messages verbatim via their existing `role='alert'` rendering.
- **transactionContract: EMPTY** — zero writes, so there is no unit of work to own; the existing `IUnitOfWork.withTransaction` + optional-trailing-`PoolClient` convention is untouched and must not be extended to cover rendering.

## Phases

1. **Status label mapping in web-leave + leave list renders labels** — the mapping, its barrel export, its unit test, and the leave list rendering it with an updated test (5 files). Delivers two done-when items alone: the mapping unit test and the reversed request showing "Cancelled" on the leave list.
2. **Approvals page and leave detail page render labels** — both `ApprovalsPage` render sites plus test, `LeaveDetailPage` plus test, and the doc-comment refresh in `web/src/shared/types/index.ts` (5 files). Bound that forces the split: the stated cap of at most 5 files per phase (HARNESS.json `planner.maxFilesPerPhase` = 5) — the reconciled feature touches 10 files, so the remaining surfaces cannot fit phase 1. Depends only on phase 1's barrel export; completes the final done-when item.

## Open question (carried for the owner, not silently resolved)

The feature title's suffix **"per-run Postgres verification"** has no counterpart in the feature description, which scopes the change to web presentation only, and the suffix appears nowhere in the repo. The reconciliation follows the description — no database or verification component is designed. If a per-run Postgres verification step was intended as part of this feature, it is a separate, unspecified feature needing its own specification; if the suffix is pipeline metadata (the run's own Postgres-backed smoke verification, `HARNESS.json` `verification.database`), the title should drop it.