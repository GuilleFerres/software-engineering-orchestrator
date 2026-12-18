// Contracts for the orchestrator. Design source: docs/architecture/contracts.md.
// All objects are strict: unknown fields are rejected.
import { z } from "zod";

export const Sha = z.string().regex(/^[0-9a-f]{40}$/);
export const Slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/);

// Closed on purpose: an unknown driver is denied until it is added here.
export const DriverKind = z.enum(["claudeAgent", "cursor", "codex"]);
export type DriverKind = z.infer<typeof DriverKind>;

export const Role = z.enum(["architect", "developer", "reviewer", "qa"]);
export type Role = z.infer<typeof Role>;

// No "inherit": children inherited full-access in SEO-002 (E01, E07).
export const RuntimeMode = z.enum(["approval-required", "auto-accept-edits", "auto", "full-access"]);
export type RuntimeMode = z.infer<typeof RuntimeMode>;

export const InteractionMode = z.enum(["default", "plan"]);
export type InteractionMode = z.infer<typeof InteractionMode>;
export const Isolation = z.enum(["shared", "worktree"]);
export type Isolation = z.infer<typeof Isolation>;

// Exact match on instance, driver and model. No wildcards.
export const ModelRule = z.strictObject({
  providerInstanceId: z.string().min(1),
  driverKind: DriverKind,
  model: z.string().min(1),
});
export type ModelRule = z.infer<typeof ModelRule>;

export const Limits = z.strictObject({
  maxActiveChildren: z.number().int().min(1),
  maxNestedDepth: z.number().int().min(0),
  maxDevelopersPerRun: z.number().int().min(1),
  taskTimeoutSeconds: z.number().int().min(1),
  maxAttemptsPerTask: z.number().int().min(1),
});
export type Limits = z.infer<typeof Limits>;

const policyFields = {
  allow: z.array(ModelRule),
  forbiddenDrivers: z.array(DriverKind),
  allowedRuntimeModes: z.array(RuntimeMode),
  allowedIsolation: z.array(Isolation),
  limits: Limits,
};

function rejectAllowedForbiddenDrivers(
  value: { allow: ModelRule[]; forbiddenDrivers: DriverKind[] },
  ctx: z.RefinementCtx,
): void {
  for (const rule of value.allow) {
    if (value.forbiddenDrivers.includes(rule.driverKind)) {
      ctx.addIssue({ code: "custom", message: `allow rule uses forbidden driver ${rule.driverKind}` });
    }
  }
}

export const ProfileId = z.enum(["personal", "corporate"]);
export type ProfileId = z.infer<typeof ProfileId>;

export const Profile = z
  .strictObject({ id: ProfileId, ...policyFields })
  .superRefine((profile, ctx) => {
    if (profile.id === "corporate" && !profile.forbiddenDrivers.includes("codex")) {
      ctx.addIssue({ code: "custom", message: "corporate profile must forbid the codex driver" });
    }
    rejectAllowedForbiddenDrivers(profile, ctx);
  });
export type Profile = z.infer<typeof Profile>;

// Loaded from LOCAL environment configuration. Never committed.
export const EnvironmentCeiling = z
  .strictObject({ environmentId: Slug, ...policyFields })
  .superRefine(rejectAllowedForbiddenDrivers);
export type EnvironmentCeiling = z.infer<typeof EnvironmentCeiling>;

export const TaskRequest = z.strictObject({
  runId: Slug,
  taskId: Slug,
  attempt: z.number().int().min(1),
  role: Role,
  objective: z.string().min(1),
  acceptanceCriteria: z.array(z.strictObject({ id: Slug, text: z.string().min(1) })).min(1),
  git: z.strictObject({
    baseSha: Sha,
    baseRef: z.string().min(1),
    reviewSha: Sha.optional(),
  }),
  requested: z.strictObject({
    providerInstanceId: z.string().min(1),
    driverKind: DriverKind,
    model: z.string().min(1),
    // T3 target options keyed by option id (ids vary per provider and model). An empty
    // object clears options inherited from the parent thread (documented by T3).
    options: z.record(z.string().min(1), z.union([z.string(), z.boolean()])).optional(),
    runtimeMode: RuntimeMode,
    interactionMode: InteractionMode,
    isolation: Isolation,
  }),
  limits: z.strictObject({
    timeoutSeconds: z.number().int().min(1),
    maxAttempts: z.number().int().min(1),
  }),
});
export type TaskRequest = z.infer<typeof TaskRequest>;

export const PolicyDecision = z.discriminatedUnion("decision", [
  z.strictObject({ decision: z.literal("allow"), ruleIds: z.array(z.string()).min(1) }),
  z.strictObject({ decision: z.literal("deny"), reasons: z.array(z.string()).min(1) }),
]);
export type PolicyDecision = z.infer<typeof PolicyDecision>;

export const Violation = z.enum([
  "model_not_allowed",
  "provider_not_allowed",
  "forbidden_driver",
  "runtime_mode_not_allowed",
  "unexpected_thread",
  "depth_exceeded",
  "unexpected_parent_write",
]);
export type Violation = z.infer<typeof Violation>;
