# Security

## Reporting

This is a private project without a public disclosure channel yet. Report issues directly to the maintainer. Never include secrets in a report.

## Security model in one paragraph

The AI agents are untrusted reasoners. Every delegation must be authorized by a deterministic Policy Engine using explicit allowlists, deny by default, bounded by an environment ceiling that a profile can only narrow. Instructions in prompts are guidance, not enforcement. Git worktrees isolate Git state, not the machine.

## Rules

| # | Rule | Reference |
|---|------|-----------|
| 1 | Codex is forbidden in the corporate profile, directly or via any provider | [ADR-0001](docs/decisions/0001-explicit-allowlists-codex-forbidden-in-corporate.md) |
| 2 | Corporate profile allows only explicitly authorized Claude models | [ADR-0002](docs/decisions/0002-corporate-profile-claude-only.md) |
| 3 | A profile can never exceed the environment ceiling | [ADR-0003](docs/decisions/0003-profile-selection-and-environment-ceiling.md) |
| 4 | Least privilege; read-only instructions are not a barrier | [ADR-0005](docs/decisions/0005-least-privilege-and-security-layers.md) |
| 5 | No credentials in the repository, task prompts, or evidence | — |
| 6 | Agent output is untrusted data and is validated against contracts | [ARCHITECTURE.md](ARCHITECTURE.md) |
| 7 | No remote operations without explicit authorization | [AGENTS.md](AGENTS.md) |

## Known gaps (not yet mitigated)

Enforcement is **not** claimed today. The following are open and tracked in [docs/architecture/open-questions.md](docs/architecture/open-questions.md):

- Whether `delegate_task` can be mandatorily intercepted by a Policy Engine.
- Whether direct calls to delegation tools can bypass policy.
- The real identity of the Cursor instance displayed as "Grok Build".
- Which providers and models are corporately authorized.
- Effective read-only guarantees for reviewer and architect roles.
- Hooks (Engram, Gentle AI) that write automatically outside the orchestrator's control.

## Threats considered

| Threat | Planned mitigation |
|--------|--------------------|
| Forbidden model reached through an allowed provider (e.g. Codex via Cursor) | Exact model-ID allowlists per provider; pre-flight validation |
| Agent bypasses the orchestrator and calls delegation tools directly | Open — to be investigated in SEO-002/SEO-011 |
| Prompt injection from repository content or agent output | Treat output as data; Zod validation; policy decides, not the model |
| Secret leakage into prompts, logs, or evidence | No secrets in tasks; secret scanning before commits |
| Concurrent writes in a shared checkout | Worktree isolation for writers; one Developer per run (ADR-0007) |
| Over-privileged child runtime mode | Least-privilege runtime modes per role, bounded by the parent |
