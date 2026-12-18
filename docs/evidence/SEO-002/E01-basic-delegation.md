# E01 — Basic delegation and context transfer

**Status: VERIFIED**

| Field | Value |
|-------|-------|
| Date | 2026-12-10 |
| Objective | Run a real `delegate_task` child that reads one document, and observe what context it receives |
| Hypothesis | The child receives only `task`, no parent history (documented in SEO-000) |
| Preconditions | Branch `feat/orchestrator-foundation` at `923a6ec`; provider `claudeAgent` |

## Operations

`delegate_task` with `role: research`, `isolation: shared`, `mode: wait`, `timeoutMs: 45000`, `clientRequestId: seo002-e1-v1`, `target: {providerInstanceId: claudeAgent, model: claude-haiku-5-5, options: {effort: low}}`. Runtime mode not specified (inherited). The task asked the child to read `docs/decisions/0007-single-developer-per-run.md`, summarize it, quote the first line of its instructions, describe visible parent context, report `pwd` and self-reported model, and modify nothing.

## Expected vs. observed

| Aspect | Expected | Observed (T3 data) |
|--------|----------|--------------------|
| Execution | Completes | `status: completed`, `workState: result_available` |
| Provider | `claudeAgent` | `providerInstanceId: claudeAgent` |
| Model | `claude-haiku-5-5` | requested `claude-haiku-5-5`, **`executedModel: claude-haiku-5-5`** |
| Runtime mode | inherited | thread `runtimeMode: full-access` (inherited from parent) |
| Duration | — | `startedAt 14:17:37.637Z` → `completedAt 14:17:43.869Z` (≈ 6.2 s, UTC) |
| Prompt delivered | task text | T3 **prepends a role preamble**: `Act as the research sub-agent for this task.` followed by the task text verbatim (read from the child thread's first `user_message`) |
| Working directory | parent checkout | thread `worktreePath: null`, `branch: feat/orchestrator-foundation` |

| Aspect | Agent self-report (not independently verified) |
|--------|-----------------------------------------------|
| Parent context | Sees no prior conversation history; sees generic session-start context: environment info, **memory info (recent session list)**, tool lists, project paths |
| `pwd` | The parent repository root |
| Model | "Claude Haiku 5.5", from its system environment info |

## Identifiers

- Task: `node:delegated-task:command%3Amcp%3A51baf91c-…%3Adelegate-task%3Aseo002-e1-v1`
- Child thread: `thread:delegated-task:command%3Amcp%3A51baf91c-…%3Adelegate-task%3Aseo002-e1-v1`
- Run ordinal: 1

## Findings

1. Delegation works; T3 reports both requested and executed model.
2. Context transfer is `task` only, plus a role preamble (`research` role). For `role: general` no preamble was observed (E07 grandchild).
3. Children receive **session-start hook context** (the agent reports memory/session info). Hook-injected context is a side channel that the orchestrator does not control.
4. With `isolation: shared`, a "read-only" child runs in the parent checkout with `full-access`. Read-only was instruction-only.

## Limitations

- Child self-reports (context seen, model) are claims, not observations.
- Parent `git status` after the run was unchanged, but `shared` mode offers no write protection.
