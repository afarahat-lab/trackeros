# Human-readable labels for every leave status — measure s1215 #16

_Reconciled architecture update for `docs/ARCHITECTURE.md`. This is a web-presentation-only feature: it changes how the web app renders a leave status, and nothing else._

## Reconciliation summary

The three specialist slices reconcile cleanly into one design. The domain slice's `LeaveStatusLabelMap` (a `Record<LeaveStatus, string>`) and the application slice's `leaveStatusLabel` (a total function) are the same concept under two names; the canonical exported symbol is the total function `leaveStatusLabel`, with the raw record as its module-private backing. The data slice is intentionally empty — the feature persists nothing — and the application slice's three-module, zero-new-edge design stands as reconciled. Stack compliance was verified across all three slices: TypeScript, the React (Vite SPA) web client, Vitest for web tests; no Fastify, PostgreSQL, or backend surface is touched, so no correction was needed.

## Domain entities

Two pure value objects, both without lifecycle.

**`leaveStatusLabel`** — the ONE home for human-readable leave-status labels: a pure, total function `leaveStatusLabel(status: LeaveStatus): string` in `web/src/modules/leave/leave.display.ts`, beside `displayLeaveStatus`, re-exported from the module barrel `index.ts`. The labels are binding: DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled". The backing record is total over the enum (exactly one entry per value, compile-time exhaustiveness, no runtime fallback to the raw enum), is kept module-private so only the total function is exported, and is render-only: never persisted, never sent to any API, never written back into a view's status field. It extends — does not modify — the existing `displayLeaveStatus` "ONE home" pattern with a second total projection in the same home.

**`LeaveStatusDisplay`** — the terminal value of the status render pipeline on any web surface: `{ displayedStatus: LeaveStatus; label: string }`. `displayedStatus` is the result of the existing `displayLeaveStatus(status, reversed)` rule (reversed → CANCELLED); `label` is the `leaveStatusLabel` entry for it. It is realized at call sites by inline composition — `leaveStatusLabel(displayLeaveStatus(status, reversed))` — with no new exported type, following the pure-helper precedent. This names the composition order as a domain concept so no call site can label the stored status and then patch the reversal case, which would duplicate the reversal rule.

## Lifecycle states

None introduced and none changed. `LeaveRequest` remains DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED, including the GP-008 semantics (APPROVED terminal and immutable; a reversal row is born CANCELLED and never transitions). Both new entities are static value objects with no lifecycle — the same treatment the architecture already gives `LeaveType`. The five `LeaveStatus` values are unchanged; the feature changes only how they render.

## Business rules (binding)

1. **Single label source** — every rendered status label on a web surface comes from the one `leaveStatusLabel` mapping in the web leave module; no page, component, or helper spells a label itself. Covers the leave list rows, the approvals queue and decided rows, the detail status line, and any future render site.
2. **Totality** — exactly one entry per `LeaveStatus` value, enforced at compile time; no render site falls back to the raw enum at runtime.
3. **Exact label strings** — the five title-case words above, asserted by the mapping's unit test for all five values.
4. **Display-then-label composition** — a surface that knows a row's reversal state applies `displayLeaveStatus` FIRST and labels its result, so a reversed request renders "Cancelled", never "Approved". The label function takes no `reversed` flag, so the reversal rule stays solely in `displayLeaveStatus`.
5. **Surfaces without reversal data label the stored status** — `LeaveDetailPage` renders `leaveStatusLabel(request.status)` because `GET /leaves/:id` carries no `reversed` flag and stays unchanged, and the page must not infer reversal from `reversesRequestId` (a reversal row's stored status is already CANCELLED, so it renders "Cancelled" correctly). This list/detail asymmetry is the feature's explicit decision, not a second reversal rule.
6. **Labels never cross the wire backwards** — every API response, the stored status, and the `?status=` filter (which filters on the stored enum) are unchanged by labelling.

## Conceptual tables

**None.** No table, column, index, or migration. A persisted label catalog (e.g. a `leave_status_labels` table keyed by status) is deliberately rejected: it would contradict the feature's own contract that the mapping lives in ONE place in the web leave module, add a database round trip and a repository to a pure presentation concern, and create a second source of truth for labels the API does not serve. Existing tables (`employees`, `leave_types`, `leave_policies`, `leave_requests`, `leave_balances`, `audit_logs`, `notifications`) are referenced by name only and remain defined once in their earlier specs.

## Repository interfaces and implementations

**None.** The web data-access boundary remains `IApiClient`/`ApiClient` (HTTP fetch); no database repository is introduced and none of the existing `Pg*Repository` implementations change. The public surface added is one exported pure function — the architecture's pattern for pure helpers: exported functions are the public surface, no interface layer invented.

## Module boundaries

Three modules, all existing — the feature creates no new module.

- **`web-shared-types`** (`web/src/shared/types/`) — owns `LeaveStatus` (unchanged) and the view types the pages label (`LeaveRequestView`, `LeaveRequestListItem`, `ApprovalsQueueItem`); no new field, no new type. The mapping is not promoted here: it is behavior-bearing presentation logic consumed by exactly one module, matching the `displayLeaveStatus` precedent.
- **`web-leave`** (`web/src/modules/leave/`) — owns the ONE label mapping beside the unchanged display rule: `leaveStatusLabel` in `leave.display.ts`, re-exported through `index.ts` (the only import path pages use), plus a new `leave.display.test.ts` covering all five values and the reversed case (`leaveStatusLabel(displayLeaveStatus(APPROVED, true)) === 'Cancelled'`). The existing services, actions and validation are untouched.
- **`web-presentation-pages`** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` composes `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`; `ApprovalsPage` does the same on both queue rows and decided rows; `LeaveDetailPage` labels the stored status only. `DashboardPage`, `RequestLeavePage` and `LoginPage` are unchanged.

## Dependency map impact

**Zero new edges.** The mapping rides the existing `web-presentation-pages` -> `web-leave` edge — the same edge `displayLeaveStatus` uses — and `web-leave`'s edges to `web-shared-types` and `web-infrastructure-api` are unchanged. The established direction holds: presentation -> modules -> infrastructure -> shared. No page reaches `web-infrastructure-api` directly for labels, and the backend map is untouched.

## Cross-cutting contracts

- **Auth contract: EMPTY.** No endpoint is added or changed, no role-gated access is touched, and no identity is read or enforced.
- **Error response contract: EMPTY.** No API surface is added or changed; the pages keep surfacing existing `ApiError` messages verbatim.
- **Transaction contract: EMPTY.** Zero writes, so there is no multi-step write to make atomic and no unit of work to own; the existing contracts are unaffected.

## Phase recommendations

**Phase 1 — Label mapping in web-leave + LeaveListPage renders labels** (5 files). Add `leaveStatusLabel` to `leave.display.ts` beside `displayLeaveStatus` (raw record module-private), re-export it from the module barrel, add `leave.display.test.ts` with the five-value and reversed-case assertions, then switch `LeaveListPage.tsx` to the composition and update `LeaveListPage.test.tsx` — the reversed-row assertion now expects "Cancelled" instead of the `CANCELLED` enum. Dependency-first: the single home exists and is proved before the remaining pages switch, and no page consumes a mapping that does not yet exist.

**Phase 2 — LeaveDetailPage and ApprovalsPage render labels** (4 files). The bound forcing this split is the stated 5-files-per-phase cap: the feature touches 9 files, so no single phase can hold it, and the application architect's three-phase split is merged here because the boundary between its second and third phases (four page files versus two) is forced by no stated bound. `LeaveDetailPage.tsx` renders `leaveStatusLabel(request.status)` — stored status only, no `displayLeaveStatus` — with its test asserting the label; `ApprovalsPage.tsx` labels both queue rows and decided rows, whose test carries the widest assertion surface (pending SUBMITTED rows show "Submitted", decided rows show "Approved"/"Rejected"). Completion satisfies the done-when: all three pages label, the reversed list row shows "Cancelled", and the mapping's unit test covers five values plus the reversed case.

## Open questions

**None.** All three slices recorded none, and none were found in reconciliation: the label strings, the composition order, the detail-page stored-status behaviour and the web-only boundary are all decided by the feature statement, and the feature derives no counting, boundary, rounding, range or unit semantics. Labels are literal English strings; i18n is out of scope.