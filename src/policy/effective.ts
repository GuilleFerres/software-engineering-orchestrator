// effective = environmentCeiling ∩ selectedProfile (docs/architecture/contracts.md).
// Pure and deterministic. Any failure yields deny-all, never a default.
import {
  EnvironmentCeiling,
  Profile,
  type DriverKind,
  type Isolation,
  type Limits,
  type ModelRule,
  type ProfileId,
  type RuntimeMode,
} from "../contracts/schemas.js";
import { canonicalJson, sha256Hex } from "./canonical.js";

export interface EffectivePolicy {
  readonly kind: "policy";
  readonly profileId: ProfileId;
  readonly environmentId: string;
  readonly allow: readonly ModelRule[];
  readonly forbiddenDrivers: readonly DriverKind[];
  readonly allowedRuntimeModes: readonly RuntimeMode[];
  readonly allowedIsolation: readonly Isolation[];
  readonly limits: Limits;
  readonly policyHash: string;
}

export interface DenyAllPolicy {
  readonly kind: "deny-all";
  readonly reason: string;
}

export type PolicyResolution = EffectivePolicy | DenyAllPolicy;

const ruleKey = (rule: ModelRule): string => `${rule.providerInstanceId}\u0000${rule.driverKind}\u0000${rule.model}`;

function intersect<T extends string>(a: readonly T[], b: readonly T[]): T[] {
  return [...new Set(a)].filter((item) => b.includes(item)).sort();
}

function union<T extends string>(a: readonly T[], b: readonly T[]): T[] {
  return [...new Set([...a, ...b])].sort();
}

export function resolveEffectivePolicy(ceilingInput: unknown, profileInput: unknown): PolicyResolution {
  const ceiling = EnvironmentCeiling.safeParse(ceilingInput);
  if (!ceiling.success) {
    return { kind: "deny-all", reason: "environment ceiling missing or invalid" };
  }
  const profile = Profile.safeParse(profileInput);
  if (!profile.success) {
    return { kind: "deny-all", reason: "profile missing or invalid" };
  }

  const ceilingKeys = new Set(ceiling.data.allow.map(ruleKey));
  const forbiddenDrivers = union(ceiling.data.forbiddenDrivers, profile.data.forbiddenDrivers);
  const seen = new Set<string>();
  const allow = profile.data.allow
    .filter((rule) => {
      const key = ruleKey(rule);
      if (!ceilingKeys.has(key) || seen.has(key) || forbiddenDrivers.includes(rule.driverKind)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .sort((a, b) => (ruleKey(a) < ruleKey(b) ? -1 : 1));

  const limits: Limits = {
    maxActiveChildren: Math.min(ceiling.data.limits.maxActiveChildren, profile.data.limits.maxActiveChildren),
    maxNestedDepth: Math.min(ceiling.data.limits.maxNestedDepth, profile.data.limits.maxNestedDepth),
    maxDevelopersPerRun: Math.min(ceiling.data.limits.maxDevelopersPerRun, profile.data.limits.maxDevelopersPerRun),
    taskTimeoutSeconds: Math.min(ceiling.data.limits.taskTimeoutSeconds, profile.data.limits.taskTimeoutSeconds),
    maxAttemptsPerTask: Math.min(ceiling.data.limits.maxAttemptsPerTask, profile.data.limits.maxAttemptsPerTask),
  };

  const body = {
    profileId: profile.data.id,
    environmentId: ceiling.data.environmentId,
    allow,
    forbiddenDrivers,
    allowedRuntimeModes: intersect(ceiling.data.allowedRuntimeModes, profile.data.allowedRuntimeModes),
    allowedIsolation: intersect(ceiling.data.allowedIsolation, profile.data.allowedIsolation),
    limits,
  };

  return { kind: "policy", ...body, policyHash: sha256Hex(canonicalJson(body)) };
}
