# Feature review findings

Findings from the FEATURE-level review — one pass over everything this feature built, scoped to its diff against the default branch. Per-phase gate findings live in each phase's `.gestalt/<correlation id>/` folder.

**1 open · 0 fixed** after 3 attempts.

A finding is `fixed` when it stopped being reported AND its file changed — something was done about it. It is `superseded` when it stopped being reported and its file did NOT change: the rule that produced it changed, not the code. Findings are never removed from this file — one that lists only what is currently broken cannot show you that anything got better, and one that calls both of those "fixed" cannot show you which.

| status | rule | location | first seen | resolved | finding |
|---|---|---|---|---|---|
| 🔴 open | `review/type-safety` | `tests/unit/modules/auth/auth.service.test.ts:66` | attempt 1 | — | [review/type-safety] The phase spec for this change states the constraint verbatim: "Strict TypeScript applies (HARNESS constraint `no-any`): the secret is narrowed from `string \| undefined` with a guard, never cast with `as string` and never typed `any`", and its success criterion is "the resolved secret is narrowed from `string \| undefined` with a guard rather than cast". This line resolves the secret with an `as string` cast instead of a guard, so the stated constraint and success criterion are unmet. (The cast is also unsound in principle: it asserts non-undefined for a value the type system still sees as `string \| undefined`.)   Evidence: "  const jwtSecret = process.env.JWT_SECRET as string;"   Fix: Narrow with a guard instead of casting, e.g. `const jwtSecret = process.env.JWT_SECRET; if (!jwtSecret) { throw new Error('JWT_SECRET is not set for the auth service tests'); }` — the setup file (tests/setup/jwt-secret.ts) guarantees the variable is populated, so the guard never … |

## Offending lines

- **tests/unit/modules/auth/auth.service.test.ts:66** — `review/type-safety` (open)

  ```
    const jwtSecret = process.env.JWT_SECRET as string;
  ```
