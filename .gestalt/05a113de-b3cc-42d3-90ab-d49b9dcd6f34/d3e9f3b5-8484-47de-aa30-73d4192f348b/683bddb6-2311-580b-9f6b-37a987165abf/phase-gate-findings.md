# Phase 1 — gate findings

Findings from the PER-PHASE gate, scoped to this phase's diff. Subjective code review runs once per feature (`.gestalt/feature-review-findings.md`), not here.

**1 open · 0 fixed** after 2 attempts.

A finding is `fixed` when it stopped being reported AND its file changed — something was done about it. It is `superseded` when it stopped being reported and its file did NOT change: the rule that produced it changed, not the code. Findings are never removed from this file — one that lists only what is currently broken cannot show you that anything got better, and one that calls both of those "fixed" cannot show you which.

| status | rule | location | first seen | resolved | finding |
|---|---|---|---|---|---|
| 🔴 open | `secret-scan/assigned-secret` | `tests/unit/modules/auth/auth.service.test.ts:78` | attempt 1 | — | [secret-scan/assigned-secret] a credential appears to be committed here. Remove it from the repository, ROTATE it, and move the value to the project's secret store — a secret that reached a commit is compromised even after the commit is reverted. |

## Offending lines

- **tests/unit/modules/auth/auth.service.test.ts:78** — `secret-scan/assigned-secret` (open)

  ```
  process.env.JWT_SECRET = or***************;
  ```
