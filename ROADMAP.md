# Roadmap

Each milestone ends with a report and requires explicit human approval before the next one starts.

| ID | Milestone | Status |
|----|-----------|--------|
| SEO-000 | Capability discovery | ✅ Done — [evidence](docs/evidence/SEO-000-capability-discovery.md) |
| SEO-001 | Repository foundations | ✅ Done (this commit) |
| SEO-002 | Real test of delegation, permissions, and worktrees | ✅ Done — [evidence](docs/evidence/SEO-002/SUMMARY.md) |
| SEO-003 | Architecture and contracts | ✅ Done — [roles](docs/architecture/roles.md), [contracts](docs/architecture/contracts.md), [policy design](docs/architecture/policy-design.md) |
| SEO-004 | Policy Engine | ✅ Done — [evidence](docs/evidence/SEO-004-policy-engine.md) |
| SEO-005 | Provider router | 🚧 In progress — [design](docs/architecture/router-design.md), [evidence](docs/evidence/SEO-005-provider-router.md) |
| SEO-006 | Orchestrator skill | Planned |
| SEO-007 | Audit workflow | Planned |
| SEO-008 | Development workflow | Planned |
| SEO-009 | Parallelism, cancellation, and recovery | Planned |
| SEO-010 | Portability and installation | Planned |
| SEO-011 | Security and validation | Planned |

## Milestone intent

| ID | Outcome |
|----|---------|
| SEO-002 | Turn *documented* capabilities into *verified* or *not available*: delegate a trivial task per allowed provider, observe isolation and runtime modes, cancellation, and recovery. Resolves several [open questions](docs/architecture/open-questions.md). |
| SEO-003 | Role definitions, Zod contracts for task input/output, profile and policy schemas. |
| SEO-004 | Deterministic TypeScript Policy Engine with deny-by-default allowlists and full test coverage. |
| SEO-005 | Role → provider/model/options routing per profile, including per-provider option translation. |
| SEO-006 | Orchestrator skill as the entry point of the reusable package. |
| SEO-007 | Read-only audit workflow (Architect + Code Reviewer). |
| SEO-008 | Development workflow: Architect → Developer (worktree) → Code Reviewer → QA Engineer, one Developer per run. |
| SEO-009 | Bounded parallelism, cancellation, and recovery of delegated tasks. |
| SEO-010 | Packaging and installation in other projects and environments. |
| SEO-011 | Security validation, bypass tests, and final hardening. |
