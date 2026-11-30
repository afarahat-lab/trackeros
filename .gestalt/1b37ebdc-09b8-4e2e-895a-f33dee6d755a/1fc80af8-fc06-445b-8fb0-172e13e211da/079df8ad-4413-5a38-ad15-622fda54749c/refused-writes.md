# Refused writes — awaiting a human decision

_Generated 2026-11-30 21:04:13Z · correlation `079df8ad-4413-5a38-ad15-622fda54749c`._

2 write(s) were refused, 0 of them because the target is a GOVERNANCE file. A refusal is not a judgement that the change is wrong — it is the platform declining to let an agent edit the rules it is judged by. The proposed content is reproduced in full below so it can be applied by hand if it is right.

**To ratify one:** apply the content yourself and commit it, or record the decision as an ADR in `docs/DECISIONS.md`. **To reject one:** delete its section from this file. Leaving this file in place is not a decision — it is a queue.

## 1. `.gestalt/1837acd6-cd47-4ef6-88d0-7a8198e01275/architecture-update.md`

- **Proposed by:** context-agent
- **Refused because:** read_file: refusing to read '.gestalt/1837acd6-cd47-4ef6-88d0-7a8198e01275/architecture-update.md': that is feature 1837acd6-cd47-4ef6-88d0-7a8198e01275's scratch and this run belongs to 1b37ebdc-09b8-4e2e-895a-f33dee6d755a. It is on the default branch because the merge KEEPS a feature's architecture — not because it is an input to this run. Reading it is how an agent presents an earlier run's conclusions as its own.

<details><summary>Proposed content (verbatim)</summary>

```
(a read — nothing was proposed)
```

</details>

## 2. `(end-of-run validation)`

- **Proposed by:** context-agent
- **Refused because:** `.gestalt/1b37ebdc-09b8-4e2e-895a-f33dee6d755a/context_files.json` changed and is not in this node's `produces`

<details><summary>Proposed content (verbatim)</summary>

```
(nothing was applied: a failed run applies nothing)
```

</details>
