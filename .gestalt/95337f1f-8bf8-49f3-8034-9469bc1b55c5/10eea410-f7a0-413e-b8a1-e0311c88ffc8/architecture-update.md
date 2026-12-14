## Human-readable leave-status labels (m1214 #20) — reconciled architecture update

_These sections join the canonical headings of `docs/ARCHITECTURE.md`. The feature is a web-presentation change only: no backend file, endpoint, migration, or stored value is touched. Stack compliance verified across all three specialist slices — TypeScript, React (Vite SPA) under the `web/src` application root, Vitest for the web tests; no Fastify or PostgreSQL surface is engaged._

### Domain entities

The feature introduces exactly one new concept, **LeaveStatusLabel**: a static presentation vocabulary — no identity, not persisted, no lifecycle — holding the human-readable wording of every `LeaveStatus` value. Its canonical public surface is the function `leaveStatusLabel(status: LeaveStatus): string`, backed by an exhaustive `Record<LeaveStatus, string>` declared in `web/src/modules/leave/leave.display.ts` beside `displayLeaveStatus` and re-exported through `web/src/modules/leave/index.ts`. Because the mapping is typed as a total record over the enum, adding a `LeaveStatus` member without a label is a compile error rather than a runtime gap; no call site may keep a private or partial copy, and there is no runtime fallback — a `?? status` default would only mask a missing entry by rendering the raw enum this feature exists to replace.

Four existing entities are consumed unchanged and re-listed here so the binding is explicit:

- **LeaveStatus** (`web/src/shared/types/index.ts`) — the stored enum DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED. It is the domain of the mapping and is never extended, renamed, or re-encoded.
- **LeaveRequestListItem** — the `GET /leaves` list-row projection. Its stored `status` and its `reversed` flag are the two inputs to the render pipeline on `LeaveListPage`; `reversed` is the only reversal signal the row carries and is never written back into `status`.
- **LeaveRequestView** — the `GET /leaves/:id` single-read projection, also what `ApprovalsPage` renders in its decided rows. It carries no `reversed` field and stays unchanged, so its status is labelled as stored. Its `reversesRequestId` marks rows that ARE reversals, not rows that WERE reversed, and must never be repurposed as a reversal flag.
- **ApprovalsQueueItem** — the derived read-model of a request awaiting decision; its `status`/`reversed` pair goes through the same display-then-label pipeline as the leave list's.

### Lifecycle states

**None introduced.** `LeaveStatusLabel` is static vocabulary with no lifecycle. States the feature touches, all unchanged: `LeaveRequest`/`LeaveStatus` DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED (transitions submit / approve / reject / cancelInPlace / reverseApproved remain backend-owned); `ApprovalsQueueItem` AWAITING_DECISION → RESOLVED; the three read-only projections carry no lifecycle.

### Binding business rules

1. **Totality** — one fixed label per member, exactly: DRAFT → "Draft", SUBMITTED → "Submitted", APPROVED → "Approved", REJECTED → "Rejected", CANCELLED → "Cancelled", compile-enforced by the exhaustive record, no fallback.
2. **Single home** — the mapping lives in one place, `leave.display.ts` beside `displayLeaveStatus`, reaching consumers only through the `web-leave` module index. No page spells a label: no literal, no inline ternary, no second map anywhere.
3. **Composition order** — the display rule applies first and its result is what gets labelled: `leaveStatusLabel(displayLeaveStatus(storedStatus, reversed))`. A reversed request therefore renders "Cancelled". No page labels the raw stored status where a reversal projection applies, and no page projects after labelling. Surfaces without reversal input pass `false`. The pipeline is a pure render-time projection of `(status, reversed)`: it mutates nothing and is total over every enum value and either boolean.
4. **Presentation-only** — the stored status, every API response, and the `?status=` filter (which filters on the stored enum) are unchanged. No label is ever persisted, sent to the API, or used as a filter value; a label is never a status (GP-008 wire honesty).
5. **Surfaces without reversal data label the stored status** — `LeaveDetailPage` renders `leaveStatusLabel(request.status)` with no projection, because `GET /leaves/:id` does not carry `reversed` and stays unchanged. The resulting asymmetry is deliberate, not a bug: an original row reversed after approval shows "Approved" on the detail page and "Cancelled" on the leave list. Closing it would require a wire change, explicitly out of scope.

i18n is out of scope — the five labels are fixed English literals per the feature.

### Conceptual table specifications

**None.** No table, column, index, or migration. The seven existing tables (employees, leave_types, leave_policies, leave_requests, leave_balances, audit_logs, notifications) remain defined exactly once in the earlier features' specs — notably `leave_requests`, whose `status` column keeps storing the raw enum and whose `status` / `(employee_id, status)` indexes keep serving the unchanged `?status=` filter. A `leave_status_labels` lookup table was considered and rejected: it would contradict the feature's own one-place contract and add a database read to a pure client-side render path. Labels are presentation constants, not domain state.

### Repository interfaces and implementations

**None.** The web build's data-access boundary stays `IApiClient`/`ApiClient` over HTTP; the backend `Pg*` repositories are unreferenced and unchanged. No API response changes, so no wire field is added. The feature's public surface is one new exported function — the same exported-function pattern the web root already uses for pure helpers (`displayLeaveStatus`, `getAvailableLeaveActions`, `validateLeaveRequestInput`); no service interface (`ILeaveService`, `IApprovalsService`, `IBalanceService`, `IEmployeeService`) gains a method.

### Module boundaries

Three existing web modules; no new module directory. Dependencies flow inward: presentation → modules → infrastructure → shared.

- **web-shared-types** (`web/src/shared/types/`) — owns `LeaveStatus`, `LeaveRequestView`, `LeaveRequestListItem`. Nothing is added here: the labels are a mapping, not a type, so no new shared type is introduced and nothing is scattered.
- **web-leave** (`web/src/modules/leave/`) — owns `leave.display.ts` (`displayLeaveStatus` unchanged plus the new `leaveStatusLabel`), the module `index.ts` that exports it, and the new `leave.display.test.ts` covering all five values plus the reversed case. `leave.service.ts`, `leave.actions.ts`, `leave.validation.ts` and `balance.service.ts` are untouched.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` renders the composed projection so a reversed row shows "Cancelled"; `ApprovalsPage` labels its queue rows through the same composition and its decided rows from the view's own stored status; `LeaveDetailPage` labels the stored status. Every status reaches the DOM only through the `web-leave` label map.

### Module dependency map impact

**No new edges.** The pages already import through `web-leave`'s index and `web-leave` already imports `web-shared-types` — verified against the code (`LeaveListPage.tsx`, `ApprovalsPage.tsx` and `LeaveDetailPage.tsx` all import from `../../modules/leave/index`; `leave.display.ts` imports from `../../shared/types/index`). The existing edges this feature rides on:

- web-presentation-pages -> web-leave
- web-presentation-pages -> web-shared-types
- web-leave -> web-shared-types

The full union map in the canonical document is unchanged, including every backend module of the `src` root and every `web-` module of the `web/src` root.

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint and no role gate is added or changed; the pages keep their existing `RequireAuth`/`RequireApprover` wrappers untouched.
- **errorResponseContract: EMPTY.** No request-handling surface is added or changed; pages keep their existing error rendering (`role="alert"` with the ApiError message).
- **transactionContract: EMPTY.** The feature performs zero writes — not even a single-write path — so there is no unit of work to own. The existing `IUnitOfWork` contract is unaffected.

### Phase recommendations

Two phases, forced solely by the stated 5-files-per-phase cap (HARNESS.json `planner.maxFilesPerPhase`) — the feature touches 9 files, so no single phase can hold it.

**Phase 1 — Label map in web-leave beside displayLeaveStatus, rendered by LeaveListPage** (5 files). Dependencies flow inward, so the inner module lands first: `leaveStatusLabel` is added to `leave.display.ts` beside `displayLeaveStatus`, exported through `web-leave`'s index, and unit-tested total over all five `LeaveStatus` values plus the reversed case in the new `leave.display.test.ts`. `LeaveListPage.tsx` and `LeaveListPage.test.tsx` land in the same phase so the reversed-row-shows-"Cancelled" requirement is proven end-to-end against the real export.

**Phase 2 — ApprovalsPage (queue and decided rows) and LeaveDetailPage render the label** (4 files). Depends only on Phase 1's export through the existing `web-presentation-pages -> web-leave` edge; no new dependency edges. `ApprovalsPage.tsx` labels both its queue rows and its decided rows; `LeaveDetailPage.tsx` labels the stored status. Each page's existing test is updated to assert the label it now shows. The bound forcing this second phase is the 5-files-per-phase cap: the six remaining presentation files (three pages + three tests) exceed it.

### Open questions

**None.** All three specialist slices recorded zero open questions and reconciliation added none. The one surfaced concern — the detail page showing "Approved" for an original row reversed after approval while the leave list shows "Cancelled" for the same request — is decided by the feature spec and recorded as binding rule 5 above, not open.

### Naming decisions

- Canonical export: `leaveStatusLabel(status: LeaveStatus): string`, pinned identically by the domain and application slices; the entity concept is `LeaveStatusLabel`, and the backing record stays module-private to `leave.display.ts`.
- Test-file placement resolved: the domain slice proposed appending beside the existing `displayLeaveStatus` block in `leave.service.test.ts`; the application slice proposed a new file. Canonical is the new `leave.display.test.ts`, matching the module's established `<unit>.test.ts` convention (`leave.actions.test.ts` beside `leave.actions.ts`); the existing `displayLeaveStatus` block in `leave.service.test.ts` stays untouched.
- No other renames: `LeaveStatus`, `LeaveRequestListItem`, `LeaveRequestView`, `ApprovalsQueueItem`, `displayLeaveStatus` and all module names are consumed as-is.