# Open Questions

Each question blocks a specific claim or milestone. Status values: **open**, **investigating**, **resolved** (with link to evidence). Last updated in SEO-003 from the [SEO-002 evidence](../evidence/SEO-002/SUMMARY.md).

| ID | Question | Why it matters | Target | Status |
|----|----------|----------|--------|--------|
| Q1 | Can `delegate_task` be mandatorily intercepted by a Policy Engine? | Without interception, policy is advisory, not enforced | SEO-002 / SEO-004 | **resolved (negative)** — no interception point in T3 alone ([E09](../evidence/SEO-002/E09-policy-enforcement.md)). Design: [policy-design.md](policy-design.md), [ADR-0010](../decisions/0010-layered-policy-with-detective-audit.md) |
| Q2 | How do we prevent direct calls to delegation tools (`delegate_task`, `t3_thread_launch`, `create_threads`, native `Agent`) that skip policy? | Any bypass voids the corporate Codex prohibition | SEO-004 / SEO-011 | **investigating** — risk confirmed: children have these tools pre-approved ([E07](../evidence/SEO-002/E07-nested-delegation.md)). Claude Code deny rules untested |
| Q3 | What is the real identity of the Cursor instance displayed as "Grok Build" (`providerInstanceId: cursor`)? | Corporate authorization depends on the real backend and account | SEO-005 | open — `driverKind: cursor` confirmed, label origin unknown ([E06](../evidence/SEO-002/E06-provider-identification.md)). Cursor stays denied in corporate | The router (SEO-005) matches on `(providerInstanceId, driverKind, model)` and ignores the label ([router-design.md](router-design.md)). |
| Q4 | Which providers and models are corporately authorized? | Corporate allowlist content (ADR-0002) | Human decision, needed before SEO-004 tests | open — corporate `allow` list is empty until a human supplies exact model IDs |
| Q5 | What effective read-only guarantees exist for Architect and Code Reviewer? | Least privilege (ADR-0005); approval modes are not read-only | SEO-002 | **resolved (negative)** — none verified ([E03](../evidence/SEO-002/E03-effective-permissions.md)). Every role is treated as potentially writing; see [roles.md](roles.md) |
| Q6 | How is context persisted and transferred between agents? | Children receive only `task`, no parent history; worktrees exclude uncommitted edits | SEO-002 / SEO-003 | **resolved** — `task` text, role preamble, hook context; work moves as commits ([E01](../evidence/SEO-002/E01-basic-delegation.md), [E08](../evidence/SEO-002/E08-agent-handoff.md)). Contract: [contracts.md](contracts.md), [ADR-0011](../decisions/0011-handoff-by-commit-and-identity-from-t3.md) |
| Q7 | What is the real installation mechanism for skills and workflows in T3 Code across providers? | Package entry point (ADR-0004) | SEO-006 / SEO-010 | open — not investigated |
| Q8 | Can automatic writes by Engram, Gentle AI hooks, and T3 be controlled or disabled per project? | Hooks write session records and `.atl/`; T3 writes checkpoint refs and worktrees; hook context reaches children | SEO-011 | **investigating** — writes observed ([SUMMARY](../evidence/SEO-002/SUMMARY.md)); control not tested |
| Q9 | Can an agent re-enable a disabled provider or change T3 configuration through tools it can call (`t3_environment_preferences_update`, `t3_mcp_server_update`)? | Layer L0 (environment provider disabling) only holds if agents cannot undo it | SEO-004 / SEO-011 | open — new in SEO-003; the test must not change any setting |

## Observed automatic writes

| Source | Write | Location |
|--------|-------|----------|
| Gentle AI hook | Skill registry index (`skill-registry.md`, machine-local absolute paths) and cache (`.skill-registry.cache.json`: schema + SHA-256 only) | `.atl/` in the repository (ignored by Git) |
| Engram session hooks | Session start records on each session resume | Engram store, outside the repository |
| T3 Code | Checkpoint refs `refs/t3/orchestration-v2/checkpoints/…`, worktrees under `~/.t3/worktrees/`, branches `t3/*` | Git repository and user home |
| Agents | `Co-Authored-By` trailer in a child commit (E02) | Commit message |
