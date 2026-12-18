# SEO-004: Policy Engine

- **Date:** 2026-12-18
- **Evidence level:** *verified* for the code behavior below (tests executed locally); *not verified* for enforcement against real T3 delegation.

## What exists

| Module | Layer | Behavior |
|--------|-------|----------|
| `src/contracts/schemas.ts` | contracts | Closed (`strictObject`) schemas: `ModelRule`, `Profile`, `EnvironmentCeiling`, `TaskRequest`, `PolicyDecision`, `Violation`. Corporate profiles must forbid `codex`; allow rules may not use a forbidden driver; no `inherit` runtime mode |
| `src/policy/effective.ts` | resolution | `ceiling ∩ profile`: exact-match allowlist intersection, union of forbidden drivers, intersection of modes and isolation, minimum of limits, deterministic SHA-256 policy hash. Any invalid input gives `deny-all` |
| `src/policy/evaluate.ts` | L1 pre-flight | Pure `evaluateRequest(policy, request, runState)`. Ordered rules, first denial wins, deny by default, extra hard-coded corporate Codex denial |
| `src/policy/audit.ts` | L3 audit | Pure `auditRun(policy, observation)`: detects forbidden driver, provider or model not allowed, runtime mode, unexpected threads, broken lineage, nested depth, and changes to the user's checkout, `main` or remote refs |

## Checks run

| Command | Result |
|---------|--------|
| `npm run typecheck` (`tsc --noEmit`, strict, `exactOptionalPropertyTypes`) | no errors |
| `npm run test:coverage` | 4 test files, 76 tests passed; statements, branches, functions and lines at 100% (thresholds enforced at 100% in `vitest.config.ts`) |

Pinned versions: zod 4.6.7, typescript 7.1.2, vitest 5.1.2, @vitest/coverage-v8 5.1.2, @types/node 26.6.12. `npm install` reported 0 vulnerabilities. Install scripts are disabled by `.npmrc`.

## Limits of this evidence

- **No agent was executed and no T3 tool was called.** The engine is pure and receives facts as input; whether the adapter reports them truthfully is untested.
- **Prevention is only on the orchestrator path.** A direct call to a T3 delegation tool still skips L1 ([ADR-0010](../decisions/0010-layered-policy-with-detective-audit.md), Q2). L3 detects such a thread afterward; it does not stop it.
- **Layers L0 (provider disabling), L2 (Claude Code deny rules) and L5 (MCP intermediary) are not implemented or tested.**
- **Audit completeness depends on the input.** `auditRun` can only judge threads it is given; listing every project thread created since the run started is the adapter's job.
- **Hashing and ordering are deterministic**, but no test compares hashes across machines or Node versions.
- **100% coverage shows every line and branch ran, not that the rules are complete.** Rule completeness comes from the design in [policy-design.md](../architecture/policy-design.md).

## Decisions made while implementing

| Decision | Reason |
|----------|--------|
| `baseRef` must be a full local ref (`HEAD`, `refs/heads/*`, `refs/tags/*`) | Short names like `origin/main` are ambiguous with local branches containing a slash |
| Git facts (`baseShaResolved`, `reviewShaDescendsFromBase`) are passed in as `RunState` | Keeps the engine free of I/O and deterministic |
| Nested depth: a direct child is depth 0; a grandchild is depth 1; `maxNestedDepth: 0` forbids grandchildren | Matches the contract wording "0 = children may not delegate" |
| Task result and audit-record schemas are not implemented yet | They are needed by the adapter (SEO-005/007), not by the engine |
