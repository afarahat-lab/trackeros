# Golden Principles — trackeros

These invariants are non-negotiable. Violations produce
`GOLDEN_PRINCIPLE_BREACH` signals and pause the cycle for human review —
they are never auto-resolved by the platform.

Stylistic rules and architectural conventions (no-any, no-direct-db,
no-hardcoded-secrets, etc.) live in `HARNESS.json` under
`constraints.rules` and produce `CONSTRAINT_VIOLATION` signals that the
platform can auto-retry. The six principles below are the ones that
get a human in the loop.

## GP-001 — Repository pattern

All database access goes through repository interfaces.
Never query the database directly from services or controllers.

**Enforced by:** agent `review-agent` — judged against the diff at every phase gate and the feature review

## GP-002 — Audit records

All state-changing operations write an audit record.

**Enforced by:** agent `review-agent` — no deterministic check yet

## GP-003 — Input validation

Validate all inputs at API boundaries before processing.

**Enforced by:** agent `review-agent`

## GP-004 — No sensitive data in logs

Never log passwords, tokens, PII, or financial data.

**Enforced by:** agent `review-agent` — no deterministic check yet; a semgrep rule for logging calls is the intended one

## GP-005 — RBAC enforcement

All API endpoints enforce role-based access control.

**Enforced by:** agent `review-agent`

## GP-006 — Error handling

No unhandled promise rejections. All async errors are caught and handled.

**Enforced by:** agent `review-agent` — no deterministic check yet; typescript-eslint `no-floating-promises` is the intended one

## GP-007 — UUIDs in all external interfaces

Internal database identifiers (auto-increment integers, sequences) are never
exposed in API responses, URLs, or client-side code. All external identifiers
are UUIDs.

**Enforced by:** agent `review-agent`

## GP-008 — Approval workflows are immutable once completed

A completed approval cannot be modified or deleted. Status transitions are
one-way (`draft → submitted → approved/rejected`); a reversal creates a new
instance that references the original.

**Enforced by:** none — the wording conflicts with an APPROVED → CANCELLED transition and waits on a ruling; no enforcer is built until then
