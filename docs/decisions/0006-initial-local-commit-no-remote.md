# ADR-0006: Initial local commit on `main`; no remote, no push

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D06 (SEO-001)

## Context

`delegate_task` with `isolation: "worktree"` creates a checkout from the parent commit. The repository had no commits, so worktree isolation was impossible.

## Decision

- Create one local initial commit on `main` containing only repository foundations: `chore: initialize software engineering orchestrator`.
- Do not create a remote and do not push.
- Further work happens on feature branches (first: `feat/orchestrator-foundation`); no more commits on `main` without approval.

## Consequences

- Worktree-based delegation becomes testable in SEO-002.
- Worktrees created from origin by default (`newWorktreesStartFromOrigin: true`) must use the local base, because there is no remote.
