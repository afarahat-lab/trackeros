# Architecture update — Human-readable labels for every leave status (measure m1214 #17)

_Web-presentation-only change, reconciled from the domain, data and application slices. No symbol-name conflicts existed to resolve — all three slices already used `leaveStatusLabel` (the exported total function), `LeaveStatusLabel` (the value object) and `displayLeaveStatus` (existing, unchanged) identically; those names are canonical everywhere below. Stack compliance verified across all three slices: TypeScript, React (Vite SPA) web root, Vitest for the web tests; the data slice is an intentional empty persistence slice, not a missing one, and the backend is untouched._

## How it fits the existing design

The web app renders a leave request's status as its raw enum value on every surface that shows one. This feature extends the established "ONE home" pattern of `displayLeaveStatus` — the single reversal-aware projection in `web/src/modules/leave/leave.display.ts`, already exported through `web/src/modules/leave/index.ts` — with the single human-readable label mapping beside it, exported through the same module boundary. The composition is fixed once for all surfaces: the existing display rule is applied first, and its result is what gets labelled. Nothing else moves: every API response, the stored `status` on `leave_requests`, the `?status=` filter (which filters on the stored enum), and `displayLeaveStatus` itself are unchanged, and the feature adds zero new dependency edges.

## Domain entities

- **LeaveStatus** (existing, unchanged) — the canonical five-value enum: DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED, declared value-identically in `web/src/shared/types/index.ts` (web root) and `src/shared/types/index.ts` (API root). It keeps all three of its roles: the STORED status of a `LeaveRequest`, the `?status=` filter vocabulary, and the input domain of both `displayLeaveStatus(status, reversed)` and the new label mapping. No value is added, removed, or renamed.
- **LeaveStatusLabel** (new value object, static catalog) — the single canonical total mapping `Record<LeaveStatus, string>` with exactly five entries: DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled"; surfaced as the pure, total, synchronous function `leaveStatusLabel(status: LeaveStatus): string`. Home: `web/src/modules/leave/leave.display.ts`, beside `displayLeaveStatus`; exported through `web/src/modules/leave/index.ts`. No I/O, no fallback value, no mutation, no per-call-site copies. Presentation-only: it labels at render time and never stores, filters, or transmits a label. On any surface that holds reversal information its composition input is the result of `displayLeaveStatus(status, reversed)` — never the raw stored status there.

## Lifecycle states

**None introduced.** `LeaveStatusLabel` is a static catalog with no lifecycle (like `LeaveType`). The existing `LeaveRequest` lifecycle DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED is unchanged — no state added, removed, or redefined — so nothing new needs folding into the document's lifecycle-states section beyond these two entities.

## Business rules (binding)

1. **Single canonical label source** — every rendered status label comes from `leaveStatusLabel`, defined once beside `displayLeaveStatus` and exported via the module index; no page, component, or helper spells a label itself, even a matching one. A label that does not come from the mapping is a defect.
2. **Exact label vocabulary** — the five strings above, one per value; no call site may pluralize, abbreviate, re-case, or substitute a synonym.
3. **Totality** — declared as `Record<LeaveStatus, string>` with exactly one entry per value, surfaced as the pure total function; a future `LeaveStatus` value without a label is a compile error, never a runtime fallback, `undefined`, or raw-enum passthrough. The unit test covering all five values plus the reversed composition (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === "Cancelled"`) is the proof of totality.
4. **Composition order** — a rendered status is `leaveStatusLabel(displayLeaveStatus(status, reversed))`: the reversal-aware projection is applied FIRST and its result is what gets labelled. No surface may label the raw stored status when it holds reversal information, and no surface may label before projecting.
5. **No inferred reversal** — a surface labels `displayLeaveStatus` for the reversal data it actually holds: `LeaveListPage` uses `request.reversed`, `ApprovalsPage` queue rows use `item.reversed`; approvals decided rows and `LeaveDetailPage` hold none and label the STORED status. Reversal is never inferred from dates, ids, or status — the GP-008 wire-honesty rule extended to labels.
6. **Render-time only** — no API response, no stored `LeaveRequest.status`, and no `?status=` filter value is ever relabelled, and no filter or payload ever accepts or carries a label; the mapping never writes back into a view, a request, or storage.
7. **Detail-page asymmetry (decided for this feature)** — `LeaveDetailPage` labels the STORED status because `GET /leaves/:id` carries no `reversed` flag and stays unchanged, so an approved-then-reversed pair shows "Cancelled" on the leave list and "Approved" on the detail page. Deliberate and accepted; not to be resolved client-side (carried as an open question for a future measure, below).

## Conceptual table specifications

**None.** The feature renders each `LeaveStatus` value through a human-readable label map and creates, reads, updates, and deletes no domain state — no conceptual table spec, no migration, no column, no index. A persisted `status_labels` lookup table is forbidden: the feature mandates a compile-time total map in `web/src/modules/leave/leave.display.ts`, not a database catalog, and a table would add a DB dependency and an API round trip to a pure client-side rendering concern. The backend tables (`employees`, `leave_types`, `leave_policies`, `leave_requests`, `leave_balances`, `audit_logs`, `notifications`) are referenced by name only and remain defined once in the earlier specs.

## Repository interfaces and concrete implementations

**None.** GP-001 is not engaged — there is no database access on the web root; its declared data-access boundary is `IApiClient`/`ApiClient` (HTTP fetch), and no new transport method is needed because no endpoint changes. The feature's public surface is the exported function `leaveStatusLabel`, recorded as such rather than invented into a service interface: `ILeaveService`/`LeaveService`, `IApprovalsService` and `IBalanceService`/`BalanceService` gain no method, and all backend repositories are untouched.

## Module boundaries

- **web-leave** (`web/src/modules/leave/`) — owns the display projection surface. `leave.display.ts` gains `leaveStatusLabel(status)` beside the existing `displayLeaveStatus(status, reversed)` (unchanged), backed by a module-local total `Record<LeaveStatus, string>`; the module index exports the FUNCTION, which is the only read surface consumers use — no page reads the raw map. A new `leave.display.test.ts` (per-concern pattern of `leave.actions.test.ts` / `balance.service.test.ts`) covers all five labels plus the reversed case; the existing `displayLeaveStatus` describe block in `leave.service.test.ts` stays untouched.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their existing tests. `LeaveListPage.tsx` renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` — a reversed row shows "Cancelled". `ApprovalsPage.tsx` renders the same composition on both its queue rows (`item.reversed`) and its decided rows (`false`). `LeaveDetailPage.tsx` labels the STORED status (`leaveStatusLabel(request.status)`); the raw `request.status` feeding action availability there is NOT relabelled. No new component, page, or module — the change is the render expression plus updated assertions in the three existing tests.
- **web-shared-types** (`web/src/shared/types/`) — unchanged. `LeaveStatus` and the wire views (`LeaveRequestView`, `LeaveRequestListItem`) stay as they are; the label mapping is deliberately NOT promoted here — it is presentation wording with an owned home the feature mandates beside `displayLeaveStatus` in web-leave, and shared-types is a type-only module.

Dependency direction is inward only (presentation → modules → shared), matching the existing layering; `web-approvals`, the approvals service module, is untouched.

## Module dependency map

Module names derive from the `web/src` application root (`web-` prefix). One line per edge; the feature adds **zero new edges** — all three already exist in the union map in `docs/ARCHITECTURE.md`:

- web-presentation-pages -> web-leave
- web-presentation-pages -> web-shared-types
- web-leave -> web-shared-types

Verified acyclic; `web-shared-types` has no outgoing edges.

## Cross-cutting contracts

- **Auth: EMPTY.** No API endpoint is added or changed and no access control changes: the three pages remain behind the existing RequireAuth / RequireApprover guards. No identity shape, role, or guard is touched.
- **Error response: EMPTY.** No request-handling surface is added, so no error envelope applies; pages keep surfacing existing `ApiError` messages verbatim per the web leave workflow contract.
- **Transaction: EMPTY.** Zero writes, no persistence, no audit record (GP-002 not engaged), no unit of work. The existing service-owned `IUnitOfWork.withTransaction` contract is unaffected and must not be extended to cover a render-time mapping.

## Reconciliation decisions

- **No conflicts to rename.** All three slices agreed on `leaveStatusLabel` / `LeaveStatusLabel` / `displayLeaveStatus`; confirmed canonical and applied across entities, module boundaries, tests and the summary.
- **One ambiguity harmonised.** The data slice said "export the label function/map" while the domain rule makes the function "the only read surface of the mapping". Canonical: `leave.display.ts` holds the total `Record<LeaveStatus, string>` as the mapping's backing; the module index exports the `leaveStatusLabel` function; consumers never read the raw map directly.
- **Stack compliance — no correction needed.** No slice used a framework outside the declared stack; the data slice wrote no DDL and invented no table.
- **Empty data slice accepted as designed**, not filled in: its not-applicable reasoning (web-only rendering, no GP-001/002/005 engagement) is binding, and supplying a persistence layer would contradict the feature contract.

## Phase recommendations

- **Phase 1 — Single label mapping in web-leave + leave list renders labels** (5 files: `leave.display.ts`, `leave.display.test.ts`, `leave/index.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`). Adds the total mapping and its export, unit-tests all five values plus the reversed case, and switches the leave list — delivering the "reversed request shows Cancelled" acceptance criterion. Exactly at the stated per-phase cap (`HARNESS.json` `planner.maxFilesPerPhase` = 5); first phase, so no bound forces a further split.
- **Phase 2 — Approvals and detail pages render labels** (4 files: `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`, `LeaveDetailPage.test.tsx`). Switches the remaining two surfaces and updates their tests to assert labels. **Bound forcing the split:** the stated at-most-5-files-per-phase cap — the feature touches 9 files in total (3 source + 3 test + the mapping + its test + the index), which cannot fit one phase; this is the minimal split that keeps every phase at or under 5 files while ordering by dependency (mapping before its consumers).

## Open questions

One notice carried forward (decided for this feature; open only for a FUTURE measure — it does not block the build): **the detail-page label asymmetry.** An approved-then-reversed pair shows "Cancelled" on the leave list (the original row, via `request.reversed`) but "Approved" on `LeaveDetailPage`, because `GET /leaves/:id` carries no `reversed` flag and stays unchanged — the information genuinely is absent client-side (`reversesRequestId` points reversal → original), and client-side inference is forbidden (GP-008). Candidate resolutions for a future measure: keep the divergence as documented accepted semantics; expose `reversed` (or a `reversesRequestId`-based projection) on the single read so the detail page composes `leaveStatusLabel(displayLeaveStatus(status, reversed))` like the list; or return the display-projected status from the read model — rejected here, as it would relabel the wire and break the stored-status / `?status=` contract. Resolving it requires a wire/read-model change, never a client-side fix.