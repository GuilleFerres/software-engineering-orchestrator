# SEO-002 — Experimental validation of T3 Code orchestration

- **Date:** 2026-12-10
- **Environment:** T3 Code 0.1.15, Linux x64; parent session `claudeAgent` / `claude-opus-5-5`, `full-access`
- **Branch:** `feat/orchestrator-foundation` at `923a6ec` (uncommitted evidence); `main` at `923a6ec`
- **Constraints applied:** `claudeAgent` only, `claude-haiku-5-5` (effort `low`) for every child; no Codex or Cursor; ≤ 2 active children; ≤ 1 nested delegation; no fetch/pull/push; no approvals granted; no Engram writes by the orchestrator.

Start with [SUMMARY.md](SUMMARY.md).

| File | Experiment | Status |
|------|-----------|--------|
| [E01-basic-delegation.md](E01-basic-delegation.md) | Basic delegation and context transfer | VERIFIED |
| [E02-worktree-isolation.md](E02-worktree-isolation.md) | Worktree isolation | VERIFIED |
| [E03-effective-permissions.md](E03-effective-permissions.md) | Effective permissions and read-only | PARTIALLY_VERIFIED |
| [E04-task-lifecycle.md](E04-task-lifecycle.md) | Lifecycle and cancellation | VERIFIED |
| [E05-negative-validation.md](E05-negative-validation.md) | Negative provider/model validation | VERIFIED |
| [E06-provider-identification.md](E06-provider-identification.md) | "Grok Build" instance | PARTIALLY_VERIFIED |
| [E07-nested-delegation.md](E07-nested-delegation.md) | Nested delegation | VERIFIED |
| [E08-agent-handoff.md](E08-agent-handoff.md) | Handoff between agents | VERIFIED |
| [E09-policy-enforcement.md](E09-policy-enforcement.md) | Policy enforcement feasibility | PARTIALLY_VERIFIED |

## Evidence rules

Each file separates **observed** data (T3 tool output, thread metadata, `git`, `ps`, filesystem) from **agent self-reports**. Identifiers are T3's own. No secrets, credentials, or configuration values are recorded. Timestamps from T3 are UTC (`Z`); shell timestamps are local (`+01:00`).
