# SEO-000 — Capability Discovery

- **Date:** 2026-12-10
- **Method:** read-only inspection from a Claude Code session running inside T3 Code. No agents launched, no configuration changed.
- **T3 Code server version:** 0.1.15, Linux x64.

## 1. Verified

| Capability | Observation |
|------------|-------------|
| `orchestrator_capabilities` | Returns providers, models, options, runtime modes, and feature flags |
| Feature flags | `appOwnedSubagents`, `asyncPolling`, `cancellation`, `batchThreadCreation`, `threadManagement`, `incrementalThreadRead`, `scheduledTasks` all `true`; `maxBatchThreads: 20` |
| Parent session | Provider `claudeAgent`, model `claude-opus-5-5`, runtime mode `full-access`, interaction mode `default` |
| Worktree status | Thread not attached to a worktree; branch `main`; new worktrees start from origin by default |
| Repository (at the time) | No commits, no remote |
| Local CLIs | `claude` and `cursor-agent` present; `codex` not found |
| Claude custom agents | Present under the user's Claude agents directory (review and judgment agents) |
| Skill registry | Gentle AI registry indexes skills from Claude, Cursor, and Codex skill directories |

### Providers (verified via `orchestrator_capabilities`)

| Provider instance | Display name | Can run child task | Models (sample) |
|-------------------|--------------|--------------------|-----------------|
| `claudeAgent` | Claude | yes, also cross-provider | `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-fable-5-2`, `claude-haiku-5-5` (+10 omitted). Options: `effort`, `ultracode`, `fastMode` |
| `cursor` | **Grok Build** | yes, also cross-provider | ~60 models including `auto-smart`, `default`, `composer-2.5`, `grok-4.7`, `grok-4.6`, Claude (`claude-opus-5-5`, `claude-opus-5`, `claude-opus-4-8`), GPT (`gpt-6.2-sol`, `gpt-6.1-sol`, `gpt-6-sol`, `gpt-5.6-sol`, `gpt-5.5`, `gpt-6.2-astra`, `gpt-6-astra`, `gpt-6.1-terra`), and **`gpt-5.3-codex` ("Codex 5.3")** |

**Critical findings**

1. A Codex model is reachable through the `cursor` provider even though the Codex CLI is not installed. → [ADR-0001](../decisions/0001-explicit-allowlists-codex-forbidden-in-corporate.md)
2. The `cursor` instance is displayed as "Grok Build". Its real backend and account are unverified. → [Q3](../architecture/open-questions.md)
3. Option names differ by provider (`effort` vs. `reasoning` vs. `reasoning_effort`).

## 2. Documented (from tool descriptions, not exercised)

| Tool | Documented behavior |
|------|---------------------|
| `delegate_task` | Child receives only `task`, no parent history. Params: `role` (`implementation`, `research`, `review`, `design`, `test`, `general`), `isolation` (`shared` default, `worktree`), `mode` (`async` default, `wait` ≤ 45 s), `runtimeMode` (cannot exceed parent), `interactionMode`, `target` (provider instance, model, options, environment, project). Returns `taskId`. |
| `isolation: "worktree"` | New checkout from the parent commit; uncommitted edits are excluded |
| `runtimeMode` narrow modes | Pause for human approval; explicitly **not read-only** |
| `task_status` | `workState`: `working`, `waiting_for_children`, `result_available`; `summary` holds the final result; completion wakes the parent (no polling) |
| `task_cancel` | Stops running and queued turns, nested delegates, and PR watches |
| `t3_thread_launch` / `create_threads` | Top-level threads with `workspaceStrategy` (`root`, `worktree`, `existing_worktree`), `clientRequestId` for idempotent retry |
| `t3_thread_read` | Incremental read of a thread |
| `t3_worktree_list` / `_status` / `_handoff` | Worktree inspection and handoff |
| `schedule_task` | Scheduled runs |
| Claude `Workflow` | Deterministic multi-agent scripts; Claude-only; requires explicit opt-in |
| Claude `Agent` | Subagents with custom definitions; Claude-only |

## 3. Not available

| Item | Reason |
|------|--------|
| `codex` provider | Executable not installed |
| `opencode`, `antigravity`, `fx`, `kiro`, `muse`, `pi` | Provider instances disabled |
| Native provider/model allowlist or per-environment restriction | Not found. Environment preferences only cover worktree origin, background activity, and commit writing style |
| Native read-only guarantee | Not found; approval modes are not read-only |

## 4. Implications

- Provider restrictions must be implemented by the orchestrator (Policy Engine), with explicit allowlists of exact model IDs.
- Worktree isolation requires at least one commit (resolved by the SEO-001 initial commit).
- Context transfer must be serialized into `task` or committed files.
