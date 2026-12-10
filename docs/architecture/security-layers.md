# Security Layers

Three different mechanisms are often confused. The orchestrator treats them separately and never lets one stand in for another.

| Layer | What it controls | Who enforces it | What it does **not** protect |
|-------|------------------|-----------------|------------------------------|
| **Policy** (authorization) | Whether a delegation may run, on which provider/model, with which runtime mode | Orchestrator Policy Engine (planned, SEO-004) | Anything an agent does after it is running; direct calls that skip the orchestrator (open question) |
| **Permissions** (runtime mode) | Which tools an agent may use and whether actions need approval | T3 Code runtime modes / provider permission systems | Approval-gated modes pause for a human; they are **not** read-only (documented, SEO-000) |
| **Sandbox** | Filesystem, network, process boundaries | OS / provider sandbox, if any | Not provided by this project; availability per provider is unverified |
| **Git isolation** (worktree) | Separate checkout and branch per writer | Git + T3 `isolation: "worktree"` | Filesystem outside the worktree, network, credentials, shared caches |
| **Instructions** (prompt) | Intended behavior | The model, voluntarily | Nothing. Guidance only, never counted as a control |

## Consequences

- A role described as "read-only" is only read-only if a permission or sandbox layer enforces it. Until SEO-002 verifies such a layer, reports must say *read-only by instruction only*.
- Worktree isolation is used to keep concurrent modifications apart, not to contain an agent.
- The Policy Engine is the last line we control; its effectiveness depends on whether all delegations must pass through it (see [open-questions.md](open-questions.md), Q1–Q2).
