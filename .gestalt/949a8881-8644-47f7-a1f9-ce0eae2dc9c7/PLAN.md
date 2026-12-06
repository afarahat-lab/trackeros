{
  "phases": [
    {
      "index": 0,
      "title": "Phase 1 — The label mapping in web-leave",
      "scope": "Create the ONE canonical home of the leave-status label mapping inside the `web-leave` module, at the exact path the architecture declares for that module (`web/src/modules/leave/`). Do NOT create any file outside `web/src/modules/leave/`.\n\nFiles (approximately 3):\n1. CREATE `web/src/modules/leave/leave.labels.ts` — the label mapping, beside the existing `displayLeaveStatus`. It must export exactly two symbols, with these exact names:\n   - `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` — a TOTAL record with exactly five entries: `DRAFT -> 'Draft'`, `SUBMITTED -> 'Submitted'`, `APPROVED -> 'Approved'`, `REJECTED -> 'Rejected'`, `CANCELLED -> 'Cancelled'`. Key it by the enum members (`[LeaveStatus.DRAFT]: 'Draft'`, …), not by string literals.\n   - `leaveStatusLabel(status: LeaveStatus): string` — the total lookup and the ONLY way any surface obtains a label. It reads `LEAVE_STATUS_LABELS[status]` and returns it. It is a pure function of one `LeaveStatus`: no reversal awareness, no `reversed` parameter, no I/O, no mutation, no persistence, no wire representation.\n   Import `LeaveStatus` from the EXACT path the existing sibling uses: `import { LeaveStatus } from '../../shared/types/index';` (same import line as `web/src/modules/leave/leave.display.ts`). Do NOT add a new type, interface, DTO or enum — this feature adds NO new type, and nothing is promoted into `web/src/shared/types/`.\n   BINDING (owner ruling 2026-12-06, Q1): the map is exhaustive over the status type, so a missing label is a COMPILE ERROR. Do NOT add a runtime fallback, a `??` default, a `default:` branch, a try/catch, or a \"display the stored value unchanged\" branch — the totality of `Record<LeaveStatus, string>` is the whole mechanism. Do NOT widen the parameter type to `string`.\n2. CREATE `web/src/modules/leave/leave.labels.test.ts` — unit test written for VITEST (BINDING, owner ruling 2026-12-06, Q2: Vitest governs the web root; Jest governs the API; HARNESS.json is stale). Match the existing siblings in this module exactly: `import { describe, expect, it } from 'vitest';` (see `web/src/modules/leave/leave.actions.test.ts`). Cover:\n   - all five `LeaveStatus` values map to their exact label (`DRAFT`->'Draft', `SUBMITTED`->'Submitted', `APPROVED`->'Approved', `REJECTED`->'Rejected', `CANCELLED`->'Cancelled');\n   - the reversed case: for EVERY `LeaveStatus` value, `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'` (import `displayLeaveStatus` from `./leave.display`);\n   - the non-reversed case: `leaveStatusLabel(displayLeaveStatus(status, false))` equals that status's own label.\n3. MODIFY `web/src/modules/leave/index.ts` — add `export { leaveStatusLabel } from './leave.labels';` beside the existing `export { displayLeaveStatus } from './leave.display';`. This is the module's public entry point; pages import ONLY from here. Do not remove or rename any existing export.\n\nDo NOT touch `web/src/modules/leave/leave.display.ts` (UNCHANGED — it is applied FIRST, and its result is what gets labelled), and do NOT touch any page, any test under `web/src/presentation/`, or any backend file under `src/`. No page is touched, so this phase is independently green and is the dependency of Phases 2 and 3.\n\nAcceptance:\n- `web/src/modules/leave/leave.labels.ts` exports `LEAVE_STATUS_LABELS` (total `Record<LeaveStatus, string>`, five entries) and `leaveStatusLabel(status: LeaveStatus): string`, importing `LeaveStatus` from `../../shared/types/index`.\n- `web/src/modules/leave/index.ts` re-exports `leaveStatusLabel` alongside `displayLeaveStatus`.\n- `web/src/modules/leave/leave.labels.test.ts` is a Vitest test covering all five values plus the reversed case for every status.\n- `cd web && npx vitest run` passes; `cd web && npx tsc --noEmit` passes (a sixth `LeaveStatus` value with no label must fail the build).\n- No file outside `web/src/modules/leave/` is created or modified.",
      "dependencies": [],
      "architecture": "Module `web-leave` (`web/src/modules/leave/`) owns `leave.labels.ts` (`LEAVE_STATUS_LABELS`, `leaveStatusLabel`), `leave.labels.test.ts`, and `index.ts` (re-exports `leaveStatusLabel` alongside `displayLeaveStatus`). `leave.display.ts` (`displayLeaveStatus`) is UNCHANGED and is applied FIRST; its result is what gets labelled. Module `web-shared-types` (`web/src/shared/types/`) owns the `LeaveStatus` enum — UNCHANGED; the label map is keyed by it and imported from there. This feature adds NO new type: the label map is a value owned by `web-leave`, not a cross-module value type, so nothing is promoted into `web/src/shared/types/`. Domain entities: `LeaveStatusLabel` (`status: LeaveStatus`, `label: string`) and `LeaveStatusLabelMap` (`LEAVE_STATUS_LABELS: Record<LeaveStatus, string>`, `leaveStatusLabel(status: LeaveStatus): string`). Dependency edge: `web-leave -> web-shared-types` (already declared).",
      "acceptance": [
        "`web/src/modules/leave/leave.labels.ts` exists and exports `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` with exactly the five entries DRAFT->'Draft', SUBMITTED->'Submitted', APPROVED->'Approved', REJECTED->'Rejected', CANCELLED->'Cancelled'",
        "`leaveStatusLabel(status: LeaveStatus): string` is exported from `leave.labels.ts` and is the only label lookup; it has no fallback/default branch and no `reversed` parameter",
        "`LeaveStatus` is imported from `../../shared/types/index`; no new type, interface, DTO or enum is introduced anywhere",
        "`web/src/modules/leave/index.ts` re-exports `leaveStatusLabel` alongside the existing `displayLeaveStatus` export",
        "`web/src/modules/leave/leave.labels.test.ts` is a Vitest test asserting all five labels and `leaveStatusLabel(displayLeaveStatus(status, true)) === 'Cancelled'` for every status",
        "`web/src/modules/leave/leave.display.ts` is byte-identical to before this phase",
        "`cd web && npx vitest run` and `cd web && npx tsc --noEmit` both pass"
      ],
      "reads_files": [
        "web/src/modules/leave/leave.display.ts",
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.actions.test.ts",
        "web/src/shared/types/index.ts",
        "web/package.json"
      ],
      "writes_files": [
        "web/src/modules/leave/leave.labels.ts",
        "web/src/modules/leave/leave.labels.test.ts",
        "web/src/modules/leave/index.ts"
      ]
    },
    {
      "index": 1,
      "title": "Phase 2 — Render the label on the leave list and the approvals page",
      "scope": "Consume the Phase 1 export in the two reversal-aware surfaces. This phase depends on `web/src/modules/leave/leave.labels.ts` and `web/src/modules/leave/index.ts` from Phase 1 — read them before generating any code that references `leaveStatusLabel`, and import it from the module's public entry point `../../modules/leave/index` (never from `leave.labels.ts` directly). `displayLeaveStatus` is UNCHANGED and is applied FIRST; its result is what gets labelled. Every file in this phase lives under the exact directory the architecture declares for the `web-presentation-pages` module: `web/src/presentation/pages/`.\n\nFiles (approximately 4):\n1. MODIFY `web/src/presentation/pages/LeaveListPage.tsx` — in the row render, replace `{displayLeaveStatus(request.status, request.reversed)}` with `{leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))}`. Add `leaveStatusLabel` to the existing import from `../../modules/leave/index`. The page spells NO label itself (no `'Cancelled'` literal, no local map, no switch) — it renders a status only through the mapping. `request.status` stays the STORED status (GP-008); nothing is written back.\n2. MODIFY `web/src/presentation/pages/LeaveListPage.test.tsx` — update the existing assertions from the raw enum value to the label the page now shows: the reversed row asserts `'Cancelled'` (and NOT `'APPROVED'`), the non-reversed `REJECTED` row asserts `'Rejected'`, the in-place-cancelled row asserts `'Cancelled'`. Keep the existing structure (Vitest + `@testing-library/react`, `buildListItem` fixtures) and keep the \"renders a reversed request exactly once\" case. Do not assert any raw `LeaveStatus` enum value as rendered text.\n3. MODIFY `web/src/presentation/pages/ApprovalsPage.tsx` — label BOTH render sites, importing `leaveStatusLabel` from `../../modules/leave/index`:\n   - the decided row: `<td>{leaveStatusLabel(displayLeaveStatus(view.status, false))}</td>` — `reversed` is `false` here because the decided row carries no reversal information;\n   - the pending queue row: `{leaveStatusLabel(displayLeaveStatus(item.status, item.reversed))}`.\n   The page spells no label itself.\n4. MODIFY `web/src/presentation/pages/ApprovalsPage.test.tsx` — update the existing assertions from the raw enum value to the label: the reversed pending row asserts `'Cancelled'` (and NOT `'SUBMITTED'`), the approve case asserts `'Approved'`, the reject case asserts `'Rejected'`. Keep the existing Vitest + `@testing-library/react` structure and fixtures.\n\nDo NOT touch `web/src/presentation/pages/LeaveDetailPage.tsx` or `LeaveDetailPage.test.tsx` (Phase 3), and do NOT touch `web/src/modules/leave/leave.display.ts`, `web/src/shared/types/index.ts`, or any backend file under `src/`. No API response, no stored status and no `?status=` filter changes.\n\nAcceptance:\n- `LeaveListPage.tsx` renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`; `ApprovalsPage.tsx` labels both its pending queue row and its decided row.\n- Both pages import `leaveStatusLabel` from `../../modules/leave/index` and spell no label literal themselves.\n- `LeaveListPage.test.tsx` and `ApprovalsPage.test.tsx` assert the labels now shown, including a reversed leave-list row showing 'Cancelled'.\n- `cd web && npx vitest run` passes; `cd web && npx tsc --noEmit` passes.\n- No file outside `web/src/presentation/pages/` is created or modified.",
      "dependencies": [
        "Phase 1 — The label mapping in web-leave"
      ],
      "architecture": "Module `web-presentation-pages` (`web/src/presentation/pages/`) owns `LeaveListPage.tsx` (renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))`; spells no label itself), `ApprovalsPage.tsx` (BOTH render sites labelled: the pending queue row `displayLeaveStatus(item.status, item.reversed)` and the decided row `displayLeaveStatus(view.status, false)`), and their tests `LeaveListPage.test.tsx` / `ApprovalsPage.test.tsx` (existing assertions updated from the raw enum value to the label). Dependency edges already declared: `web-presentation-pages -> web-leave` and `web-presentation-pages -> web-shared-types`. Domain entity `LeaveStatusDisplay`: `storedStatus` (the row's own status exactly as the API returned it — GP-008: never rewritten by the reversal projection), `reversed` (read-only projection input; `false` on every surface with no reversal information), `displayedStatus` = `displayLeaveStatus(storedStatus, reversed)` applied FIRST, `label` = `leaveStatusLabel(displayedStatus)` applied SECOND. The label mapping itself is reversal-blind.",
      "acceptance": [
        "`LeaveListPage.tsx` renders `leaveStatusLabel(displayLeaveStatus(request.status, request.reversed))` and spells no label literal itself",
        "`ApprovalsPage.tsx` labels BOTH render sites: the pending queue row via `displayLeaveStatus(item.status, item.reversed)` and the decided row via `displayLeaveStatus(view.status, false)`",
        "Both pages import `leaveStatusLabel` from `../../modules/leave/index` (the module's public entry point), never from `leave.labels.ts` directly",
        "`LeaveListPage.test.tsx` asserts the label each row now shows, including a reversed row showing 'Cancelled' and a non-reversed row showing its own label",
        "`ApprovalsPage.test.tsx` asserts the label for the pending row (including a reversed pending row showing 'Cancelled') and for the decided row after approve/reject",
        "No raw `LeaveStatus` enum value is asserted as rendered text in either test file",
        "`cd web && npx vitest run` and `cd web && npx tsc --noEmit` both pass"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.labels.ts",
        "web/src/modules/leave/leave.display.ts",
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx",
        "web/src/shared/types/index.ts"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveListPage.tsx",
        "web/src/presentation/pages/LeaveListPage.test.tsx",
        "web/src/presentation/pages/ApprovalsPage.tsx",
        "web/src/presentation/pages/ApprovalsPage.test.tsx"
      ]
    },
    {
      "index": 2,
      "title": "Phase 3 — Render the label on the leave detail page",
      "scope": "Consume the Phase 1 export on the reversal-blind surface. This phase depends on `web/src/modules/leave/leave.labels.ts` and `web/src/modules/leave/index.ts` from Phase 1 — read them before generating any code that references `leaveStatusLabel`, and import it from the module's public entry point `../../modules/leave/index` (never from `leave.labels.ts` directly). Every file in this phase lives under the exact directory the architecture declares for the `web-presentation-pages` module: `web/src/presentation/pages/`.\n\nFiles (approximately 2):\n1. MODIFY `web/src/presentation/pages/LeaveDetailPage.tsx` — replace `<p>Status: {request.status}</p>` with `<p>Status: {leaveStatusLabel(request.status)}</p>`. Add `leaveStatusLabel` to the existing import from `../../modules/leave/index` (which already imports `getAvailableLeaveActions`). The page labels the STORED status: `GET /leaves/:id` carries no `reversed` and stays unchanged, so the page must NOT invent reversal information — no `reversed` argument, no `displayLeaveStatus` call, no local label map, no `'Cancelled'` literal. `request.status` is passed to `getAvailableLeaveActions` unchanged (action availability is a pure function of the stored status, role and ownership — do not label it there).\n2. MODIFY `web/src/presentation/pages/LeaveDetailPage.test.tsx` — update the existing assertions from the raw enum value to the label the page now shows. In particular the \"updates the displayed status after a successful action without reloading\" case must assert `Status: Submitted` (the label) rather than `Status: SUBMITTED`. Keep the existing Vitest + `@testing-library/react` structure, the `AuthProvider`/`MemoryRouter` render helper and the `buildView`/`buildProfile` fixtures. Do not assert any raw `LeaveStatus` enum value as rendered text.\n\nDo NOT touch `web/src/presentation/pages/LeaveListPage.tsx`, `ApprovalsPage.tsx` or their tests (Phase 2), and do NOT touch `web/src/modules/leave/leave.display.ts`, `web/src/shared/types/index.ts`, the API client, or any backend file under `src/`. The detail endpoint is unchanged.\n\nAcceptance:\n- `LeaveDetailPage.tsx` renders `leaveStatusLabel(request.status)` and spells no label literal itself.\n- `LeaveDetailPage.test.tsx` asserts the label rather than the raw enum.\n- `cd web && npx vitest run` passes; `cd web && npx tsc --noEmit` passes.\n- No file outside `web/src/presentation/pages/` is created or modified.",
      "dependencies": [
        "Phase 1 — The label mapping in web-leave"
      ],
      "architecture": "Module `web-presentation-pages` (`web/src/presentation/pages/`) owns `LeaveDetailPage.tsx` (renders `leaveStatusLabel(request.status)`; `GET /leaves/:id` carries no `reversed`, so the stored status is labelled) and `LeaveDetailPage.test.tsx` (existing assertions updated from the raw enum value to the label). Dependency edges already declared: `web-presentation-pages -> web-leave` and `web-presentation-pages -> web-shared-types`. Domain entity `LeaveStatusDisplay`: `storedStatus` (the row's own status exactly as the API returned it — GP-008: never rewritten by the reversal projection), `reversed` (read-only projection input; `false` on every surface that has no reversal information — the leave detail page is one of them), `displayedStatus` = `displayLeaveStatus(storedStatus, reversed)` applied FIRST, `label` = `leaveStatusLabel(displayedStatus)` applied SECOND. A reversed request therefore shows 'Cancelled' in the leave list and 'Approved' on its detail page; that divergence is accepted and must not be closed by adding reversal data to the endpoint or by making the mapping reversal-aware.",
      "acceptance": [
        "`LeaveDetailPage.tsx` renders `leaveStatusLabel(request.status)` — the STORED status — and spells no label literal itself",
        "`LeaveDetailPage.tsx` imports `leaveStatusLabel` from `../../modules/leave/index` (the module's public entry point), never from `leave.labels.ts` directly",
        "`LeaveDetailPage.tsx` does NOT read, invent or default any `reversed` value, and `GET /leaves/:id` is unchanged",
        "`LeaveDetailPage.test.tsx` asserts the label rather than the raw enum (e.g. `Status: Submitted` after a successful submit, and the label for the initially rendered status)",
        "No raw `LeaveStatus` enum value is asserted as rendered text in the test file",
        "`cd web && npx vitest run` and `cd web && npx tsc --noEmit` both pass"
      ],
      "reads_files": [
        "web/src/modules/leave/index.ts",
        "web/src/modules/leave/leave.labels.ts",
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx",
        "web/src/shared/types/index.ts"
      ],
      "writes_files": [
        "web/src/presentation/pages/LeaveDetailPage.tsx",
        "web/src/presentation/pages/LeaveDetailPage.test.tsx"
      ]
    }
  ]
}