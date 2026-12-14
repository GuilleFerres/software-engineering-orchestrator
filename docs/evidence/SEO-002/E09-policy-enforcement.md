# E09 — Enforcement of the future Policy Engine

**Status: PARTIALLY_VERIFIED** (analysis based on E01–E08 observations and process inspection; no bypass attempted, no solution implemented)

## Sources inspected

| Source | What was done |
|--------|---------------|
| T3 Code 0.1.15 runtime | Located as a compiled binary under `~/.t3/runtime/versions/0.1.15/`. **Source code not consulted**: no local source for this version was found, and fetching upstream source was out of scope (no network, version match unverified). |
| Claude child processes | Command-line flags read from `/proc/<pid>/cmdline`; values that could be sensitive (`--settings`) were not printed (only its key names: `fastMode`, `showThinkingSummaries`). |
| T3 tool schemas | `delegate_task`, `t3_thread_launch`, `orchestrator_capabilities` descriptions. |

## Classification

### 1. Effective and verified controls

| Control | Evidence |
|---------|----------|
| Provider existence and model/option validation before execution | E05 (`model_unavailable`, `invalid_request`, `provider_unavailable`) |
| Disabled provider instances cannot run child tasks | `orchestrator_capabilities` shows `canRunChildTask: false` + "Provider instance is disabled" (SEO-000, E06) |
| Executed model is recorded per run (`executedModel` in task and thread metadata) | E01–E08: usable as a **detective** audit control |
| Thread lineage recorded (`parentThreadId`, `relationshipToParent: subagent`, `createdBy`, `creationSource`) | E01, E07 |
| Cancellation of a task and its process tree | E04 |

### 2. Documented but not tested

| Control | Notes |
|---------|-------|
| Child `runtimeMode` cannot exceed the caller's ("Above yours is rejected") | Not tested (parent is `full-access`) |
| `task_cancel` stops nested delegates | E07 grandchild finished first |
| `t3_mcp_server_update` adds MCP servers for T3 agents | Could expose our own intermediary tool; does not remove T3's own tools |
| Claude Code `permissions.deny` and `PreToolUse` hooks can deny tools such as `mcp__t3-code__delegate_task` | Claude Code feature; interaction with T3's `--allowedTools=mcp__t3-code__*` and `bypassPermissions` **not verified**; Claude-only |

### 3. Instruction-only restrictions (today)

- Provider/model allowlists per profile (ADR-0001/0002).
- Delegation depth and "no further delegation".
- Read-only roles (E01, E03, E08).
- "Do not use Agent / Workflow / t3_thread_launch".

### 4. Not available (not found)

| Capability | Observation |
|------------|-------------|
| Interception hook for `delegate_task` in T3 | None found in tool schemas or settings surfaced to agents |
| Per-delegation tool restriction | `delegate_task` has no tools/permissions parameter beyond `runtimeMode`/`interactionMode` |
| Disable delegation for a child | Every observed child gets `--allowedTools=mcp__t3-code__*` (E07, process flags) |
| Native depth limit | Depth 2 reached without restriction (E07) |
| Model-level allowlist inside an enabled provider | Any advertised model is accepted (E05); e.g. `gpt-5.3-codex` is advertised on `cursor` |

### 5. Unknown

- Whether T3 server-side configuration offers policy hooks not visible to agents.
- Whether top-level `t3_thread_launch` / `create_threads` can be restricted.
- Who resolved the E03a approvals and whether auto-approval rules exist.
- Whether Claude Code deny rules override T3's CLI `--allowedTools` in this setup.

## Feasibility of a mandatory Policy Engine

**Not achievable today as a single mandatory gate**: any agent with T3 tools can call `delegate_task`, `t3_thread_launch`, or `create_threads` directly, and children inherit that ability. A Policy Engine inside the orchestrator is **advisory** for agents that bypass it.

Achievable defense in depth (to be designed in SEO-003, not implemented):

| Layer | Type | Strength |
|-------|------|----------|
| T3 provider instances disabled per environment (e.g. Codex and Cursor disabled on corporate machines) | Preventive, environment-level | Strong for providers; no per-model control |
| Orchestrator pre-flight: deterministic allowlist check before every delegation | Preventive for orchestrator-mediated calls | Bypassable by direct calls |
| Post-run audit of every thread in the project: `providerInstanceId` + `executedModel` + lineage vs. allowlist | Detective | Catches bypasses after the fact |
| Claude Code deny rules / hooks on T3 delegation tools for role agents | Preventive, provider-specific | Needs verification (SEO-004/011) |
| Custom MCP intermediary tool as the only sanctioned delegation path | Preventive only if native tools can be denied | Depends on the previous row |
