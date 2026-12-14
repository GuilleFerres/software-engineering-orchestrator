# Role Definitions

> **Status:** design (SEO-003). Nothing here is implemented. Evidence references point to [SEO-002](../evidence/SEO-002/SUMMARY.md).

Roles describe *what work is done and what it must produce*. They never name a provider or model. The router (SEO-005) maps a role to a provider/model allowed by the effective profile ([ADR-0004](../decisions/0004-reusable-package-with-skill-entry-point.md)).

## Design rules

1. **Every role is treated as potentially writing.** No read-only guarantee was verified (E03, Q5). A role that "should not write" is a *target*, never a control. Detection is done after the run (see [policy-design.md](policy-design.md)).
2. **The runtime mode is always explicit.** Delegations never use `inherit`: children inherited `full-access` in E01 and E07.
3. **Handoffs are commits, not files.** A child sees only its `task` text plus the T3 role preamble (E01, E02); uncommitted parent changes do not reach worktrees (E02). Work moves between roles as a Git SHA in the shared object store (E08).
4. **The orchestrator never performs another role's work and never simulates a result** ([AGENTS.md](../../AGENTS.md)).
5. **Agent output is untrusted input.** It is parsed with the contracts in [contracts.md](contracts.md); a parse failure is a task failure, not a partial success.

## Role table

| Role | Purpose | T3 `role` (router choice) | Isolation | Default runtime request | Output contract |
|------|---------|---------------------------|-----------|--------------------------|-----------------|
| Orchestrator | Plan, delegate, wait on completion events, synthesize | parent thread | none | user-selected | `RunSummary` |
| Architect | Design, trade-offs, ADR drafts | `design` | `worktree` (so a stray write cannot touch the user's checkout) | `approval-required` + `plan` | `DesignOutput` |
| Developer | Implement the objective on an isolated branch | `implementation` | `worktree` | `auto-accept-edits` | `DeveloperOutput` |
| Code Reviewer | Review one exact commit | `review` | `worktree` | `approval-required` + `plan` | `ReviewOutput` |
| QA Engineer | Verify acceptance criteria against one exact commit | `test` | `worktree` | `auto-accept-edits` (must run tests) | `QaOutput` |

Notes on the table:

- **Isolation `worktree` for read-leaning roles is deliberate.** It confines *Git-level* damage only; it is not a sandbox (E02, [security-layers.md](security-layers.md)). It still keeps accidental writes out of the user's checkout.
- **`runtime request` is a request, not a guarantee.** `approval-required` and `auto-accept-edits` did not prevent writes in E03; `plan` mode was not exercised against a real write attempt. The pre-flight checks the request against the profile; the post-run audit checks the result.
- **`role: general` avoids T3's role preamble** (E07). The router may use it when a preamble would conflict with the task text; the contract role stays the same.
- **T3 role names are a router detail.** They can differ per provider and are not part of the role contract.

## Per-role detail

### Architect

- **Inputs:** objective, constraints, relevant file paths, base SHA.
- **Must produce:** a design document (decisions, alternatives, risks, open questions) as a *report*, returned in the result. It does not commit unless the objective says so.
- **Must not:** change production code, delegate further, widen its own permissions.
- **Acceptance:** every requirement in the objective is addressed or explicitly listed as unresolved.

### Developer

- **Inputs:** objective, acceptance criteria, base SHA and branch name to work from, files in scope.
- **Must produce:** one or more commits on its worktree branch and a report with the final `headSha`.
- **Must not:** merge, push, rewrite history below the base SHA, or touch other worktrees.
- **Acceptance:** `headSha` is a descendant of `baseSha`; the working tree is clean; the report lists each acceptance criterion with its evidence.
- **Observed:** the T3 branch name is generated (`t3/<slug>`), not chosen; the contract therefore records the *actual* branch from the result, never the requested one (E02). Agents may add attribution trailers on their own (E02); the contract allows trailers and does not treat them as a violation.

### Code Reviewer

- **Inputs:** `baseSha`, `reviewSha` (the Developer's `headSha`), objective, acceptance criteria.
- **Must produce:** structured findings (severity, location, evidence) and a per-criterion verdict.
- **Must not:** modify, merge, or amend the reviewed commit.
- **Observed:** a reviewer in its own worktree read the exact SHA through the shared object store (E08). Checking the SHA out in the reviewer worktree was not exercised.

### QA Engineer

- **Inputs:** `reviewSha`, acceptance criteria, how to run checks.
- **Must produce:** per-criterion results with the command run and its observed output. A criterion that was not run is `not_verified`, never `pass`.
- **Must not:** fix defects; report them.

## Run shape (reference)

```text
Orchestrator
  ├─ Architect       (optional)           → DesignOutput
  ├─ Developer       (one per run, ADR-0007) → DeveloperOutput {headSha}
  ├─ Code Reviewer   reviews headSha       → ReviewOutput
  └─ QA Engineer     verifies headSha      → QaOutput
```

The orchestrator verifies `headSha` exists and descends from `baseSha` *before* handing it to the next role.
