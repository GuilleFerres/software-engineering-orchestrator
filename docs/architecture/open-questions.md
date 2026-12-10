# Open Questions

Each question blocks a specific claim or milestone. Status values: **open**, **investigating**, **resolved** (with link to evidence).

| ID | Question | Why it matters | Target | Status |
|----|----------|----------------|--------|--------|
| Q1 | Can `delegate_task` be mandatorily intercepted by a Policy Engine? | Without interception, policy is advisory, not enforced | SEO-002 / SEO-004 | open |
| Q2 | How do we prevent direct calls to delegation tools (`delegate_task`, `t3_thread_launch`, `create_threads`, native `Agent`) that skip policy? | Any bypass voids the corporate Codex prohibition | SEO-002 / SEO-011 | open |
| Q3 | What is the real identity of the Cursor instance displayed as "Grok Build" (`providerInstanceId: cursor`)? | Corporate authorization depends on the real backend and account | SEO-002 | open |
| Q4 | Which providers and models are corporately authorized? | Corporate allowlist content (ADR-0002) | Human decision | open |
| Q5 | What effective read-only guarantees exist for Architect and Code Reviewer? | Least privilege (ADR-0005); approval modes are not read-only | SEO-002 | open |
| Q6 | How is context persisted and transferred between agents? | Children receive only `task`, no parent history; worktrees exclude uncommitted edits | SEO-002 / SEO-003 | open |
| Q7 | What is the real installation mechanism for skills and workflows in T3 Code across providers? | Package entry point (ADR-0004) | SEO-006 / SEO-010 | open |
| Q8 | Can automatic writes by Engram and Gentle AI hooks be controlled or disabled per project? | Hooks write session records and `.atl/` without orchestrator control | SEO-002 / SEO-011 | open |

## Observed automatic writes (as of SEO-001)

| Source | Write | Location |
|--------|-------|----------|
| Gentle AI hook | Skill registry index (`skill-registry.md`, machine-local absolute paths) and cache (`.skill-registry.cache.json`: schema + SHA-256 only) | `.atl/` in the repository (ignored by Git) |
| Engram session hooks | Session start records on each session resume | Engram store, outside the repository |
