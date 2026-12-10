# ADR-0003: Profile selection bounded by a local environment ceiling

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D03 (SEO-001)

## Context

The same package runs on personal and corporate machines. Relying only on a per-run choice lets a user (or an agent) pick the personal profile on a corporate machine.

## Decision

- Each environment has a **local configuration** that defines its permission ceiling (allowed profiles, providers, models, runtime modes). It lives outside the repository.
- Each run **explicitly selects** a profile.
- Effective permissions are the **intersection** of the environment ceiling and the selected profile. A profile can never widen the ceiling.
- Missing or invalid configuration means deny.

## Consequences

- A corporate machine can be configured so the personal profile is unavailable there.
- The location and format of the local configuration are defined in SEO-003 and must not require modifying global T3 Code, Claude, or Cursor configuration.

## Open points

- Protecting the local configuration from modification by agents is tied to Q2 and Q5.
