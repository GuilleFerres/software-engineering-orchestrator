# ADR-0005: Least privilege; permissions, sandbox, and Git isolation are distinct

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D05 (SEO-001)

## Context

SEO-000 documented that narrow runtime modes pause for approval but are not read-only, and that worktrees isolate Git state only. Prompt instructions such as "do not modify files" are not enforced by anything.

## Decision

- Apply the **principle of least privilege** to every role and delegation.
- **Read-only instructions are not a security barrier.** They are never counted as a control.
- Treat **permissions** (runtime modes, tool access), **sandbox** (OS/process/network boundaries), and **Git isolation** (worktrees) as separate layers. See [security-layers.md](../architecture/security-layers.md).

## Consequences

- Reports state the enforcing layer for each guarantee, or say "by instruction only".
- Roles that should not write must get the narrowest verified runtime mode available.

## Open points

- Effective read-only guarantees (Q5).
