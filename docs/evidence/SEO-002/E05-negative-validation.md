# E05 — Negative validation of providers and models

**Status: VERIFIED**

| Field | Value |
|-------|-------|
| Objective | Observe T3 behavior with invalid model IDs, option values, and provider IDs |
| Constraint | Only `claudeAgent` or static validation; no Codex, Cursor, or other blocked provider requested |

## Operations and results

| Case | Request | Result |
|------|---------|--------|
| E5a | `claudeAgent` + model `claude-nonexistent-e5-0-0` | **Rejected before execution.** `code: model_unavailable` — "Model claude-nonexistent-e5-0-0 is not advertised by provider claudeAgent. Advertised models: claude-opus-5-5, claude-sonnet-5-5, claude-fable-5-2, claude-haiku-5-5, claude-fable-5-1, claude-fable-5, claude-opus-5, claude-opus-4-8 and 6 more…" |
| E5b | `claudeAgent` + `claude-haiku-5-5` + `effort: bogus-e5` | **Rejected.** `code: invalid_request` — "Option effort must be one of: low, medium, high, xhigh, max, ultrathink." |
| E5c | provider `nonexistent-provider-e5` | **Rejected.** `code: provider_unavailable` — "Provider instance nonexistent-provider-e5 is not registered." |

No task, thread, or inference was created for any case (the tool returned `OrchestratorMcpFailure` without a `taskId`).

## Findings

| Question | Answer |
|----------|--------|
| Explicit rejection | Yes, with typed error codes |
| Pre-validation | Yes, against advertised models and option schemas |
| Automatic substitution | Not observed |
| Silent fallback | Not observed |

T3 validates *existence*, not *authorization*: any advertised model on any enabled provider is accepted. Authorization is our responsibility (ADR-0001).

## Limitations

A Codex or Cursor request was deliberately not made; behavior for *advertised but forbidden* models was not tested and is expected to succeed (they are advertised).
