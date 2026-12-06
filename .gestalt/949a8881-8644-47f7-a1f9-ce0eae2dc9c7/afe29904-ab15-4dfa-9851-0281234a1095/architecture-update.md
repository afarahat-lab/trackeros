<!-- gestalt:architecture feature=949a8881-8644-47f7-a1f9-ce0eae2dc9c7 START -->

## Human-readable leave status labels (web)

### What this feature is

The web app renders a leave request's `status` as its raw enum value on every page that shows one. This feature renders a human-readable label instead — "Draft", "Submitted", "Approved", "Rejected", "Cancelled" — through ONE total mapping that lives in the web leave module beside `displayLeaveStatus`, and it is a web-presentation change only: no API response, no stored status, no `?status=` filter and no backend file changes.

Two pure functions, composed in a fixed order, produce what a row shows:

1. `displayLeaveStatus(status, reversed)` — the pre-existing, UNCHANGED reversal projection. It is still the ONE home of the reversal rule.
2. `leaveStatusLabel(displayedStatus)` — the new, reversal-BLIND label mapping, applied to that result.

The composition `leaveStatusLabel(displayLeaveStatus(status, reversed))` is what every reversal-aware surface renders. The label mapping never accepts, reads or branches on `reversed`; a reversal-aware entry would be a second, divergent copy of the reversal rule.

### Domain entities

- **`LeaveStatusLabel`** — one entry of the mapping: a `status: LeaveStatus` paired with its `label: string`. A pure value object: no id, no persistence, no wire representation, never mutated. Exactly five exist.
- **`LeaveStatusLabelMap`** — the ONE canonical home of the labels, in the web leave module. Its canonical code symbols are `LEAVE_STATUS_LABELS` (a total `Record<LeaveStatus, string>`) and the accessor `leaveStatusLabel(status: LeaveStatus): string`, which is the ONLY way any surface obtains a label. Totality is a type-level invariant: a missing entry is a compile error, and a sixth `LeaveStatus` value without a label fails the build. No default, no fallback, no partial state, no reversal awareness.
- **`LeaveStatusDisplay`** — the labelled status of one row as rendered: `storedStatus` exactly as the API returned it (GP-008: never rewritten by the reversal projection), the read-only `reversed` input, `displayedStatus = displayLeaveStatus(storedStatus, reversed)` applied FIRST, and `label = leaveStatusLabel(displayedStatus)` applied SECOND. Derived per render, never stored, never mutated, never a wire type — expressed as the composition of the two pure functions rather than as a declared interface.

The labels are exactly, case-sensitively: `DRAFT` → "Draft", `SUBMITTED` → "Submitted", `APPROVED` → "Approved", `REJECTED` → "Rejected", `CANCELLED` → "Cancelled". The mapping labels `LeaveStatus` only; `LeaveTypeCode`, `EmployeeRole`, `EmploymentStatus` and `AuthSessionStatus` keep their raw values and no general-purpose label registry is introduced.

### Lifecycle states

**None introduced, and none changed.** This is a pure presentation mapping over the pre-existing `LeaveStatus` values (DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED) already recorded for `LeaveRequest` and its web projections `LeaveRequestView`, `LeaveRequestListItem` and `ApprovalsQueueItem`. `LeaveStatusLabel`, `LeaveStatusLabelMap` and `LeaveStatusDisplay` are lifecycle-free: the map is static and immutable, a partial map is unrepresentable at compile time rather than a runtime state, and the display value is derived per render. LeaveBalance OPEN|CLOSED, LeavePolicy DRAFT|ACTIVE|SUPERSEDED, Employee ACTIVE|TERMINATED|ON_LEAVE, AuditLog RECORDED, Notification PENDING|SENT|READ|ARCHIVED, AuthSession LOGGED_OUT|LOGGED_IN|EXPIRED and ReadinessState READY|NOT_READY are untouched.

### Business rules (binding)

1. **Totality.** The mapping is total over `LeaveStatus` — one label per value, no default, no fallback, no `?? status`, no runtime branch. An out-of-enum value on the wire is a contract violation, not a display case (see Open questions).
2. **Exact labels.** Only the five spellings above, case-sensitively, on every surface — no synonym, abbreviation or alternative casing.
3. **Reversal-blind.** The mapping is a pure function of a single `LeaveStatus`; it must not accept, read or branch on `reversed`. A reversal-aware entry such as `APPROVED` → "Cancelled" is forbidden.
4. **Fixed composition order.** `leaveStatusLabel(displayLeaveStatus(status, reversed))` everywhere. Where reversal information exists (leave list rows, approvals queue rows) the reversal projection goes first, so a reversed request renders "Cancelled" on the leave list. Where it does not (the detail page, approvals decided rows) the stored status is labelled directly. No surface may invent reversal information it does not have.
5. **One canonical mapping.** No page, component, test fixture or other module may spell a status label literal or keep a second copy; every surface renders through the mapping.
6. **Presentation-only.** The stored `status` on `LeaveRequestView` / `LeaveRequestListItem` / `ApprovalsQueueItem` stays the raw enum; a label is never written back into a view, never sent to the API and never used as a request parameter. `?status=` keeps filtering on the stored enum.
7. **A label is never an input to behaviour.** Action availability (`getAvailableLeaveActions`), approvals queue membership and every other decision keep consuming the raw `LeaveStatus`.
8. **Pure and total.** Same `(status, reversed)` in → same label out; no I/O, no state, no mutation, no locale, timezone or `Date` dependence, no side effects. Safe to call during render.
9. **No API, wire or persistence change.** `GET /leaves/:id` stays unchanged (no `reversed` field added); the backend enum, the stored status and the filter are untouched.
10. **The detail page labels the STORED status.** A reversed request shows "Cancelled" in the leave list and "Approved" on its detail page. This divergence is accepted and must not be closed by adding reversal data to `GET /leaves/:id`, by inferring the reversal pairing from matching dates or `employeeId` (GP-008 rule 7 forbids inference), or by making the mapping reversal-aware.

### Conceptual tables

**None.** The feature introduces no persistent state: no table, column, key, index or migration. The label is derived at render time from the already-stored enum and never crosses the wire. The existing backend tables (`employees`, `leave_types`, `leave_policies`, `leave_requests`, `leave_balances`, `audit_logs`, `notifications`) are untouched and remain specified once, in the earlier features' sections — they are not re-declared here. This extends the existing "Web leave workflow — Conceptual tables: None. No new persistence in `web/`" decision rather than contradicting it.

### Repository interfaces and concrete implementations

**None**, in either application root. No database access is added (GP-001 not engaged), no state-changing operation (GP-002 not engaged), no endpoint or role gate (GP-005 not engaged), no identifier crossing a boundary (GP-007 not engaged). The web root's data-access boundary remains `IApiClient`/`ApiClient` (HTTP fetch) in `web/src/infrastructure/api/`, unchanged and not touched. The label mapping is a module-level pure function in `web-leave`, exactly like the module's existing exported `displayLeaveStatus`, `getAvailableLeaveActions` and `validateLeaveRequestInput`, none of which are `ILeaveService` methods — so `ILeaveService`/`LeaveService` gains no method and the existing backend repositories are untouched.

### Module boundaries

- **`web-leave`** (`web/src/modules/leave/`) — gains `leave.labels.ts` (the ONE home of the mapping, beside `leave.display.ts`) and `leave.labels.test.ts`, and re-exports `leaveStatusLabel` from `index.ts` alongside `displayLeaveStatus`. `displayLeaveStatus` is NOT modified: the feature composes it rather than extending it, so "ONE home for the reversal rule" stays true and the new rule gets its own single home. Pages import from the module entry point only, never from the file.
- **`web-presentation-pages`** (`web/src/presentation/pages/`) — `LeaveListPage` labels `displayLeaveStatus(request.status, request.reversed)`; `ApprovalsPage` labels BOTH render sites (the pending queue row from `displayLeaveStatus(item.status, item.reversed)` and the decided row from `displayLeaveStatus(view.status, false)`); `LeaveDetailPage` labels `request.status` directly because `GET /leaves/:id` carries no `reversed`. No page spells a label itself. The three existing page tests are updated to assert the label they now show.
- **`web-shared-types`** (`web/src/shared/types/`) — UNCHANGED. `LeaveStatus` already lives here and is already imported by more than one module; the label map is a value, not a cross-module value type, so nothing is promoted into this location and no new type is introduced anywhere.

### Dependency direction

No new module and no new edge. The pages already import from `web-leave`; the new import rides the same edge, so the three existing edges hold — `web-presentation-pages -> web-leave`, `web-presentation-pages -> web-shared-types`, `web-leave -> web-shared-types` — and the direction stays presentation -> modules -> infrastructure -> shared. `web-approvals` is untouched: `ApprovalsPage` labels the `ApprovalsQueueItem`/`LeaveRequestView` it already receives, so the approvals module needs no change and no new edge.

### Cross-cutting contracts

- **`authContract`: EMPTY.** No endpoint, no role-gated access, no identity read or enforced. The pages already sit behind the existing `RequireAuth` / `RequireApprover` guards, unchanged; the existing web auth contract (identity/role from `EmployeeProfile` via `GET /employees/me`, JWT never decoded in the browser, bearer token attached by `ApiClient`, any 401 clears the token and returns to login) is neither extended nor re-expressed.
- **`errorResponseContract`: EMPTY.** No endpoint added or changed, so no new error shape or status code. The three pages keep their existing `.catch` handling and surface `ApiError.message` verbatim (GP-006), unchanged.
- **`transactionContract`: EMPTY.** Zero writes — not even a single one — so there is no multi-step write to make atomic and no unit of work to own. The existing service-owned `IUnitOfWork.withTransaction` contract and the optional trailing `PoolClient` convention on backend repositories are unaffected and must not be extended to cover a render-time string mapping.

### Reconciliation decisions

- **Canonical accessor name: `leaveStatusLabel(status)`.** The domain slice called the lookup `labelFor`; `leaveStatusLabel` is canonical and `labelFor` is dropped, because the web leave module exports pure functions (`displayLeaveStatus`, `getAvailableLeaveActions`, `validateLeaveRequestInput`) rather than objects and the new symbol must read as a sibling of `displayLeaveStatus`.
- **Canonical map symbol: `LEAVE_STATUS_LABELS`** in `web/src/modules/leave/leave.labels.ts`. `LeaveStatusLabelMap` remains the domain-level name for that pair (map + accessor); no second constant and no second function exists.
- **Canonical file and test names:** `leave.labels.ts` and `leave.labels.test.ts`. `leave.display.ts` is neither renamed nor modified.
- **Test runner:** Vitest for the web root, matching `web/package.json` and every existing web test; Jest remains the API root's runner. Carried as an open question below because the declared stack names Jest for the whole repository.
- **Persistence slice NOT APPLICABLE by design, not by omission** — accepted verbatim from the data slice.
- **All three cross-cutting contracts EMPTY** — nothing was invented to fill them.

### Concerns surfaced (not silently resolved)

1. **The detail page breaks the "one home for the reversal rule" pattern.** `displayLeaveStatus` is applied wherever a status renders today; this feature adds a surface that renders a status WITHOUT it, because `GET /leaves/:id` carries no `reversed` and stays unchanged. The same reversed request therefore shows "Cancelled" in the leave list and "Approved" on its detail page. The feature decides this (rule 10), so it is binding rather than open — but the user-visible inconsistency is recorded, and it cannot be closed client-side: GP-008 rule 7 forbids inferring the reversal pairing, and the mapping must stay reversal-blind.
2. **The reversal-aware path is a two-surface guarantee.** Leave list rows and approvals queue rows carry `reversed`; the approvals page's decided rows do not (`LeaveRequestView` has no `reversed`), so a decided row can never render "Cancelled" via reversal.
3. **The reversed-row acceptance criterion depends on a binding-but-unimplemented owner ruling.** "`GET /leaves` returns ONE row per request; reversal rows are excluded and the original shows that it was reversed" is recorded as DECIDED AS A CHANGE 2026-11-25, not yet in the code. `LeaveRequestListItem.reversed` already exists, so the mapping works either way, but "a reversed request on the leave list shows 'Cancelled'" is only observable once that ruling lands. This feature neither implements nor blocks it.
4. **The `web-leave` boundary prose names services only.** The module's pure exported helpers are not enumerated in the existing boundary description even though `index.ts` exports them; `leaveStatusLabel` joins that existing class of exports — an extension of an under-described boundary, not a contradiction.

### Open questions

1. **What must the three pages render when the API returns a `status` outside the five declared `LeaveStatus` values?** `LEAVE_STATUS_LABELS` is a total `Record<LeaveStatus, string>`, so an unknown runtime value indexes to `undefined` and React renders an empty status cell — silently, on all three pages. The choice must be made ONCE inside `leaveStatusLabel`, because all three pages route through it; deciding it per page would be the BR-001 anti-pattern. Options: (a) no fallback — an out-of-enum value is a contract violation; (b) one shared fallback inside the mapping (e.g. the raw value) — never blank, but a second label source; (c) a single generic label such as "Unknown" — never blank, never raw, but invents a label the feature does not list; (d) validate at the API-client boundary and reject an unknown status as an error.
2. **Which test runner governs the web root?** The declared stack names Jest, but `web/package.json` installs only Vitest, every existing web test imports from 'vitest', and this document's Stack section records the owner's 2026-11-20 decision "Jest (API) / Vitest (web React + Vite SPA)". Options: (a) Vitest for the web root, Jest for the API root — **the reconciliation taken here**; (b) Jest for the web root too, which requires adding Jest config to `web/` and migrating every existing web test; (c) amend the declared stack to record the split explicitly.

### Recommended phases

- **Phase 1 — The label mapping in `web-leave`.** Add `leave.labels.ts` owning `LEAVE_STATUS_LABELS` and the pure exported `leaveStatusLabel(status)`, re-export it from the module's `index.ts` beside `displayLeaveStatus`, and add `leave.labels.test.ts` (Vitest, matching its siblings) covering all five values plus the reversed case. No page is touched, so the phase is independently green and is the dependency of Phases 2 and 3. 3 files.
- **Phase 2 — Render the label on the two reversal-aware surfaces.** `LeaveListPage` and `ApprovalsPage` (both its pending queue row and its decided row) import `leaveStatusLabel` from the module entry point and wrap the existing `displayLeaveStatus` call, spelling no label inline; `LeaveListPage.test.tsx` and `ApprovalsPage.test.tsx` assert the label each now shows, including the reversed leave-list row showing "Cancelled". 4 files.
- **Phase 3 — Render the label on the leave detail page.** `LeaveDetailPage` labels the stored status (`GET /leaves/:id` carries no `reversed`), and `LeaveDetailPage.test.tsx` asserts the label rather than the raw enum. 2 files.

Phases 2 and 3 are split from a single 6-file phase to respect `planner.maxFilesPerPhase = 5` in `HARNESS.json`. No backend phase, no migration, no schema change.

### Feature history

This feature's original architecture block, verbatim: `.gestalt/949a8881-8644-47f7-a1f9-ce0eae2dc9c7/architecture/history.md`

<!-- gestalt:architecture feature=949a8881-8644-47f7-a1f9-ce0eae2dc9c7 END -->