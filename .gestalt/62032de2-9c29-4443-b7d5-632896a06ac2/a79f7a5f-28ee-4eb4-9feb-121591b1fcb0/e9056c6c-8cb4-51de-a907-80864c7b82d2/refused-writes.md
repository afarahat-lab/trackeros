# Refused writes — awaiting a human decision

_Generated 2026-12-15 15:22:43Z · correlation `e9056c6c-8cb4-51de-a907-80864c7b82d2`._

1 write(s) were refused, 0 of them because the target is a GOVERNANCE file. A refusal is not a judgement that the change is wrong — it is the platform declining to let an agent edit the rules it is judged by. The proposed content is reproduced in full below so it can be applied by hand if it is right.

**To ratify one:** apply the content yourself and commit it, or record the decision as an ADR in `docs/DECISIONS.md`. **To reject one:** delete its section from this file. Leaving this file in place is not a decision — it is a queue.

## 1. `docs/ARCHITECTURE.md`

- **Proposed by:** context-agent
- **Refused because:** insert_before_symbol: `docs/ARCHITECTURE.md` is not in this node's `produces` (AGENTS.md, docs/DECISIONS.md, docs/DOMAIN.md). A document you believe is wrong is a FINDING, not an edit.

<details><summary>Proposed content (verbatim)</summary>

```
insert before `Lifecycle states`:

### Human-readable leave status labels (web)

**`leaveStatusLabel`** — the ONE home for human-readable leave-status labels: a pure, total function `leaveStatusLabel(status: LeaveStatus): string` in `web/src/modules/leave/leave.display.ts`, beside the unchanged `displayLeaveStatus`, re-exported through the module barrel `index.ts`. Binding labels: DRAFT → 'Draft', SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected', CANCELLED → 'Cancelled'. The backing `LEAVE_STATUS_LABELS: Record<LeaveStatus, string>` is module-private and total over the enum (exactly one entry per value, compile-time exhaustiveness, no runtime fallback to the raw enum); only the total function is exported. Render-only: never persisted, never sent to any API, never written back into a view's `status` field (GP-008).

**`LeaveStatusDisplay`** — the terminal value of the status render pipeline on any web surface: `{ displayedStatus: LeaveStatus; label: string }`. `displayedStatus` is the result of the existing `displayLeaveStatus(status, reversed)` rule (reversed → CANCELLED); `label` is the `leaveStatusLabel` entry for it. Realized at call sites by inline composition — `leaveStatusLabel(displayLeaveStatus(status, reversed))` — with no new exported type, following the pure-helper precedent. This names the composition order as a domain concept so no call site can label the stored status and then patch the reversal case, which would duplicate the reversal rule.


```

</details>
