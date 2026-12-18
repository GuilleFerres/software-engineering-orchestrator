# E06 — Identification of the "Grok Build" instance

**Status: PARTIALLY_VERIFIED** (identity of the label remains open)

| Field | Value |
|-------|-------|
| Objective | Determine non-invasively why the `cursor` instance is labelled "Grok Build" |
| Constraints | No Cursor execution, no login, no credentials, no configuration reads or changes |

## Operations

1. `orchestrator_capabilities` with `search: "grok"`.
2. `command -v` + `readlink -f` on `cursor-agent` and `cursor` (path metadata only; binaries **not executed**).
3. `ls -ld ~/.cursor` (directory metadata only; contents not read).

## Observed

| Item | Value |
|------|-------|
| `providerInstanceId` | `cursor` |
| `driverKind` | `cursor` |
| `displayName` | `Grok Build` |
| Advertised models (sample) | `auto-smart`, `default`, `grok-4.7`, `grok-4.6`, `composer-2.5`, Claude Opus 5.5/5/4.8, GPT family, `gpt-5.3-codex` (+50 omitted) |
| `cursor-agent` | Resolves to a Cursor Agent install under `~/.local/share/cursor-agent/versions/2026.12.10-878bda3/` |
| `cursor` | Separate executable in `~/.local/bin` |

## Interpretation (not verified)

- The driver is T3's **Cursor** driver, backed by the local Cursor Agent CLI.
- `displayName` is a per-instance label in T3; its value "Grok Build" is not explained by any metadata observed. It may be a user-set label, a product rename, or a preset. **Not determined.**

## Status of Q3

Remains **open**. Resolving it needs either the owner's confirmation of how the instance was configured, or reading the T3 provider-instance configuration (excluded here as potentially sensitive). Until then ADR-0002 keeps the instance blocked in the corporate profile.
