// Provider, model, runtime-mode and isolation checks shared by the pre-flight (L1)
// and the router, so both always apply the same rule. Returns the denial reason, or
// null when the requested target is allowed. Pure.
import type { DriverKind, Isolation, RuntimeMode } from "../contracts/schemas.js";
import type { EffectivePolicy } from "./effective.js";

export interface RequestedTarget {
  readonly providerInstanceId: string;
  readonly driverKind: DriverKind;
  readonly model: string;
  readonly runtimeMode: RuntimeMode;
  readonly isolation: Isolation;
}

export function checkRequested(policy: EffectivePolicy, requested: RequestedTarget): string | null {
  // Belt and braces for ADR-0001: Codex is never allowed in the corporate profile,
  // whatever the allowlist says.
  if (policy.profileId === "corporate" && requested.driverKind === "codex") {
    return "codex is forbidden in the corporate profile";
  }
  if (policy.forbiddenDrivers.includes(requested.driverKind)) {
    return `driver ${requested.driverKind} is forbidden`;
  }

  const sameInstance = policy.allow.filter(
    (rule) => rule.providerInstanceId === requested.providerInstanceId && rule.driverKind === requested.driverKind,
  );
  if (sameInstance.length === 0) {
    return "provider instance is not allowed";
  }
  if (!sameInstance.some((rule) => rule.model === requested.model)) {
    return "model is not allowed";
  }

  if (!policy.allowedRuntimeModes.includes(requested.runtimeMode)) {
    return `runtime mode ${requested.runtimeMode} is not allowed`;
  }
  if (!policy.allowedIsolation.includes(requested.isolation)) {
    return `isolation ${requested.isolation} is not allowed`;
  }
  return null;
}
