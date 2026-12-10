# ADR-0004: Reusable package with a skill as entry point; provider-independent roles

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D04 (SEO-001)

## Context

The orchestrator must work across projects, languages, and environments without being copied into each consumer.

## Decision

- The orchestrator is a **reusable package**, independent of any consuming project.
- A **skill** is the entry point that agents load to start orchestration.
- **Roles are independent of providers and models**; the router binds them at run time.

## Consequences

- No consumer-specific code, framework, or language assumptions in the package.
- Role definitions cannot use provider-specific features as their only implementation.

## Open points

- The real installation mechanism for skills and workflows in T3 Code across providers (Q7).
