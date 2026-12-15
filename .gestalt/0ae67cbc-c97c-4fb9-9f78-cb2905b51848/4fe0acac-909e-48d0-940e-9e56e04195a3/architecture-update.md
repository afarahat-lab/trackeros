# Human-readable leave status labels (s1215 #11) — architecture update

_Web presentation-only change. Every API response, the stored status and the `?status=` filter are untouched; no new module, no new dependency edge, no persistence. Reconciled from the domain, data and application slices with no symbol conflicts; stack compliance verified (Vitest for web tests per the declared Jest (API) / Vitest (web) split, React function components, strict TypeScript — no Fastify or PostgreSQL surface touched)._

## Domain entities

Two value objects, neither persisted, neither on the wire, no lifecycle:

- **LeaveStatusLabel** — the single canonical, TOTAL mapping from a `LeaveStatus` value to its human-readable label: exactly `DRAFT→'Draft'`, `SUBMITTED→'Submitted'`, `APPROVED→'Approved'`, `REJECTED→'Rejected'`, `CANCELLED→'Cancelled'`. It lives in ONE place in the web leave module, beside `displayLeaveStatus`, exported through the module's index — extending the "one home" pattern `displayLeaveStatus` already establishes. Canonical exported function: `leaveStatusLabel(status)` in `web/src/modules/leave/leave.display.ts`.
- **DisplayedLeaveStatus** — what a rendering surface shows: `displayedStatus = displayLeaveStatus(storedStatus, reversed)` plus `label = leaveStatusLabel(displayedStatus)`. The composition ORDER is load-bearing — the reversal projection is applied first and its result is what gets labelled. Canonical exported function: `displayLeaveStatusLabel(status, reversed)`, the ONE home of the composition so no call site re-spells the order.

The domain slice's value-object names and the application slice's function names are the same two artifacts under two vocabularies; the exported function names are canonical.

## Lifecycle states

**None introduced and none changed.** The five strings are renderings of the existing `LeaveRequest` lifecycle states, not new states — they are not folded into the lifecycle. LeaveRequest DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED (GP-008 semantics intact), LeaveBalance OPEN | CLOSED, Employee ACTIVE | TERMINATED | ON_LEAVE, AuditLog RECORDED, Notification PENDING | SENT | READ | ARCHIVED — all unchanged. `LeaveRequestView` and `LeaveRequestListItem` gain no fields; the label is derived at render time, never carried on the wire.

## Business rules (binding)

1. **One canonical total mapping** — one place, exact strings, one label per value, no more, no fewer; no page, component or other module spells a status label itself.
2. **Totality is compile-time enforced** — the mapping is a `Record<LeaveStatus, string>` with all five keys, so a future `LeaveStatus` value without a label is a compile error; the raw enum is never an acceptable render output.
3. **Composition order is binding** — reversal projection first, then label; a reversed request renders 'Cancelled', never the label of its stored APPROVED status, and no surface bypasses `displayLeaveStatus`.
4. **Labels are display-only** — never persisted, never sent to the API, never written back into a view's `status`, never a filter value; `?status=` keeps filtering the stored enum.
5. **Uniform rendering rule** — every page labels the DISPLAYED status, with `reversed` = whatever its read model carries: `LeaveListPage` and `ApprovalsPage` (queue and decided rows) project with the row's `reversed`; `LeaveDetailPage`'s read model (`LeaveRequestView` from `GET /leaves/:id`) carries none, so it labels the stored status. The detail page's behaviour is a consequence of the rule, not a special case.

**Decided asymmetry, surfaced explicitly (not open):** a reversed request shows 'Cancelled' on the leave list and the approvals queue but 'Approved' on the detail page, because `GET /leaves/:id` does not carry `reversed` and stays unchanged per the feature. Consistent with GP-008 wire honesty; changing it would require a wire change and is out of scope.

## Conceptual table specifications

**None.** `sqlSchemas` is intentionally empty and the code agent has no migration to generate. Inventing a `status_labels` catalog table would contradict the feature contract and duplicate the settled ruling that there is no new persistence in `web/`. The `leave_requests` table — the only table these pages display — stays defined once in the earlier leave/cancellation/GP-008 specs and is referenced by name only.

## Repository interfaces and implementations

**None.** Zero reads and zero writes against any store; the web data-access boundary stays `IApiClient`/`ApiClient` over HTTP. GP-001 is not engaged (no DB access) and GP-002 is not engaged (no state-changing operation). All existing repositories are untouched.

## Module boundaries

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus` (unchanged; the type the mapping is total over), `LeaveRequestView` (unchanged; the detail page's stored-status source) and `LeaveRequestListItem` (unchanged; carries `reversed`). Not moved, copied or promoted.
- **web-leave** (`web/src/modules/leave/`) — owns the display surface in `leave.display.ts`: the unchanged `displayLeaveStatus` beside the new `leaveStatusLabel` and `displayLeaveStatusLabel`, both exported through the module barrel (`index.ts`); consumers import only through it. New `leave.display.test.ts` (Vitest) covers all five values and the reversed case; the existing `displayLeaveStatus` tests in `leave.service.test.ts` stay.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` renders `displayLeaveStatusLabel(request.status, request.reversed)`; `ApprovalsPage` renders it on queue rows `(item.status, item.reversed)` and decided rows `(view.status, false)`; `LeaveDetailPage` renders `leaveStatusLabel(request.status)` — the stored status, without fabricating a `reversed` value or deriving one from `reversesRequestId`.

No new service and no method on `ILeaveService`: the label functions are module-level exported pure functions, exactly the `displayLeaveStatus` / `getAvailableLeaveActions` precedent.

## Dependency map impact

**No new edge.** The direction is web-presentation-pages → web-leave → web-shared-types, plus web-presentation-pages → web-shared-types — all three edges already in the declared map; no backend module is touched. For coverage, every module in both declared application roots now appears in the map, with leaf modules that import nothing cross-module (`shared-config`, `shared-db`, `shared-errors`, `shared-types`, `status`, `web-shared-date`, `web-shared-types`) listed with empty targets.

## Cross-cutting contracts

- **authContract: EMPTY.** No endpoint, no role-gated access added or changed; pages keep their existing RequireAuth/RequireApprover guards.
- **errorResponseContract: EMPTY.** No request-handling surface added; pages keep surfacing `ApiError.message` verbatim.
- **transactionContract: EMPTY.** Zero writes, so no unit of work to own; the existing service-owned `IUnitOfWork.withTransaction` contract is untouched and is not extended to cover a pure client-side function.

## Phases

- **Phase 1 — Label mapping in web-leave + leave list renders labels** (5 files: `leave.display.ts`, `leave/index.ts`, `leave.display.test.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`). Builds the dependency root first — the total mapping, the composition, the barrel export, the full unit test — and lands the reversed → 'Cancelled' done-when end-to-end.
- **Phase 2 — Approvals and detail pages render labels** (4 files: `ApprovalsPage.tsx`/`.test.tsx`, `LeaveDetailPage.tsx`/`.test.tsx`). Consumes the Phase-1 barrel export; no new module, no new edge.

Bound forcing the split: 9 files must change and the stated cap is 5 files per phase (`HARNESS.json` `planner.maxFilesPerPhase`); Phase 1 takes exactly 5 and the remaining 4 cannot join it without exceeding the cap.

## Open questions

**None.** All three specialist slices recorded none, and the feature text decides every boundary — the five exact label strings, the single placement, the composition order, the detail page labelling the stored status, the unchanged API, stored enum and `?status=` filter. The list-vs-detail asymmetry is a decided consequence of the uniform rendering rule, not an open question.