# SEO-005 — Provider router evidence

**Date:** 2026-12-18. **No agent was executed in SEO-005**: no `delegate_task` call, no thread created, no provider configuration read or changed. The only T3 interaction was one read of `orchestrator_capabilities` (catalog) and the tool schema of `delegate_task`.

## Observed (verified, read from T3 tools)

| Fact | Source |
|------|--------|
| `delegate_task` `role` accepts `implementation`, `research`, `review`, `design`, `test`, `general` | tool schema |
| `delegate_task` `target.options` is a map `{id: string \| boolean}`; "given values override inherited; `[]` or `{}` clears" | tool schema (the clearing behaviour is documented, not exercised) |
| The parent's options are inherited: `inheritedOptions: [{id: "effort", value: "high"}]` in the capabilities output | `orchestrator_capabilities` |
| `claudeAgent` models list `effort` (`low … ultrathink`), `ultracode`, and on some models `fastMode` | catalog |
| `cursor` models differ: `grok-4.7` uses `reasoning_effort` and `contextWindow`; `grok-4.6` and the Claude models use `effort`; `auto-smart` has `optimize_for` only; `composer-2.5` and `default` have no reasoning option | catalog |
| Cursor Claude models do not offer `ultrathink` (`low … max`) | catalog |
| `codex`: "Provider executable is not installed", `canRunChildTask: false` | catalog |
| Other instances (`opencode`, `antigravity`, `fx`, `kiro`, `muse`, `pi`) are disabled and have driver kinds outside the closed `DriverKind` enum, so no table can route to them | catalog, `src/contracts/schemas.ts` |
| The catalog is a short list (`omittedModels: 10` for Claude, `49` for Cursor) | catalog |

## Implemented (verified by tests)

`npm run typecheck` and `npm run test:coverage`: 100 tests, 100% statements, branches, functions and lines.

| Behaviour | Test |
|-----------|------|
| Routed target carries T3 role, explicit modes, translated options | `routes a role and records…` |
| Same inputs give the same result | `is deterministic` |
| A routed request is allowed by `evaluateRequest` | `produces a request that the pre-flight allows` |
| Router denies what the policy denies (model, provider, mode, isolation, driver); profile-only or ceiling-only models are not routed | `denies at the router…`, `never routes a model that only…`, `denies a forbidden driver` |
| Codex: corporate table with codex is rejected; corporate never routes codex; personal routes it only if the policy allows | `never routes to codex…`, `allows codex routes only where…` |
| Deny-all policy, unknown role, invalid table, wrong profile, unconfigured role, bad catalog, missing provider/model, provider that cannot run children | `returns no route…` |
| Translation: option id choice, nearest level, tie to lower, out-of-scale values never chosen, no reasoning option ⇒ nothing sent | `translateReasoning` tests |
| Display label does not decide identity | `does not use the display label…` |

## Not verified

- T3 accepting a translated option on a real run, other than `effort` on `claudeAgent` (SEO-002 E05b).
- `{}` clearing inherited options.
- Cursor was not executed; its option ids come from the catalog only.
- The corporate routing table: no authorized models are known (Q4), so none exists.
- Q3 (identity of "Grok Build") is unchanged. The router ignores the label.
