# ADR-0001: Explicit allowlists, deny by default; Codex forbidden in corporate

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D01 (SEO-001)

## Context

SEO-000 verified that a Codex model (`gpt-5.3-codex`) is reachable through the `cursor` provider even though the Codex CLI is not installed. Blocking the `codex` provider alone, or filtering model names by pattern, would miss renamed, aliased, or newly added models.

## Decision

- Codex is forbidden in the corporate profile, both as a direct provider and through any other provider, and never as a fallback.
- Authorization uses **explicit allowlists** of provider instances and of **exact model IDs per provider**. Anything not listed is denied.
- Name filtering (for example `/codex/i`) may exist only as an additional defensive check, never as the primary control.

## Consequences

- New models offered by a provider are blocked until someone adds them to an allowlist.
- Allowlists must be maintained per profile and per environment.
- Pre-flight checks compare `orchestrator_capabilities` output against the allowlist and refuse to run on mismatch.

## Open points

- Enforcement is not effective until Q1/Q2 in [open-questions.md](../architecture/open-questions.md) are resolved.
