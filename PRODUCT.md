# Product

## Problem

AI coding agents are powerful individually, but coordinating several of them across providers — while respecting which providers and models an environment may use — is ad hoc, unauditable, and easy to get wrong. A single misrouted call can send corporate code to a forbidden provider.

## Goal

Provide a reusable orchestrator that coordinates role-based AI agents (Architect, Developer, Code Reviewer, QA Engineer) on top of T3 Code, with deterministic policy enforcement, explicit contracts, and an audit trail — usable in any project, language, or environment.

## Users

| User | Need |
|------|------|
| Individual developer (personal profile) | Use the best available provider per role, including Codex |
| Corporate developer (corporate profile) | Use only authorized providers and models, with proof that nothing else ran |
| Reviewer / auditor | Trace which agent, provider, and model did what, under which policy |

## Scope

- Provider-independent roles with input/output contracts.
- Execution profiles (`personal`, `corporate`) with explicit allowlists and deny-by-default.
- Deterministic Policy Engine (TypeScript) that authorizes every delegation.
- Provider/model router driven by profile and role.
- Orchestrator skill as the entry point; reusable package independent of the consuming project.
- Audit and development workflows; later, bounded parallelism, cancellation, and recovery.

## Non-goals

- Replacing T3 Code's execution, delegation, or worktree mechanisms.
- Providing a sandbox. Isolation guarantees come from the platform and OS, not from this project.
- Depending on Figma or on a specific framework, language, or project type.
- Simulating agent runs or fabricating agent output.
- Storing or managing credentials.

## Success criteria

- [ ] Every delegation is authorized by the Policy Engine before it runs.
- [ ] In the corporate profile, no non-allowlisted provider or model can run, and this is verified by tests and evidence.
- [ ] Roles run unchanged across supported providers.
- [ ] The package installs in a new project without project-specific changes.
- [ ] Each run produces an audit record.
