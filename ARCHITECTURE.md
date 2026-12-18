# Architecture

The orchestrator is a thin, deterministic coordination layer on top of T3 Code. T3 Code runs agents; the orchestrator decides *which* agent may run, *where*, *with what*, and *records* what happened.

> **Status:** target architecture. Nothing here is implemented yet. Components marked *planned* arrive in the milestones listed in [ROADMAP.md](ROADMAP.md).

## Principles

1. T3 Code provides native execution and delegation infrastructure.
2. The orchestrator provides roles, planning, contracts, policies, routing, and audit.
3. The AI reasons; the policy layer authorizes operations.
4. The Policy Engine is deterministic and implemented in TypeScript.
5. Enforcement is not claimed until it is verified that delegation tools cannot bypass policy.
6. Personal and corporate profiles are separate.
7. No credentials in the repository.
8. No dependency on Figma or on a specific framework, language, or project type.
9. Git worktrees are not sandboxes.
10. Agent executions are never simulated.

## Component view

```text
            ┌───────────────────────── Orchestrator package ──────────────────────────┐
 human ───► │ Orchestrator skill (entry point)                                         │
            │   │                                                                      │
            │   ▼                                                                      │
            │ Planner ──► Role definitions + Zod contracts                              │
            │   │                                                                      │
            │   ▼                                                                      │
            │ Router (role → provider, model, options)                                 │
            │   │                                                                      │
            │   ▼                                                                      │
            │ Policy Engine (deterministic, deny by default) ◄── environment ceiling   │
            │   │  authorize / deny                                 + selected profile │
            │   ▼                                                                      │
            │ Delegation adapter ─────────────────────────────► Audit log              │
            └───┼──────────────────────────────────────────────────────────────────────┘
                ▼
            T3 Code native: orchestrator_capabilities · delegate_task · task_status
                            task_cancel · threads · worktrees
                ▼
            Providers: Claude · Cursor · Codex (personal only)
```

| Component | Responsibility | Milestone |
|-----------|----------------|-----------|
| Role definitions | Provider-independent purpose, inputs, outputs, required permissions | SEO-003 |
| Contracts | Zod schemas for task input, task result, profile, policy | SEO-003 |
| Policy Engine | Authorize each delegation against environment ceiling and profile | SEO-004 |
| Router | Map role to provider/model/options; translate provider-specific options | SEO-005 |
| Orchestrator skill | Entry point; drives planning, delegation, synthesis | SEO-006 |
| Delegation adapter | The only component that calls T3 delegation tools | SEO-004–006 |
| Audit log | Append-only record of decisions, delegations, results | SEO-007 |

## Roles

| Role | Purpose | Planned T3 `role` | Planned isolation | Output |
|------|---------|-------------------|-------------------|--------|
| Orchestrator | Plan, delegate, wait on events, synthesize. Never performs another role's work. | parent thread | — | Run summary |
| Architect | Design, trade-offs, ADR drafts | `design` | shared checkout, least privilege | Design document |
| Developer | Implement in an isolated branch | `implementation` | worktree | Commits + report |
| Code Reviewer | Review the Developer's branch | `review` | worktree on Developer branch | Structured findings |
| QA Engineer | Verify acceptance criteria | `test` | worktree on Developer branch | Per-criterion results |

Detailed role definitions, contracts, and the layered policy design are in [roles](docs/architecture/roles.md), [contracts](docs/architecture/contracts.md), and [policy-design](docs/architecture/policy-design.md). SEO-002 verified that no role can be guaranteed read-only, so every role is treated as potentially writing.

## Profiles and the environment ceiling

```text
effective permissions = environment ceiling ∩ selected profile
```

- The **environment ceiling** comes from local environment configuration and is the maximum anything may do on that machine.
- The **profile** is selected explicitly per run and can only narrow the ceiling, never widen it.
- Both use **explicit allowlists** of providers and of exact model IDs. Anything not listed is denied.

See [ADR-0003](docs/decisions/0003-profile-selection-and-environment-ceiling.md).

## Native vs. ours

| Capability | T3 Code native | Orchestrator |
|------------|----------------|--------------|
| Run a child agent on a chosen provider/model | ✅ `delegate_task` | Decides whether it may |
| Status, cancellation | ✅ `task_status`, `task_cancel` | Tracks, records |
| Git worktree per child | ✅ `isolation: "worktree"` | Chooses per role |
| Provider/model discovery | ✅ `orchestrator_capabilities` | Pre-flight validation against policy |
| Provider/model allowlists | ❌ not found (SEO-000) | ✅ Policy Engine |
| Roles, contracts, routing, audit | ❌ | ✅ |

## Security layers

Permissions, sandbox, and Git isolation are different things. See [docs/architecture/security-layers.md](docs/architecture/security-layers.md).

## Proposed technology

Not installed yet. Installation happens in the milestone that first needs it.

| Technology | Use | Why |
|------------|-----|-----|
| TypeScript | Policy Engine, router, contracts | Static types for policy data; same ecosystem as T3 Code tooling |
| Node.js (LTS) | Runtime | Ubiquitous on developer machines; no extra runtime for consumers |
| Zod | Contracts and validation | Runtime validation and inferred static types from one schema; parse untrusted agent output safely |
| Vitest | Tests | Fast, TypeScript-native, no transpile config |
| T3 Code | Execution and delegation | Native provider-independent delegation (D08) |
| Git worktrees | Isolation of modifications | Native in T3 delegation; isolates Git state only |

Alternatives considered:

| Alternative | Reason not chosen |
|-------------|-------------------|
| Python + Pydantic | Viable, but adds a second runtime next to Node-based tooling |
| JSON Schema + Ajv | Good for interoperability; Zod can export JSON Schema later if needed |
| Jest | Heavier TypeScript setup than Vitest |
| Claude `Workflow` as core | Claude-only; rejected by [ADR-0008](docs/decisions/0008-t3-native-orchestration-over-claude-workflow.md) |

## Further reading

- [docs/architecture/](docs/architecture/) — layer model, security layers, open questions.
- [docs/decisions/](docs/decisions/) — ADRs.
