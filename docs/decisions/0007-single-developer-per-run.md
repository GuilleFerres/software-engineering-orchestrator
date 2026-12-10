# ADR-0007: One Developer per run initially

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D07 (SEO-001)

## Context

Parallel writers need disjoint edit surfaces, merge strategy, cancellation, and recovery — none of which exist yet.

## Decision

- Initially, each run uses **a single Developer**.
- Parallelism is introduced later (SEO-009) and will be **bounded** by policy.

## Consequences

- Simpler first workflows (SEO-008) and clearer audit trails.
- Reviewer and QA may run after the Developer; concurrency among read-oriented roles is also deferred until SEO-009.
