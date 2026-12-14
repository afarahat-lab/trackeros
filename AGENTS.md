# AGENTS.md — trackeros

This file is the primary agent orientation document for this project.
Read this file completely before taking any action.

## What this project is

Trackeros — a corporate operations web and mobile platform for
  mid-sized companies. Provides employee self-service (leave
  requests, balances, expense claims), manager workflows
  (approvals, team views, time-off calendars), and HR admin
  surfaces (leave policy configuration, balance accruals,
  audit reports).
  
  Backend: TypeScript on Node 20 (Fastify), PostgreSQL via
  Knex migrations + a thin repository layer, BullMQ for
  background jobs (accrual schedulers, notification fanout).
  Module structure: src/modules/<name>/<name>.{model,
  repository,service,controller,routes}.ts. Domain modules
  include leave, balance, employee, policy, notification.
  Shared utilities under src/shared/ (db connection, base
  repository, error types).
  
  Frontend: React + Vite SPA for the web client, React Native
  for the mobile client (shared @trackeros/contracts package
  for the typed REST surface). Auth via JWT against the
  backend's /auth endpoints; identity comes from corporate
  OIDC in production and from local users in development.
  
  Tests: Vitest for the React/Vite web frontend; Jest for the
  Fastify API. CI on GitHub Actions
  runs lint (ESLint) + typecheck (tsc --noEmit) + unit tests +
  a Semgrep security pass on every PR. Conventional Commits +
  squash-merge. Strict TypeScript (no implicit any, strict
  null checks).

## Project stack

- Runtime: Node 20 LTS
- Package manager: npm
- Test framework: Jest (API) / Vitest (web)
- Backend: Fastify
- Frontend: React + Vite
- Database: PostgreSQL

## Stack conventions

🔴 **The heading matters.** The platform's `code-agent` rules tell the agent to read
`AGENTS.md` section `## Stack conventions` for this project's import and module conventions,
rather than carrying TypeScript/npm specifics in the rules themselves. Before 2026-11-10 those
specifics lived in trackeros's own copy of the rules and this section did not exist, so the
agent was pointed at a heading that was not here.

- **The manifest is `package.json`.** Every import must resolve either to a file that exists in
  this repository or to a dependency `package.json` declares. A new dependency is added there,
  not assumed.
- **ES module syntax, and that includes JSON.** Do not use `require()` for a JSON import — import
  it with ES module syntax, which needs `resolveJsonModule` enabled in `tsconfig.json`. This is
  stated because it is the one case where the obvious CommonJS reflex produces code that compiles
  in isolation and fails here.
- **Module boundaries:** a module is entered through its `index.ts` and nothing else — see
  `## Architecture rules` rule 1, and `docs/ARCHITECTURE.md` for the module layout.
- **Transaction boundaries** are rule 5 below, with the decision recorded in full under
  `### 5 — transaction boundaries`.

See `docs/ARCHITECTURE.md` for the full architecture overview and
module layout.

Note: the Gestalt platform itself runs on Node 20 + pnpm 9.x as a
self-imposed constraint. That has no bearing on this project —
user projects use whatever stack matches their description.

## Architecture rules

1. Modules never import from each other's internals — only from index.ts
2. All database access through the repository pattern
3. Every state-changing operation produces an audit record (GP-001)
4. RBAC enforced at middleware, never inline (GP-002)
5. Transactions: the SERVICE owns the unit of work, the DATA-ACCESS layer opens it
6. No surface renders a raw status enum value to a human — display text goes through `leaveStatusLabel` in the leave module

### 5 — transaction boundaries (decided 2026-08-30)

"The service owns the unit of work" and "all database access goes through repository
interfaces" (GP-001) are not in conflict. They govern two different things:

- **Owning the boundary** = deciding what is inside the transaction and what is not. That is a
  business decision (a status change, its balance counters and its audit row succeed or fail
  together) and it belongs to the service.
- **Acquiring the connection** = getting a client from the pool, `BEGIN`, `COMMIT`/`ROLLBACK`,
  release. That is database access, so it lives behind an interface in the data-access layer.

**The decision:** a data-access unit-of-work abstraction, injected into services the same way
repositories are.

```ts
interface IUnitOfWork {
  withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
}
```

Its implementation acquires a client, issues `BEGIN`, runs the callback, then `COMMIT` — or
`ROLLBACK` on any throw — and always releases in a `finally`. It is the ONLY place in the
codebase that issues `BEGIN` / `COMMIT` / `ROLLBACK`. Services receive it via the constructor
and never import a pool, a client, or a module-level helper directly.

```ts
await this.uow.withTransaction(async (client) => {
  await this.leaveRequestRepo.updateStatus(id, 'APPROVED', client);
  await this.balanceService.commitDays(employeeId, type, days, client);
  await this.auditService.record(entry, client);
});
```

Participating repository and service methods take the client as an **optional last parameter**
and use it when supplied, falling back to the shared pool when omitted — so single-step callers
are unaffected. A nested `withTransaction` must reuse an already-supplied client rather than
opening a second transaction.

**Rejected:** putting `withTransaction` on a repository (e.g. the leave-request repository) or
having a repository method take the callback. The transaction spans `leave_requests`,
`leave_balances` and `audit_logs`, so making one aggregate's repository own a boundary crossing
three of them is arbitrary — the other repositories would receive a client originating from a
sibling they know nothing about, and a future transaction not involving leave requests would
have nowhere to live. It also makes that one repository structurally unlike every other, for
reasons unrelated to leave requests.

Introducing a unit of work moves no invariant: negative guards and authorization stay in the
services that already own them.

### 6 — status labels are display-only (decided 2026-12-04)

The one home for the `LeaveStatus` → display-text mapping is `leaveStatusLabel` in
`web/src/modules/leave/leave.display.ts`, reached through the module index like anything else in
`leave`. It is a `Record<LeaveStatus, string>`, so adding an enum value without a label is a
compile error — there is no runtime fallback for a surface to hide behind. A surface with reversal
information composes it AFTER the GP-008 reversal rule,
`leaveStatusLabel(displayLeaveStatus(status, reversed))` — list rows and approvals-queue rows over
the row's own `reversed`, approvals own-request rows over `false` — so a reversed APPROVED row
reads "Cancelled". The leave-detail page has no reversal information (`LeaveRequestView` carries
no `reversed`): it labels the STORED status directly, `leaveStatusLabel(request.status)`, and must
NOT call `displayLeaveStatus` or derive a reversed flag client-side. No surface ever spells
"APPROVED" at a human.

Labels are display-only: never persisted, never a wire value, never the `?status=` filter value —
the row's stored `status` stays the enum value (GP-008). A surface that inlines its own mapping or
renders a raw status value to a human is duplicating this rule; import the label function instead.

## What agents must never do

- Violate principle GP-003 as defined in `GOLDEN_PRINCIPLES.md`.
- Violate principle GP-004 as defined in `GOLDEN_PRINCIPLES.md`.
- Violate principle GP-005 as defined in `GOLDEN_PRINCIPLES.md`.
- Violate principle GP-006 as defined in `GOLDEN_PRINCIPLES.md`.

## When context is missing

Emit a `CONTEXT_GAP` signal with the specific missing information identified.

## Operator notes — Git access

The platform reaches this repository only through its **GitHub App**, never a
personal access token. Every clone, push, pull request and CI read is made as
the app's bot identity (`gestalt-afarahat-lab[bot]`), with a one-hour token the
platform mints per call for this one repository. The app holds:

- **Contents: read and write** — clone, fetch, push branches, merge to the
  default branch;
- **Pull requests: read and write** — open and find the feature's pull request;
- **Actions: read** — CI runs, status, logs and artifacts.

**Workflows write is not granted.** A change to `.github/workflows/` is a
human's change, and a push touching it fails by design. The `git-permissions`
pre-flight names any permission the installation lacks before a run.

## Custom agents

Project-specific agents can be defined in `agents.yaml` under
`custom_agents`. They run after the framework generate agents
(intent / design / context / lint-config / code / test) and BEFORE
dispatch to the quality gate. Each custom agent receives the
generated artifacts as part of its prompt and returns structured
findings.

The orchestrator routes findings to typed signals the gate
evaluates:

- `high` severity findings → `CONSTRAINT_VIOLATION`
- `medium` / `low` findings → `LINT_FAILURE`
- LLM error or response parse failure → `CONTEXT_GAP`

Custom agents **never** emit `GOLDEN_PRINCIPLE_BREACH` — that
signal type is reserved for framework infrastructure agents and
the review-agent.

See `agents.yaml` for the full schema and a commented-out example.
Run `gestalt agents list <projectName>` to see the active agents
for this project; `gestalt agents validate <projectName>` checks
that your custom-agent definitions parse cleanly.
