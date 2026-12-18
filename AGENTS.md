# Agent Instructions

Rules for every AI agent (any provider, any model) working in this repository. Provider-specific files such as [CLAUDE.md](CLAUDE.md) only add to these rules; they never relax them.

## Non-negotiable rules

1. **Never use Codex in the corporate profile** — not as a provider, not as a model routed through another provider, not as a fallback. See [ADR-0001](docs/decisions/0001-explicit-allowlists-codex-forbidden-in-corporate.md).
2. **Deny by default.** A provider or model that is not on the active profile's explicit allowlist is forbidden.
3. **Never simulate an agent execution.** If a role agent cannot run, report it as unavailable. Never write its output yourself.
4. **Never store credentials or secrets** in the repository, in task prompts, or in evidence files.
5. **Read-only instructions are not a security barrier.** Do not claim a role is read-only unless permissions or a sandbox enforce it. See [ADR-0005](docs/decisions/0005-least-privilege-and-security-layers.md).
6. **Git worktrees are not sandboxes.** They isolate Git state, not the filesystem, network, or credentials.
7. **No remote operations** (remote creation, push, PR) without explicit human authorization for that operation.
8. **Do not modify global configuration** of T3 Code, Claude Code, or Cursor from this repository's workflows.
9. **Distinguish evidence levels** in every report: *verified* (observed), *documented* (stated by a tool or doc, not exercised), *not available*.

## Working conventions

| Topic | Convention |
|-------|------------|
| Language of technical artifacts | English |
| Commits | Conventional Commits; one reviewable unit per commit |
| Decisions | Record significant decisions as ADRs in [docs/decisions/](docs/decisions/) |
| Evidence | Store verification results in [docs/evidence/](docs/evidence/) with date and evidence level |
| Scope | Work only inside the current milestone (see [ROADMAP.md](ROADMAP.md)); do not start the next one without approval |

## Stack

TypeScript · Node.js · Zod · Vitest (installed in SEO-004, exact versions, install scripts disabled via `.npmrc`). Run `npm run typecheck` and `npm run test:coverage` before committing code. See [ARCHITECTURE.md](ARCHITECTURE.md#proposed-technology).
