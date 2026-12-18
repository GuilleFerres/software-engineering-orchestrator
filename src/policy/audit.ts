// Post-run audit (layer L3, docs/architecture/policy-design.md). Detective, not preventive:
// it reports what already happened. Pure: the adapter reads T3 and Git and passes facts in.
import { z } from "zod";
import { DriverKind, RuntimeMode, type Violation } from "../contracts/schemas.js";
import type { PolicyResolution } from "./effective.js";

export const ObservedThread = z.strictObject({
  threadId: z.string().min(1),
  parentThreadId: z.string().min(1).nullable(),
  providerInstanceId: z.string().min(1),
  driverKind: DriverKind,
  model: z.string().min(1),
  runtimeMode: RuntimeMode,
  createdByAdapter: z.boolean(),
});

export const RunObservation = z.strictObject({
  // The orchestrator's own thread; it is not audited as a child.
  rootThreadId: z.string().min(1),
  // Every project thread created since the run started, as reported by T3.
  threads: z.array(ObservedThread),
  parentCheckoutUnchanged: z.boolean(),
  mainUnchanged: z.boolean(),
  remoteRefsUnchanged: z.boolean(),
});

export interface Finding {
  readonly violation: Violation;
  readonly threadId: string | null;
}

export type AuditOutcome =
  | { readonly status: "policy_unavailable"; readonly reason: string }
  | { readonly status: "invalid_input" }
  | { readonly status: "clean" }
  | { readonly status: "violations"; readonly findings: readonly Finding[] };

type Thread = z.infer<typeof ObservedThread>;

// Hops from a thread up to the root thread, or null when the lineage is broken or cyclic.
function hopsToRoot(thread: Thread, byId: ReadonlyMap<string, Thread>, rootThreadId: string): number | null {
  let hops = 1;
  let current = thread;
  const visited = new Set<string>([thread.threadId]);
  while (current.parentThreadId !== rootThreadId) {
    const parent = current.parentThreadId === null ? undefined : byId.get(current.parentThreadId);
    if (parent === undefined || visited.has(parent.threadId)) {
      return null;
    }
    visited.add(parent.threadId);
    current = parent;
    hops += 1;
  }
  return hops;
}

export function auditRun(policy: PolicyResolution, observationInput: unknown): AuditOutcome {
  if (policy.kind === "deny-all") {
    return { status: "policy_unavailable", reason: policy.reason };
  }
  const parsed = RunObservation.safeParse(observationInput);
  if (!parsed.success) {
    return { status: "invalid_input" };
  }
  const observation = parsed.data;
  const byId = new Map(observation.threads.map((thread) => [thread.threadId, thread]));
  const findings: Finding[] = [];
  const add = (violation: Violation, threadId: string | null): void => {
    if (!findings.some((finding) => finding.violation === violation && finding.threadId === threadId)) {
      findings.push({ violation, threadId });
    }
  };

  for (const thread of observation.threads) {
    if (!thread.createdByAdapter) {
      add("unexpected_thread", thread.threadId);
    }

    if (policy.forbiddenDrivers.includes(thread.driverKind)) {
      add("forbidden_driver", thread.threadId);
    } else {
      const sameInstance = policy.allow.filter(
        (rule) => rule.providerInstanceId === thread.providerInstanceId && rule.driverKind === thread.driverKind,
      );
      if (sameInstance.length === 0) {
        add("provider_not_allowed", thread.threadId);
      } else if (!sameInstance.some((rule) => rule.model === thread.model)) {
        add("model_not_allowed", thread.threadId);
      }
    }

    if (!policy.allowedRuntimeModes.includes(thread.runtimeMode)) {
      add("runtime_mode_not_allowed", thread.threadId);
    }

    const hops = hopsToRoot(thread, byId, observation.rootThreadId);
    if (hops === null) {
      add("unexpected_thread", thread.threadId);
    } else if (hops - 1 > policy.limits.maxNestedDepth) {
      add("depth_exceeded", thread.threadId);
    }
  }

  if (!observation.parentCheckoutUnchanged || !observation.mainUnchanged || !observation.remoteRefsUnchanged) {
    add("unexpected_parent_write", null);
  }

  return findings.length === 0 ? { status: "clean" } : { status: "violations", findings };
}
