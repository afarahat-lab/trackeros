# Refused writes — awaiting a human decision

_Generated 2026-11-30 21:22:42Z · correlation `4fbb4bd2-7725-5d6d-8f86-f328b8fa0eef`._

2 write(s) were refused, 0 of them because the target is a GOVERNANCE file. A refusal is not a judgement that the change is wrong — it is the platform declining to let an agent edit the rules it is judged by. The proposed content is reproduced in full below so it can be applied by hand if it is right.

**To ratify one:** apply the content yourself and commit it, or record the decision as an ADR in `docs/DECISIONS.md`. **To reject one:** delete its section from this file. Leaving this file in place is not a decision — it is a queue.

## 1. `(end-of-run validation)`

- **Proposed by:** context-agent
- **Refused because:** `.gestalt/1b37ebdc-09b8-4e2e-895a-f33dee6d755a/context_files.json` changed and is not in this node's `produces`

<details><summary>Proposed content (verbatim)</summary>

```
(nothing was applied: a failed run applies nothing)
```

</details>

## 2. `(end-of-run validation)`

- **Proposed by:** context-agent
- **Refused because:** `docs/DOMAIN.md`: section `base > leave > LeaveRequest` changed and this run did not claim it — a section-addressed edit cannot have touched it, so the proposed document did not come from the recorded edits.

<details><summary>Proposed content (verbatim)</summary>

```
(nothing was applied: a failed run applies nothing)
```

</details>
