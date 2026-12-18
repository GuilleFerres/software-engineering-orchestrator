# Contracts

> **Status:** designed in SEO-003, implemented in SEO-004. The code blocks are **design sketches in Zod syntax**; the compiled source of truth is [`src/contracts/schemas.ts`](../../src/contracts/schemas.ts) and, where they differ, the source wins. Known differences: schemas use `z.strictObject` (Zod 4), the audit-record and task-result schemas are not implemented yet (SEO-005/007), and `baseRef` is restricted as described below.

## Principles

1. **Closed schemas.** Use `.strict()` objects and closed enums. Unknown fields are rejected, so an agent cannot smuggle extra data.
2. **Authoritative identity comes from T3, not from the agent.** `executed.model`, `executed.providerInstanceId`, `threadId`, and `parentThreadId` are read from T3 (`task_status` / thread read), never from the agent's own report (E01, E06).
3. **Deny by default.** A missing or unparsable field is a denial ([ADR-0001](../decisions/0001-explicit-allowlists-codex-forbidden-in-corporate.md)).
4. **No credentials, no personal data** in any contract.
5. **Allowlists match exact IDs.** No wildcards, no prefix or family matching, no name filtering. T3 validates that a model *exists*, not that it is *authorized* (E05).

## Shared types

```ts
import { z } from "zod";

const Sha = z.string().regex(/^[0-9a-f]{40}$/);
const Slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/);

// Observed driver kinds: claudeAgent, cursor, codex (codex not installed in SEO-000/002).
// Closed on purpose: an unknown driver is denied until someone adds it here.
const DriverKind = z.enum(["claudeAgent", "cursor", "codex"]);

const Role = z.enum(["architect", "developer", "reviewer", "qa"]); // orchestrator is not delegated

// Observed T3 values (SEO-000/002).
const RuntimeMode = z.enum(["approval-required", "auto-accept-edits", "auto", "full-access"]); // no "inherit"
const InteractionMode = z.enum(["default", "plan"]);
const Isolation = z.enum(["shared", "worktree"]);
```

`RuntimeMode` deliberately excludes `inherit`. See [roles.md](roles.md), rule 2.

## Provider and model rules

```ts
// Matches the *instance* and the *driver* and the exact model.
const ModelRule = z.object({
  providerInstanceId: z.string().min(1),   // e.g. the instance id T3 reports
  driverKind: DriverKind,                  // e.g. "cursor" for the instance displayed as "Grok Build"
  model: z.string().min(1),                // exact model id, e.g. "claude-haiku-5-5"
}).strict();
```

- The *instance id and the driver kind are both required*. The instance displayed as "Grok Build" has `driverKind: cursor` (E06); its display label is never used for authorization (Q3).
- There is no "all models of provider X" rule. A provider with many models (Cursor lists about 60, including GPT-family ones) needs each model listed, or is not listed at all.

## Profile

```ts
const Limits = z.object({
  maxActiveChildren: z.number().int().min(1),     // SEO-002 used 2
  maxNestedDepth: z.number().int().min(0),        // 0 = children may not delegate
  maxDevelopersPerRun: z.number().int().min(1),   // ADR-0007: 1 initially
  taskTimeoutSeconds: z.number().int().min(1),
  maxAttemptsPerTask: z.number().int().min(1),
}).strict();

const Profile = z.object({
  id: z.enum(["personal", "corporate"]),
  allow: z.array(ModelRule),                      // explicit allowlist; empty = deny everything
  forbiddenDrivers: z.array(DriverKind),          // corporate MUST include "codex"
  allowedRuntimeModes: z.array(RuntimeMode),
  allowedIsolation: z.array(Isolation),
  limits: Limits,
}).strict().superRefine((p, ctx) => {
  if (p.id === "corporate" && !p.forbiddenDrivers.includes("codex")) {
    ctx.addIssue({ code: "custom", message: "corporate profile must forbid the codex driver" });
  }
  for (const r of p.allow) {
    if (p.forbiddenDrivers.includes(r.driverKind)) {
      ctx.addIssue({ code: "custom", message: `allow rule uses forbidden driver ${r.driverKind}` });
    }
  }
});
```

Corporate profile initial content ([ADR-0002](../decisions/0002-corporate-profile-claude-only.md)): only Claude models explicitly authorized by a human (Q4, still open). Until Q4 is answered the corporate `allow` list is **empty**, which denies everything. This repository ships *no* real allowlist for any organization.

## Environment ceiling

```ts
// Loaded from LOCAL environment configuration. Never committed.
const EnvironmentCeiling = Profile.omit({ id: true }).extend({
  environmentId: Slug,
});
```

### Effective permissions

```text
effective = environmentCeiling ∩ selectedProfile
```

| Field | Combination |
|-------|-------------|
| `allow` | exact-match intersection of `ModelRule` triples |
| `forbiddenDrivers` | **union** |
| `allowedRuntimeModes`, `allowedIsolation` | intersection |
| `limits.*` | minimum of each value |

Rules:

- A profile can only narrow the ceiling. If the intersection is empty, every delegation is denied.
- If the ceiling cannot be loaded or fails parsing, **the effective policy is deny-all**, never a default.
- The effective policy records which profile and ceiling produced it (`profileId`, `environmentId`, content hash) so audit records are reproducible.

## Task request (handoff package)

```ts
const TaskRequest = z.object({
  runId: Slug,
  taskId: Slug,                       // also used as T3 clientRequestId; unique per attempt
  attempt: z.number().int().min(1),
  role: Role,

  objective: z.string().min(1),       // task text; hook/role preamble may be added by T3 (E01)
  acceptanceCriteria: z.array(z.object({ id: Slug, text: z.string().min(1) })).min(1),

  git: z.object({
    baseSha: Sha,                     // exact commit the work starts from
    baseRef: z.string(),              // full LOCAL ref only: HEAD, refs/heads/*, refs/tags/* (see below)
    reviewSha: Sha.optional(),        // reviewer/QA: the commit under review
  }).strict(),

  requested: z.object({
    providerInstanceId: z.string().min(1),
    driverKind: DriverKind,
    model: z.string().min(1),         // exact
    options: z.record(z.string().min(1), z.union([z.string(), z.boolean()])).optional(), // T3 target options by id; {} clears inherited (documented)
    runtimeMode: RuntimeMode,
    interactionMode: InteractionMode,
    isolation: Isolation,
  }).strict(),

  limits: z.object({
    timeoutSeconds: z.number().int().min(1),
    maxAttempts: z.number().int().min(1),
  }).strict(),
}).strict();
```

Handoff rules (from E02, E08):

- **Work is handed over as `baseSha`/`reviewSha`, never as a description of uncommitted state.** Parent uncommitted changes do not appear in a worktree (E02).
- `baseRef` must be a **full local ref** (`HEAD`, `refs/heads/*`, `refs/tags/*`). Short names such as `origin/main` are ambiguous with local branches containing a slash, so they are denied rather than guessed. `refs/remotes/*` is denied, and so are `..`, `@{`, whitespace, and a leading `-`. No fetch is allowed without approval.
- The request contains **no file contents, secrets, or credentials**; the child reads files itself from its checkout.
- The orchestrator verifies, before sending, that `baseSha` resolves locally and (for reviewer/QA) that `reviewSha` is a descendant of `baseSha`.

## Task result

```ts
const TaskStatus = z.enum(["completed", "failed", "interrupted", "rejected", "invalid_output", "blocked"]);

const TaskResult = z.object({
  taskId: Slug,
  status: TaskStatus,

  // Read from T3, never from the agent's own text.
  executed: z.object({
    providerInstanceId: z.string(),
    driverKind: DriverKind,
    model: z.string(),                // T3 `executedModel`
    runtimeMode: RuntimeMode,
    threadId: z.string(),
    parentThreadId: z.string().nullable(),
  }).strict().nullable(),             // null when rejected before execution (E05)

  rejection: z.object({ code: z.string(), message: z.string() }).strict().optional(), // e.g. model_unavailable

  git: z.object({
    headSha: Sha.nullable(),
    branch: z.string().nullable(),    // the *actual* branch T3 created, not the requested one
  }).strict(),

  criteria: z.array(z.object({
    id: Slug,
    verdict: z.enum(["pass", "fail", "not_verified"]),
    evidence: z.string(),             // command + observed output, or a SHA/path reference
  }).strict()),

  output: z.unknown(),                // parsed against the role schema below; failure → invalid_output
}).strict();
```

`rejected` covers T3's typed refusals (`model_unavailable`, `invalid_request`, `provider_unavailable`); no task is created, so `executed` is `null` (E05). A rejection never triggers a substitute model or provider ([AGENTS.md](../../AGENTS.md): no fallback to a forbidden provider).

### Role outputs

```ts
const Finding = z.object({
  severity: z.enum(["blocker", "major", "minor", "note"]),
  location: z.string(),               // path:line or SHA
  evidence: z.string(),
}).strict();

const DesignOutput = z.object({
  decisions: z.array(z.string()),
  alternatives: z.array(z.string()),
  risks: z.array(z.string()),
  openQuestions: z.array(z.string()),
}).strict();

const DeveloperOutput = z.object({
  headSha: Sha,
  summary: z.string(),
  filesChanged: z.array(z.string()),
}).strict();

const ReviewOutput = z.object({
  reviewedSha: Sha,                   // must equal the requested reviewSha
  findings: z.array(Finding),
}).strict();

const QaOutput = z.object({
  testedSha: Sha,                     // must equal the requested reviewSha
  checksRun: z.array(z.object({ command: z.string(), outcome: z.enum(["passed", "failed", "not_run"]) }).strict()),
}).strict();
```

Cross-checks done by the orchestrator, not by the agent: `headSha` is a descendant of `baseSha`; `reviewedSha`/`testedSha` equal the requested `reviewSha`; the worktree branch really contains `headSha`.

## Policy decision

```ts
const PolicyDecision = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("allow"), ruleIds: z.array(z.string()).min(1) }).strict(),
  z.object({ decision: z.literal("deny"), reasons: z.array(z.string()).min(1) }).strict(),
]);
```

The Policy Engine is a pure function of `(effectivePolicy, TaskRequest, runState) → PolicyDecision`. No I/O, no clock, no model call. See [policy-design.md](policy-design.md).

## Audit record

```ts
const AuditRecord = z.object({
  runId: Slug,
  taskId: Slug,
  at: z.string().datetime(),          // recorded time of the event; never reconstructed
  profileId: z.string(),
  environmentId: Slug,
  policyHash: z.string(),
  preflight: PolicyDecision,          // decision taken before the call
  observed: TaskResult.shape.executed, // what T3 reports afterwards
  violations: z.array(z.enum([
    "model_not_allowed",
    "provider_not_allowed",
    "forbidden_driver",
    "runtime_mode_not_allowed",
    "unexpected_thread",              // a thread in the project not created by the adapter
    "depth_exceeded",
    "unexpected_parent_write",        // parent checkout or main changed
  ])),
}).strict();
```

Audit entries are append-only. Times, costs, and identifiers come from T3 or Git; they are never estimated or invented ([AGENTS.md](../../AGENTS.md)).

## What these contracts do not do

- They do not make delegation mandatory-through-policy: T3 offers no interception point, and a child can call T3 delegation tools directly (E07, E09). Enforcement is layered; see [policy-design.md](policy-design.md) and [ADR-0010](../decisions/0010-layered-policy-with-detective-audit.md).
- They do not guarantee that an agent honored `plan`, `approval-required`, or any "read-only" instruction (E03).
- They do not define how skills are installed in T3 (Q7).
