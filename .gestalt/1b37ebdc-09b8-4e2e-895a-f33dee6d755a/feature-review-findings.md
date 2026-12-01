# Feature review findings

Findings from the FEATURE-level review — one pass over everything this feature built, scoped to its diff against the default branch. Per-phase gate findings live in each phase's `.gestalt/<correlation id>/` folder.

**0 open · 4 fixed** after 7 attempts.

A finding is `fixed` when it stopped being reported AND its file changed — something was done about it. It is `superseded` when it stopped being reported and its file did NOT change: the rule that produced it changed, not the code. Findings are never removed from this file — one that lists only what is currently broken cannot show you that anything got better, and one that calls both of those "fixed" cannot show you which.

| status | rule | location | first seen | resolved | finding |
|---|---|---|---|---|---|
| 🟢 fixed | `no-hardcoded-secrets` | `tests/setup/jwt-secret.ts:12` | attempt 4 | attempt 5 | [no-hardcoded-secrets] No violation: the setup file mints an ephemeral secret at runtime via `randomBytes(48)` and never commits a literal; the previously hardcoded `'unit-test-jwt-secret'` literal was removed from auth.service.test.ts. Recorded to confirm the added lines were checked against the no-hardcoded-secrets constraint.   Evidence: "const ephemeralSecret = randomBytes(48).toString('base64');" |
| 🟢 fixed | `review/type-safety` | `tests/unit/modules/auth/auth.service.test.ts:66` | attempt 1 | attempt 5 | [review/type-safety] RESOLVED. The previously flagged line 66 no longer exists in that form. The old code cast the secret with `process.env.JWT_SECRET as string` and assigned a hardcoded literal `process.env.JWT_SECRET = 'unit-test-jwt-secret'` in beforeAll. The file now narrows the secret with an explicit guard in `resolveJwtSecret()` (`const secret = process.env.JWT_SECRET; if (!secret) { throw ... } return secret;`) and uses `const jwtSecret = resolveJwtSecret();` with `jwt.verify(token, jwtSecret)`. No `as string` cast, no `any`, no hardcoded secret remains. Verified by reading the file and by `npx tsc -p tsconfig.test.json --noEmit` (exit 0) and the suite passing.   Evidence: "getEmployeeByEmail," |
| 🟢 fixed | `secret-scan/assigned-secret` | `tests/unit/modules/auth/auth.service.test.ts:83` | attempt 4 | attempt 5 | [secret-scan/assigned-secret] a credential appears to be committed here. Remove it from the repository, ROTATE it, and move the value to the project's secret store — a secret that reached a commit is compromised even after the commit is reverted. |
| 🟢 fixed | `no-any` | `tests/unit/modules/balance/balance.service.test.ts:93` | attempt 4 | attempt 7 | [no-any] RE-ASSERTED by the platform: this finding was reported by a previous gate run on this phase and is absent from the current run, but the code it names has not been addressed — `tests/unit/modules/balance/balance.service.test.ts` is either byte-identical since that run or still contains the exact line that was flagged. Original finding: [no-any] No violation: the added member is fully typed (`ids: string[]`, `Promise<Map<string, string>>`) with no `any` and no cast; the file typechecks under strict TS (`tsc -p tsconfig.test.json --noEmit` exit 0). Recorded only to confirm the added lines were checked.   Evidence: "async getEmployee |

## Offending lines

- **tests/unit/modules/auth/auth.service.test.ts:66** — `review/type-safety` (fixed at attempt 5)

  ```
  getEmployeeByEmail,
  ```

- **tests/unit/modules/balance/balance.service.test.ts:93** — `no-any` (fixed at attempt 7)

  ```
  async getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>> {
  ```

- **tests/setup/jwt-secret.ts:12** — `no-hardcoded-secrets` (fixed at attempt 5)

  ```
  const ephemeralSecret = randomBytes(48).toString('base64');
  ```

- **tests/unit/modules/auth/auth.service.test.ts:83** — `secret-scan/assigned-secret` (fixed at attempt 5)

  ```
  const jwtSecret = re***************);
  ```
