# Claude Code Instructions

Read and follow [AGENTS.md](AGENTS.md) first. It is the single source of rules for all agents. This file only adds Claude-specific notes.

## Claude-specific notes

- **Do not build the architecture on Claude's `Workflow` tool.** Orchestration uses T3 Code native delegation so it stays provider-independent. See [ADR-0008](docs/decisions/0008-t3-native-orchestration-over-claude-workflow.md).
- **Claude `Agent` subagents and `~/.claude/agents` definitions are Claude-only.** They must not be the only implementation of a role.
- **Hooks may write outside your control** (for example Engram session records or Gentle AI's `.atl/` registry). Report such writes; never commit `.atl/`. See [ADR-0009](docs/decisions/0009-gitignore-atl-directory.md).
- **Only explicitly allowed Claude models** may run in the corporate profile. See [ADR-0002](docs/decisions/0002-corporate-profile-claude-only.md).
