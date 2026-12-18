# Architecture Decision Records

Format: lightweight [MADR](https://adr.github.io/madr/)-style. One decision per file, numbered, never renumbered. A superseded ADR stays and links to its replacement.

| ADR | Decision | Status | Source |
|-----|----------|--------|--------|
| [0001](0001-explicit-allowlists-codex-forbidden-in-corporate.md) | Explicit allowlists, deny by default; Codex forbidden in corporate | Accepted | D01 |
| [0002](0002-corporate-profile-claude-only.md) | Corporate profile: only explicitly authorized Claude models | Accepted | D02 |
| [0003](0003-profile-selection-and-environment-ceiling.md) | Profile = local environment ceiling ∩ explicit per-run selection | Accepted | D03 |
| [0004](0004-reusable-package-with-skill-entry-point.md) | Reusable package, skill entry point, provider-independent roles | Accepted | D04 |
| [0005](0005-least-privilege-and-security-layers.md) | Least privilege; permissions, sandbox, Git isolation are distinct | Accepted | D05 |
| [0006](0006-initial-local-commit-no-remote.md) | Initial local commit on `main`; no remote, no push | Accepted | D06 |
| [0007](0007-single-developer-per-run.md) | One Developer per run initially | Accepted | D07 |
| [0008](0008-t3-native-orchestration-over-claude-workflow.md) | T3 native orchestration, not Claude `Workflow`, as the core | Accepted | D08 |
| [0009](0009-gitignore-atl-directory.md) | Ignore `.atl/` in Git; do not delete it | Accepted | D09 |
| [0010](0010-layered-policy-with-detective-audit.md) | Layered policy with mandatory detective audit; no single mandatory gate | Accepted | SEO-002 / SEO-003 |
| [0011](0011-handoff-by-commit-and-identity-from-t3.md) | Hand work over as commits; read identity from T3, not from agents | Accepted | SEO-002 / SEO-003 |
| [0012](0012-single-route-per-role-no-fallback.md) | One route per role and profile, no fallback; the router grants nothing | Proposed | SEO-005 |

## Template

```markdown
# ADR-NNNN: <Decision title>

- **Status:** Proposed | Accepted | Superseded by ADR-XXXX
- **Date:** YYYY-MM-DD
- **Source:** <decision ID or milestone>

## Context
## Decision
## Consequences
## Open points
```
