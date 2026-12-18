# ADR-0012: One route per role and profile, no fallback, router grants nothing

- **Status:** Proposed
- **Date:** 2026-12-18
- **Source:** SEO-005; builds on ADR-0001, ADR-0004, ADR-0010

## Context

The router (ADR-0004) binds roles to providers at run time. A route could be an ordered preference list that skips unavailable providers, or a single choice. [policy-design.md](../architecture/policy-design.md) already states that a denied request is never retried with another provider or model, and ADR-0001 forbids Codex in corporate "not as a fallback". The T3 catalog shows that option ids differ per provider and model (`effort`, `reasoning_effort`, `optimize_for`), and that children inherit the parent's options.

## Decision

1. **One route per role per profile.** No ordered alternatives. If the route is denied by policy or unavailable in the catalog, the result is `no-route` with reasons.
2. **The router selects; it does not authorize.** It uses the same `checkRequested` as the pre-flight, and its output still passes `evaluateRequest`.
3. **A routing table is local configuration for one profile** and is rejected if its profile differs from the effective policy's. A corporate table cannot contain a `codex` route.
4. **Routes hold an abstract reasoning level**, translated to the option id and value the catalog lists for the model. Only reasoning is translated; cost and behaviour options keep model defaults.
5. **Options are always sent explicitly** (an empty object clears inherited ones), so behaviour does not depend on the parent thread.
6. **Identity is `(providerInstanceId, driverKind, model)`**; display labels are never used.

## Consequences

- A temporary outage of the chosen provider stops that role instead of silently using another provider. Operators change the table deliberately.
- The corporate profile cannot reach Codex through a table, a fallback or a catalog entry.
- Adding a provider needs both a new `DriverKind` and an explicit table and allowlist entry.
- `TaskRequest.requested.effort` was replaced by an `options` map to match T3's `delegate_task` target options. Nothing consumed `effort` yet.

## Open points

- Whether a bounded fallback list is wanted later (would need its own decision and tests that no fallback crosses the allowlist).
- Verify on a real run that T3 accepts translated options and that an empty object clears inherited ones.
