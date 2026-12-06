# Feature review findings

Findings from the FEATURE-level review — one pass over everything this feature built, scoped to its diff against the default branch. Per-phase gate findings live in each phase's `.gestalt/<correlation id>/` folder.

**1 open · 0 fixed** after 1 attempt.

A finding is `fixed` when it stopped being reported AND its file changed — something was done about it. It is `superseded` when it stopped being reported and its file did NOT change: the rule that produced it changed, not the code. Findings are never removed from this file — one that lists only what is currently broken cannot show you that anything got better, and one that calls both of those "fixed" cannot show you which.

| status | rule | location | first seen | resolved | finding |
|---|---|---|---|---|---|
| 🔴 open | `dependency-direction` | `web/src/presentation/pages/LeaveDetailPage.test.tsx:19` | attempt 1 | — | [dependency-direction] Duplicate save guard — see prior item.   Evidence: "import { ApiError } from '../../infrastructure/api/index';" |

## Offending lines

- **web/src/presentation/pages/LeaveDetailPage.test.tsx:19** — `dependency-direction` (open)

  ```
  import { ApiError } from '../../infrastructure/api/index';
  ```
