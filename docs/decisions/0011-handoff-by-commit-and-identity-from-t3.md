# ADR-0011: Hand work over as commits; read identity from T3, not from agents

- **Status:** Proposed
- **Date:** 2026-12-14
- **Source:** SEO-002 findings (E01, E02, E06, E08); SEO-003 design

## Context

Children receive only the `task` text plus T3's role preamble (E01). Worktrees start from the local parent HEAD and do not contain the parent's uncommitted edits (E02). A reviewer in its own worktree read an exact commit through the shared object store (E08). T3 reports `executedModel` and thread lineage (E01, E07). Agent-written text can be wrong or invented.

## Decision

1. **Work moves between roles as a Git SHA** (`baseSha`, `reviewSha`, `headSha`) plus local ref names, never as a description of uncommitted state or pasted file contents.
2. **Provider, model, and lineage come from T3** (`executedModel`, `providerInstanceId`, `threadId`, `parentThreadId`), never from an agent's own report.
3. **Agent output is parsed against closed (`strict`) Zod contracts.** A parse failure is `invalid_output`, not a partial success.
4. **The orchestrator verifies Git claims itself** before the next handoff: `headSha` resolves and descends from `baseSha`; `reviewedSha`/`testedSha` equal the requested `reviewSha`.
5. **The branch name recorded is the one T3 actually created** (`t3/<slug>`), not the requested one.
6. Attribution trailers such as `Co-Authored-By` are allowed in commit messages and are not treated as violations.

## Consequences

- Developer work must be committed before review; uncommitted work is lost to the next role.
- Handoffs are reproducible from Git alone.
- Contracts are bound to T3's observed fields and must be rechecked on T3 upgrades (the runtime was a compiled binary, version 0.1.15, source not consulted).

## Open points

- Whether a reviewer can check out the reviewed SHA inside its worktree was not exercised (E08 used the object store only).
- Q6 is answered for context transfer; the format may evolve with SEO-005/006.
