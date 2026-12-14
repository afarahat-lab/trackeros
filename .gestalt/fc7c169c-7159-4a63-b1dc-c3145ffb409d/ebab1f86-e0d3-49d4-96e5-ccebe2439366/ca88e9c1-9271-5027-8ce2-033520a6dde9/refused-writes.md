# Refused writes — awaiting a human decision

_Generated 2026-12-14 12:57:02Z · correlation `ca88e9c1-9271-5027-8ce2-033520a6dde9`._

2 write(s) were refused, 0 of them because the target is a GOVERNANCE file. A refusal is not a judgement that the change is wrong — it is the platform declining to let an agent edit the rules it is judged by. The proposed content is reproduced in full below so it can be applied by hand if it is right.

**To ratify one:** apply the content yourself and commit it, or record the decision as an ADR in `docs/DECISIONS.md`. **To reject one:** delete its section from this file. Leaving this file in place is not a decision — it is a queue.

## 1. `(end-of-run validation)`

- **Proposed by:** context-agent
- **Refused because:** `docs/DOMAIN.md`: section `base > leave > LeaveStatus` changed and this run did not claim it — a section-addressed edit cannot have touched it, so the proposed document did not come from the recorded edits.

<details><summary>Proposed content (verbatim)</summary>

```
(nothing was applied: a failed run applies nothing)
```

</details>

## 2. `(end-of-run validation)`

- **Proposed by:** context-agent
- **Refused because:** `docs/DECISIONS.md`: this edit adds 1 more prose paragraphs formatted as headings (1 → 2). The check is NON-REGRESSION: a document may keep what it had and may not gain more, so an existing problem does not block an unrelated improvement.

<details><summary>Proposed content (verbatim)</summary>

```
(nothing was applied: a failed run applies nothing)
```

</details>
