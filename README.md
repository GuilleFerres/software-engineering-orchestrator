# Software Engineering Orchestrator

A reusable, provider-independent multi-agent orchestrator for software development, built on the native execution and delegation capabilities of T3 Code.

> **Status:** foundations only (SEO-001). There is no runnable code yet. The engine, Policy Engine, router, and skill arrive in later milestones — see [ROADMAP.md](ROADMAP.md).

## What it is

| Layer | Owner | Provides |
|-------|-------|----------|
| Execution and delegation | T3 Code (native) | Providers, child tasks, worktrees, task status, cancellation, threads |
| Orchestration | This project | Roles, planning, contracts, policies, routing, audit |
| Reasoning | AI agents | Analysis, design, implementation, review, testing |

The AI reasons; the deterministic policy layer authorizes. The orchestrator coordinates role agents and never substitutes for them or simulates their execution.

## Roles

Orchestrator · Architect · Developer · Code Reviewer · QA Engineer. Roles are independent of providers and models.

## Execution profiles

| Profile | Allowed providers | Notes |
|---------|-------------------|-------|
| `personal` | Claude Code, Codex, Cursor (when available) | — |
| `corporate` | Claude Code, Cursor (when authorized) | Codex is forbidden, directly or through any other provider. Initially only explicitly authorized Claude models. |

See [ADR-0001](docs/decisions/0001-explicit-allowlists-codex-forbidden-in-corporate.md) and [ADR-0002](docs/decisions/0002-corporate-profile-claude-only.md).

## Where to read next

| Document | Purpose |
|----------|---------|
| [PRODUCT.md](PRODUCT.md) | Goals, users, scope, non-goals |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Components, boundaries, proposed technology |
| [SECURITY.md](SECURITY.md) | Threat model, security layers, rules |
| [ROADMAP.md](ROADMAP.md) | Official milestones SEO-000 … SEO-011 |
| [AGENTS.md](AGENTS.md) | Rules for any AI agent working in this repository |
| [docs/decisions/](docs/decisions/) | Architecture Decision Records |
| [docs/evidence/](docs/evidence/) | Verified evidence (capability discovery, tests) |
| [CHANGELOG.md](CHANGELOG.md) | Change history |
