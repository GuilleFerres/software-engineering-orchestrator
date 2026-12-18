// Pre-flight policy (layer L1, docs/architecture/policy-design.md).
// A pure function: no I/O, no clock, no model call. The first denial wins; anything
// missing, unparsable or unknown is a denial.
import { TaskRequest, type PolicyDecision } from "../contracts/schemas.js";
import type { PolicyResolution } from "./effective.js";

// Facts only the adapter can establish (Git lookups, run bookkeeping).
export interface RunState {
  readonly activeChildren: number;
  readonly developersInRun: number;
  // 0 = the orchestrator launching a direct child; 1 = a child launching a grandchild.
  readonly nestedDepth: number;
  readonly baseShaResolved: boolean;
  // null when the role has no reviewSha.
  readonly reviewShaDescendsFromBase: boolean | null;
}

// Only full local refs are accepted. Short names such as "origin/main" are ambiguous
// with local branches, so they are denied rather than guessed (remote refs are empty
// and fetching is forbidden, ADR-0006).
const LOCAL_REF = /^(HEAD|refs\/heads\/[^\s~^:?*[\\]+|refs\/tags\/[^\s~^:?*[\\]+)$/;

const deny = (reason: string): PolicyDecision => ({ decision: "deny", reasons: [reason] });

export function evaluateRequest(policy: PolicyResolution, requestInput: unknown, state: RunState): PolicyDecision {
  if (policy.kind === "deny-all") {
    return deny(`policy unavailable: ${policy.reason}`);
  }

  const parsed = TaskRequest.safeParse(requestInput);
  if (!parsed.success) {
    return deny("request failed contract validation");
  }
  const request = parsed.data;
  const { requested } = request;

  // Belt and braces for ADR-0001: Codex is never allowed in the corporate profile,
  // whatever the allowlist says.
  if (policy.profileId === "corporate" && requested.driverKind === "codex") {
    return deny("codex is forbidden in the corporate profile");
  }
  if (policy.forbiddenDrivers.includes(requested.driverKind)) {
    return deny(`driver ${requested.driverKind} is forbidden`);
  }

  const sameInstance = policy.allow.filter(
    (rule) => rule.providerInstanceId === requested.providerInstanceId && rule.driverKind === requested.driverKind,
  );
  if (sameInstance.length === 0) {
    return deny("provider instance is not allowed");
  }
  if (!sameInstance.some((rule) => rule.model === requested.model)) {
    return deny("model is not allowed");
  }

  if (!policy.allowedRuntimeModes.includes(requested.runtimeMode)) {
    return deny(`runtime mode ${requested.runtimeMode} is not allowed`);
  }
  if (!policy.allowedIsolation.includes(requested.isolation)) {
    return deny(`isolation ${requested.isolation} is not allowed`);
  }

  const { limits } = policy;
  if (state.activeChildren >= limits.maxActiveChildren) {
    return deny("maximum active children reached");
  }
  if (request.role === "developer" && state.developersInRun >= limits.maxDevelopersPerRun) {
    return deny("maximum developers per run reached");
  }
  if (state.nestedDepth > limits.maxNestedDepth) {
    return deny("maximum nested delegation depth exceeded");
  }
  if (request.attempt > limits.maxAttemptsPerTask || request.limits.maxAttempts > limits.maxAttemptsPerTask) {
    return deny("attempt limit exceeded");
  }
  if (request.limits.timeoutSeconds > limits.taskTimeoutSeconds) {
    return deny("task timeout exceeds the limit");
  }

  if (!LOCAL_REF.test(request.git.baseRef) || request.git.baseRef.includes("..") || request.git.baseRef.includes("@{")) {
    return deny("baseRef must be a full local ref (HEAD, refs/heads/*, refs/tags/*)");
  }
  if (!state.baseShaResolved) {
    return deny("baseSha does not resolve locally");
  }
  const needsReviewSha = request.role === "reviewer" || request.role === "qa";
  if (needsReviewSha && request.git.reviewSha === undefined) {
    return deny("reviewSha is required for this role");
  }
  if (!needsReviewSha && request.git.reviewSha !== undefined) {
    return deny("reviewSha is not allowed for this role");
  }
  if (needsReviewSha && state.reviewShaDescendsFromBase !== true) {
    return deny("reviewSha is not a descendant of baseSha");
  }

  return {
    decision: "allow",
    ruleIds: ["driver", "model", "runtime-mode", "isolation", "limits", "git"],
  };
}
