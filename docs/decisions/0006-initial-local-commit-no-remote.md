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

## Clarification (2026-12-10, SEO-002)

The original decision above is preserved unchanged. This section records a later observation and decision.

- **Observed:** after the initial commit, `git remote -v` showed a remote `origin` pointing to `https://github.com/GuilleFerres/software-engineering-orchestrator.git`. It was not present during SEO-000. The actor that created it is **not attributed**: there is no evidence of who or what added it.
- **Decided by the project owner:** keep `origin` as the official destination of the project.
- **Still in force:** the existence of `origin` does **not** authorize publishing. No fetch, pull, or push without explicit approval. `main` stays at the initial commit.
- **Consequence:** `origin` has no fetched refs (`refs/remotes/origin/*` is empty), so experimental and delegated worktrees must keep using **local** references as their base.
