# ADR-0008: T3 Code native orchestration, not Claude `Workflow`, as the core

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D08 (SEO-001)

## Context

Claude Code offers a `Workflow` tool and `Agent` subagents, but both only run Claude models. T3 Code's `delegate_task` runs child agents on any enabled provider.

## Decision

- Build orchestration on **T3 Code native delegation** (`orchestrator_capabilities`, `delegate_task`, `task_status`, `task_cancel`, threads, worktrees).
- Do **not** use Claude `Workflow` as the core of the architecture.

## Consequences

- Roles stay provider-independent.
- Provider-specific features may be used only as optional optimizations behind the same contracts, and only where the profile allows them.
