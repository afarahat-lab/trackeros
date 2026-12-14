## Human-readable leave status labels (m1214 #15) — Architecture update

_Web-presentation only. The domain gains one mapping and one derived value object; persistence, API surface, stored status, the `?status=` filter and every module boundary are unchanged. No new module is created and no dependency edge is added: the feature extends the existing `displayLeaveStatus` "ONE home" pattern inside `web-leave` and rides the edges the pages already have._

### Module dependency map

**Zero new edges.** The label reaches every render site through the module index of `web-leave`, over the existing presentation → modules → shared direction. The edges this feature's surfaces occupy (already in the union map):

- web-presentation-pages -> web-leave, web-approvals, web-shared-types
- web-leave -> web-shared-types

`web-shared-types` remains a sink: it supplies `LeaveStatus` (the label map's key type) and the two read projections, and imports nothing back. `web-approvals` supplies the queue and decided rows `ApprovalsPage` renders and owns no label logic, so it is untouched by this feature.

### Domain entities

Two additions, both pure value objects with no identity and no persistence:

- **LeaveStatusLabel** (NEW) — the one canonical mapping from a `LeaveStatus` value to its human-readable label: DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. Declared as `Record<LeaveStatus, string>` so totality is structural: a sixth enum member is a compile error until labelled — no fallback label, no default case, no call-site substitution. It is declared beside `displayLeaveStatus` in `web/src/modules/leave/leave.display.ts` and exported through the `web-leave` module index, the same barrel every other cross-surface helper uses. Labels are literal English display strings (no i18n mechanism exists) and are presentation-only: they never cross the HTTP boundary in either direction and never re-enter the domain as data.
- **LeaveStatusDisplay** (NEW) — `{ displayedStatus, label }`: the rendered status of one row. It is produced per render by composing the projections in a fixed order — `displayLeaveStatus` FIRST (reversed → CANCELLED), then the label mapping on its result. No third exported function is introduced; each page produces it inline as `formatLeaveStatusLabel(displayLeaveStatus(status, reversed))`. It is never persisted, never carried on any API response, never written back into a projection, and never fed to the `?status=` filter.

Three existing entities are named only because the labels name their states — none changes shape:

- **LeaveRequest** — the source of truth. The lifecycle stays DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED, with APPROVED terminal and immutable (GP-008) and a reversal row born CANCELLED and inert. The mapping is a read-only projection OVER these five states; it never mutates a status and never adds a sixth one.
- **LeaveRequestListItem** — the list projection. Its `reversed` flag is the reversal information `LeaveListPage` labels through, which is what makes a reversed original show 'Cancelled' on the list. No field added, renamed or dropped.
- **LeaveRequestView** — the single-read projection, also the shape of the approvals page's decided rows. It carries no reversal flag (`reversesRequestId` is null on an original row even when that row has been reversed, so it is not display reversal data), and `GET /leaves/:id` stays unchanged — so `LeaveDetailPage` labels the STORED status. `ApprovalsQueueItem` likewise carries `reversed` and is unchanged.

### Lifecycle states

**None introduced.** The only lifecycle in play remains LeaveRequest's DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED, exactly as recorded elsewhere in this document; the label mapping is a projection over those five states, never a sixth state or a state machine.

### Business rules (binding)

1. **Totality with exact strings.** One label per `LeaveStatus` value, the five pairs verbatim, `Record`-enforced exhaustiveness. No unlabelled status can render and no surface may spell a label of its own.
2. **Composition order.** Labelling composes AFTER the reversal projection, everywhere: `formatLeaveStatusLabel(displayLeaveStatus(status, reversed))`. A reversed request renders 'Cancelled' regardless of stored status; no surface may label the raw stored status while it holds reversal data, invert the order, or label an intermediate value twice.
3. **Single definition point.** The mapping lives only beside `displayLeaveStatus` in `leave.display.ts`, exported via the module index — the same one-home discipline that already governs the reversal projection. A second label table anywhere in `web/src` is a violation.
4. **Presentation-only.** Labels are never persisted, compared, or written back; every API response, the stored status and `GET /leaves/:id` are unchanged; no label-shaped field is added to any projection or DTO. The derivation runs strictly wire-value → displayed status → label at render time.
5. **Per-surface reversal data.** `LeaveListPage` and both `ApprovalsPage` row kinds apply the `reversed` flag they carry; `LeaveDetailPage` has none and labels the STORED status. The accepted, deliberate consequence: the original row of a reversed request shows 'Cancelled' on the list and approvals surfaces but 'Approved' on the detail page. This is decided for this feature — closing it later means adding reversal information to the single-read projection, a different feature — and client-side inference of reversal (dates, id matching) remains forbidden by GP-008 wire honesty.

### Conceptual tables

**None.** No table is created, altered or redefined; `leave_requests`, `leave_balances`, `audit_logs`, `notifications`, `employees`, `leave_types`, `leave_policies` remain defined once in their existing specs. The code agent generates no migration. The data slice is empty by design, matching the precedent of every prior web-only feature in this document.

### Repository interfaces and implementations

**None in `web/`.** Transport stays `IApiClient`/`ApiClient`. The feature's service surface is the web-leave module's exported display functions, per the project's exported-functions convention for a surface that is not an interface: `displayLeaveStatus(status, reversed)` (existing, unchanged) and `formatLeaveStatusLabel(status)` (new, total over `LeaveStatus`, backed by the single `LEAVE_STATUS_LABELS` map). No method is added to `ILeaveService`, `IApprovalsService` or `IEmployeeService`; `leave.actions`, `leave.validation` and `IBalanceService` are untouched.

### Module boundaries

- **web-leave** (`web/src/modules/leave/`) — owns the display rule. `leave.display.ts` gains `LEAVE_STATUS_LABELS` + `formatLeaveStatusLabel` beside `displayLeaveStatus`; `index.ts` exports `formatLeaveStatusLabel`, the only way pages reach the mapping. The map is behavior-bearing (a total display projection), so it stays in its owning module and is NOT promoted to `web-shared-types`. Display unit tests extend `leave.service.test.ts`, where the `displayLeaveStatus` tests already live: all five labels plus the reversed composition (`label(displayLeaveStatus(APPROVED, true))` === 'Cancelled'), runnable without React or network.
- **web-presentation-pages** (`web/src/presentation/pages/`) — owns the three pages and their tests. `LeaveListPage` renders each row's composed display status (a reversed row shows 'Cancelled'); `ApprovalsPage` renders the label on queue rows (composed with the item's `reversed` flag) and decided rows (stored status); `LeaveDetailPage` labels the STORED status. Every page imports through the module index and spells no label itself. `DashboardPage`, `RequestLeavePage`, `LoginPage` and the guards/components are unchanged.
- **web-shared-types** (`web/src/shared/types/`) — unchanged; owns the key type and the projections.
- **web-approvals** (`web/src/modules/approvals/`) — unchanged; owns no label logic.

Stack compliance: TypeScript throughout, web tests stay Vitest (`leave.service.test.ts` and the existing `*.test.tsx` files); no Fastify, PostgreSQL, Knex or backend module is touched.

### Cross-cutting contracts

- **authContract: EMPTY.** No endpoint, route guard or identity surface is added or changed; the pages keep their existing `RequireAuth`/`RequireApprover` wrapping, and rendering a label is post-authorization presentation (GP-005 not engaged).
- **errorResponseContract: EMPTY.** No API surface; pages keep surfacing existing `ApiError` messages verbatim.
- **transactionContract: EMPTY.** Zero writes — a label render is not a state-changing operation (GP-002 not engaged); there is no unit of work to own.

### Ownership and naming decisions

- Canonical conceptual name: **`LeaveStatusLabel`** (domain value object); canonical code symbols: **`LEAVE_STATUS_LABELS`** + **`formatLeaveStatusLabel(status)`** (application slice). One mapping, two layers, no third name — no competing symbol (e.g. `statusLabel`) may appear in any page, test or doc.
- **`LeaveStatusDisplay`** is realized by the inline per-render composition; no third exported function.
- The detail-page asymmetry is DECIDED, not open (binding rule 5).

### Recommended phases

- **Phase 1 — Label map in `web-leave`; leave list renders labels** (5 files): `leave.display.ts`, `leave/index.ts`, `leave.service.test.ts`, `LeaveListPage.tsx`, `LeaveListPage.test.tsx`. Innermost first: the mapping + index export + display unit tests, then the list page and its test updated to assert the label text ('Cancelled' for a reversed row, per-status labels otherwise).
- **Phase 2 — Approvals page and leave detail page render labels** (4 files): `ApprovalsPage.tsx`, `ApprovalsPage.test.tsx`, `LeaveDetailPage.tsx`, `LeaveDetailPage.test.tsx`. Depends on Phase 1's index export. The bound that forces this split is the stated 5-files-per-phase limit (`HARNESS.json` `planner.maxFilesPerPhase = 5`): the feature touches 9 files, so the remaining 4 page files cannot fit one phase.

Done-when mapping: the three page tests assert the label text; the leave list shows 'Cancelled' for a reversed row; the display unit test covers all five values plus the reversed composition.

### Open questions

**None.** All three specialist slices recorded zero. The one candidate asymmetry (detail page labels the STORED status) is decided by the feature contract and recorded as binding rule 5, not carried as a question.