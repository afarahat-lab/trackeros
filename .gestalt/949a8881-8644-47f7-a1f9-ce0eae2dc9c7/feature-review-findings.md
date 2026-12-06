# Feature review findings

Findings from the FEATURE-level review — one pass over everything this feature built, scoped to its diff against the default branch. Per-phase gate findings live in each phase's `.gestalt/<correlation id>/` folder.

**1 open · 1 fixed** after 3 attempts.

A finding is `fixed` when it stopped being reported AND its file changed — something was done about it. It is `superseded` when it stopped being reported and its file did NOT change: the rule that produced it changed, not the code. Findings are never removed from this file — one that lists only what is currently broken cannot show you that anything got better, and one that calls both of those "fixed" cannot show you which.

| status | rule | location | first seen | resolved | finding |
|---|---|---|---|---|---|
| 🔴 open | `symbol-ownership` | `web/src/modules/leave/index.ts:10` | attempt 2 | — | [symbol-ownership] The web-leave module's public entry point re-exports `ApiError`, a symbol owned by web-infrastructure-api (`web/src/infrastructure/api/api-error.ts`, re-exported by `web/src/infrastructure/api/index.ts`). This is the same concept, not a distinct declaration, so the leave module now publishes a second export path for a symbol another module already owns. The rule requires importing from the owning module's public entry point rather than re-publishing it from a second module; the change is also unrelated to this phase's intent (status labels) and is not part of the phase architecture, which only sanctions re-exporting `leaveStatusLabel`.   Evidence: "export { ApiError } from '../../infrastructure/api/index';" |
| 🟢 fixed | `dependency-direction` | `web/src/presentation/pages/LeaveDetailPage.test.tsx:19` | attempt 1 | attempt 2 | [dependency-direction] Duplicate save guard — see prior item.   Evidence: "import { ApiError } from '../../infrastructure/api/index';" |

## Offending lines

- **web/src/presentation/pages/LeaveDetailPage.test.tsx:19** — `dependency-direction` (fixed at attempt 2)

  ```
  import { ApiError } from '../../infrastructure/api/index';
  ```

- **web/src/modules/leave/index.ts:10** — `symbol-ownership` (open)

  ```
  export { ApiError } from '../../infrastructure/api/index';
  ```
