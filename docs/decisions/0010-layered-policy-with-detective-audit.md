# ADR-0010: Layered policy with detective audit; no single mandatory gate

- **Status:** Proposed
- **Date:** 2026-12-14
- **Source:** SEO-002 findings (E03, E05, E07, E09); SEO-003 design

## Context

[ADR-0001](0001-explicit-allowlists-codex-forbidden-in-corporate.md) requires deny-by-default allowlists and a hard Codex prohibition in the corporate profile. SEO-002 verified that T3 Code offers no interception point for delegation, no per-delegation tool restriction, and no depth limit; children inherit the parent's runtime mode and have the T3 delegation tools pre-approved; T3 checks that a model exists, not that it is authorized (E05, E07, E09).

## Decision

1. Do **not** claim a single mandatory Policy Engine gate. Build **layers** and label each as preventive, detective, or advisory: environment provider disabling (L0), deterministic pre-flight (L1), Claude Code deny rules or hooks if verified (L2), mandatory post-run audit (L3), instructions (L4, never counted), and a custom MCP intermediary if feasible (L5). See [policy-design.md](../architecture/policy-design.md).
2. The **Policy Engine is a pure deterministic TypeScript function** over `(effective policy, request, run state)`; it makes no model call.
3. The **post-run audit is mandatory** for every task and reads provider, driver, `executedModel`, and thread lineage from T3, never from agent text.
4. Reports state **which layer** backs each guarantee; an unverified layer is reported as "Not verified".
5. In the corporate profile the **Codex driver is blocked at L0, L1, and L3**. The Cursor driver stays denied until Q3 and Q4 are answered by a human.

## Consequences

- A bypass of L1 is **detected, not prevented**. The corporate Codex prohibition depends on L0 (provider not available), which is unverified against re-enabling (Q9).
- Runs must stop on any audit violation and ask a human.
- Cost: an extra audit step per task and a thread walk per run.

## Open points

- Q2 and Q9: can direct calls or configuration tools be blocked or removed for children?
- Whether Claude Code deny rules override the injected `--allowedTools` (to test in SEO-004 / SEO-011).
- Q4: the exact authorized corporate models.
