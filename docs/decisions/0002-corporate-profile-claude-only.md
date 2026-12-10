# ADR-0002: Corporate profile allows only explicitly authorized Claude models

- **Status:** Accepted
- **Date:** 2026-12-10
- **Source:** D02 (SEO-001)

## Context

The `cursor` provider exposes Cursor Auto, Composer, GPT, Grok, and Claude models. Corporate authorization for most of them is unconfirmed. The instance is displayed as "Grok Build", and its real backend is unverified.

## Decision

- Initially, the corporate profile allows only Claude models that are expressly authorized and listed by exact model ID.
- Cursor Auto (`auto-smart`, `default`), Composer, GPT, and Grok models are blocked until their corporate authorization is confirmed.
- The Cursor instance displayed as "Grok Build" is pending verification and is not allowed in the corporate profile until verified.

## Consequences

- In the corporate profile, Claude models are reached through the `claudeAgent` provider only, until the Cursor instance is verified and authorized.
- Routing in corporate has fewer options; this is accepted.

## Open points

- Q3 (identity of "Grok Build") and Q4 (corporate authorizations) in [open-questions.md](../architecture/open-questions.md).
- Whether Claude models served through Cursor count as authorized is a separate decision (data path differs).
