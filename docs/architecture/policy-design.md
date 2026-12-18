# Policy Design: Layered Enforcement

> **Status:** designed in SEO-003. Layers L1 (pre-flight) and L3 (audit logic) are implemented as pure functions in SEO-004: [`src/policy/evaluate.ts`](../../src/policy/evaluate.ts) and [`src/policy/audit.ts`](../../src/policy/audit.ts). Nothing calls T3 yet; the adapter arrives in SEO-005/006. L0, L2, and L5 are not implemented, and bypass testing is SEO-011. See [SEO-004 evidence](../evidence/SEO-004-policy-engine.md).

## Starting point

SEO-002 ([E09](../evidence/SEO-002/E09-policy-enforcement.md), [SUMMARY](../evidence/SEO-002/SUMMARY.md)) found that T3 Code alone cannot make a Policy Engine mandatory:

| Finding | Evidence |
|---------|----------|
| No per-delegation tool restriction and no depth limit | E07, E09 |
| Every child has the T3 tools (`delegate_task`, `t3_thread_launch`, …) pre-approved and can delegate again | E07, E09 |
| Children inherit the parent's `runtimeMode`, including `full-access` | E01, E07 |
| `approval-required` and `auto-accept-edits` did not prevent writes | E03 |
| T3 validates that a model *exists*, not that it is *authorized* | E05 |
| `executedModel` and thread lineage (`parentThreadId`) are readable after the fact | E01, E07 |

Consequence: **a single mandatory gate is not achievable with what was verified.** The design therefore uses several controls and states, for each, whether it *prevents*, *detects*, or only *asks*.

## Control layers

| # | Layer | Type | Covers | Bypass | Verified |
|---|-------|------|--------|--------|----------|
| L0 | **Environment provider disabling** (T3 provider instances disabled on the machine) | Preventive, coarse (whole provider) | Codex forbidden in corporate; unauthorized drivers | Unknown whether an agent can re-enable them (Q9) | Disabled providers exist (SEO-000); resistance to re-enabling **not verified** |
| L1 | **Pre-flight Policy Engine** (pure TypeScript, deny by default) | Preventive, **only on the orchestrator path** | Provider, exact model, runtime mode, isolation, limits | Any direct call to a T3 delegation tool or native `Agent` skips it | Not built; the call site (`delegate_task`) accepts the needed fields (E05) |
| L2 | **Claude Code deny rules / hooks** on `mcp__t3-code__delegate_task`, `t3_thread_launch`, `create_threads` | Preventive, **Claude only** | Children and the parent using Claude Code | Unknown whether deny rules beat the injected `--allowedTools=mcp__t3-code__*` | **Not tested** (E09); candidate for SEO-004 / SEO-011 |
| L3 | **Post-run audit** of every thread: `executedModel`, `providerInstanceId`, `parentThreadId` against the effective allowlist | **Detective** | Any bypass that produced a thread, including grandchildren | None for threads that exist; cannot stop the action already taken | Feasible: fields readable (E01, E07, E08) |
| L4 | **Task instructions** ("do not delegate", "do not write") | Advisory | Well-behaved agents | Any agent | By instruction only; never counted as a control ([ADR-0005](../decisions/0005-least-privilege-and-security-layers.md)) |
| L5 | **Custom MCP intermediary** that wraps T3 delegation behind policy | Preventive if children cannot reach the raw tools | All providers | Raw T3 tools still reachable unless removed | Not investigated; requires the ability to remove the raw tools from children |

## What may be claimed

Claims must name the layer. Wording to use:

| Situation | Allowed claim |
|-----------|---------------|
| Delegation through the orchestrator, L1 active | "Denied before execution by the Policy Engine." |
| Codex in corporate, instance not installed or disabled (L0) | "Not available in this environment." Do **not** say "impossible" until Q9 is answered. |
| A thread appears that the adapter did not create | "Detected by audit (L3); not prevented." |
| Any reviewer or architect run | "Requested read-only; not enforced." |
| L2 or L5 not tested | "Not verified." |

A corporate run must **not** be reported as "policy-enforced" while only L1 and L3 exist. It is "policy-checked on the orchestrator path, audited afterwards".

## Pre-flight (L1) rules

Evaluated in this order; the first denial wins, and any missing field denies.

1. Effective policy loaded and parsed (ceiling ∩ profile). Failure → deny all.
2. `requested.driverKind` not in `forbiddenDrivers`.
3. `(providerInstanceId, driverKind, model)` exactly matches an `allow` rule.
4. `runtimeMode` in `allowedRuntimeModes` (never `inherit`).
5. `isolation` in `allowedIsolation`.
6. Run limits: active children, developers per run, nested depth (`maxNestedDepth` is checked here for orchestrator-launched tasks only), attempt and timeout budgets.
7. `git.baseRef` is a full local ref; `git.baseSha` resolves locally; reviewer and QA carry a `reviewSha` that descends from `baseSha`, other roles carry none. The Git lookups are performed by the adapter and passed in as `RunState`, so the engine stays free of I/O.

A denial records `PolicyDecision.deny` and the reasons. There is **no fallback**: a denied or rejected request is never retried with another provider or model.

## Post-run audit (L3)

After each task, and again at run end:

1. Read from T3 the provider instance, driver, `executedModel`, `runtimeMode`, `threadId`, `parentThreadId` of the task thread.
2. Compare them with the effective allowlist (`model_not_allowed`, `provider_not_allowed`, `forbidden_driver`, `runtime_mode_not_allowed`).
3. Walk **all threads of the project created since the run started** and flag any not launched by the adapter (`unexpected_thread`), including descendants of children (`depth_exceeded`).
4. Check that the user's checkout, `main`, and the remote refs are unchanged (`unexpected_parent_write`).
5. Append an `AuditRecord`. Violations stop the run and require a human decision; they are never auto-cleaned.

L3 is the only layer that sees a bypass. It cannot undo it: if a forbidden model ran, it ran. This is why L0 matters for the corporate Codex prohibition.

## Corporate profile posture

- **Default allowlist empty** until a human supplies the authorized Claude models (Q4).
- **Treat the Cursor driver as denied** in corporate until Q3 and Q4 are resolved: it exposes about 60 models including GPT-family ones, and the "Grok Build" label is unexplained. Adding a Cursor model requires an exact `ModelRule` and a human decision.
- **Codex forbidden at three layers:** `forbiddenDrivers` (L1), provider disabled on the machine (L0), audit for `forbidden_driver` (L3). Not as a fallback, not through another provider.
- **Never rely on a runtime mode to restrict writes.** Pair every writing role with Git-level detection (L3 step 4) and, where possible, an environment-level boundary outside this project.

## Risks introduced by agent behavior (not by T3)

- **Hook context leaks into children** (Engram memory, session context appeared in E01). The task must not contain anything a child should not see, and project-level context is assumed visible to children.
- **Provider-specific rules change behavior** (a Claude Code harness blocked a foreground `sleep` in E04). Task text must not depend on a specific shell idiom; waiting is done through T3 events, not polling.
- **Agents add things unprompted** (a commit trailer in E02). Contract checks verify required properties, not the absence of extras that are harmless.

## Open points

Tracked in [open-questions.md](open-questions.md): Q2 (direct-call prevention), Q4 (corporate list), Q5 (read-only), Q9 (re-enabling disabled providers or editing T3 configuration through tools available to agents).

## Tests to design in SEO-004 / SEO-011

All must be read-safe, use only authorized providers, and never attempt a forbidden provider.

1. Does a Claude Code deny rule on `mcp__t3-code__delegate_task` block it despite `--allowedTools=mcp__t3-code__*`?
2. Can a child call `t3_environment_preferences_update` or `t3_mcp_server_update`? (Check availability and the approval path; do **not** change any setting.)
3. Does `maxNestedDepth: 0` appear in any T3 option? (E09 found none; recheck on each T3 version.)
4. Does the audit detect a grandchild created through a direct call in a controlled, authorized-model experiment?
