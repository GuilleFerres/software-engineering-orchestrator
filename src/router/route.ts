// Role -> provider/model/options. Pure: no I/O, no clock, no model call.
// The router only *selects*; it grants nothing. Every selection is checked with the same
// rule as the pre-flight (checkRequested), and the resulting request still goes through
// evaluateRequest before delegation. Anything missing or unknown yields no route.
import { Role, type DriverKind, type InteractionMode, type Isolation, type RuntimeMode } from "../contracts/schemas.js";
import type { PolicyResolution } from "../policy/effective.js";
import { checkRequested } from "../policy/requested.js";
import { Catalog, type CatalogModel, type OptionValue } from "./catalog.js";
import { RoutingTable, type ReasoningLevel } from "./table.js";

// Values accepted by `delegate_task` `role` (tool schema, SEO-005). `general` and
// `research` are not used by the contract roles.
export const T3_ROLE = {
  architect: "design",
  developer: "implementation",
  reviewer: "review",
  qa: "test",
} as const satisfies Record<Role, string>;

// Ordered low -> high. Option values outside this scale ("ultrathink", "auto", ...) are
// never chosen by translation.
const REASONING_SCALE = ["low", "medium", "high", "xhigh", "max"] as const;
const REASONING_TARGET: Record<ReasoningLevel, number> = { low: 0, medium: 1, high: 2, max: 4 };
// Option ids that carry reasoning effort, in the order they are looked up. Catalog
// observation (SEO-005): claudeAgent and most cursor models use `effort`; Grok 4.7 uses
// `reasoning_effort`. `optimize_for` is a cost/quality trade-off, not reasoning.
const REASONING_OPTION_IDS = ["effort", "reasoning_effort"] as const;

export interface RoutedTarget {
  readonly role: Role;
  readonly t3Role: (typeof T3_ROLE)[Role];
  readonly providerInstanceId: string;
  readonly driverKind: DriverKind;
  readonly model: string;
  // Always explicit. {} clears options inherited from the parent thread (documented by T3).
  readonly options: Readonly<Record<string, OptionValue>>;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: InteractionMode;
  readonly isolation: Isolation;
  readonly notes: readonly string[];
}

export type RouteResult =
  | { readonly kind: "routed"; readonly target: RoutedTarget }
  | { readonly kind: "no-route"; readonly reasons: readonly string[] };

const noRoute = (reason: string): RouteResult => ({ kind: "no-route", reasons: [reason] });

interface Translation {
  readonly options: Record<string, OptionValue>;
  readonly notes: string[];
}

// Never emits an option id or value the catalog does not list for this model.
export function translateReasoning(level: ReasoningLevel | undefined, model: CatalogModel): Translation {
  if (level === undefined) {
    return { options: {}, notes: [] };
  }
  const option = REASONING_OPTION_IDS.map((id) => model.options?.find((candidate) => candidate.id === id)).find(
    (candidate) => candidate !== undefined,
  );
  const supported = (option?.values ?? []).filter(
    (value): value is (typeof REASONING_SCALE)[number] => REASONING_SCALE.some((scale) => scale === value),
  );
  if (option === undefined || supported.length === 0) {
    return { options: {}, notes: [`reasoning ${level} not applied: model ${model.id} has no reasoning option`] };
  }

  const target = REASONING_TARGET[level];
  const indexOf = (value: (typeof REASONING_SCALE)[number]): number => REASONING_SCALE.indexOf(value);
  // Nearest supported level; a tie goes to the lower one (cheaper, never silently above the request).
  const chosen = [...supported].sort((a, b) => {
    const distance = Math.abs(indexOf(a) - target) - Math.abs(indexOf(b) - target);
    return distance !== 0 ? distance : indexOf(a) - indexOf(b);
  })[0];
  /* v8 ignore next 3 -- `supported` is non-empty here, kept for the type checker */
  if (chosen === undefined) {
    return { options: {}, notes: [] };
  }
  const exact = chosen === level;
  return {
    options: { [option.id]: chosen },
    notes: exact ? [] : [`reasoning ${level} mapped to ${chosen}: not offered by model ${model.id}`],
  };
}

export function routeRole(
  policy: PolicyResolution,
  tableInput: unknown,
  catalogInput: unknown,
  roleInput: unknown,
): RouteResult {
  if (policy.kind === "deny-all") {
    return noRoute(`policy unavailable: ${policy.reason}`);
  }
  const role = Role.safeParse(roleInput);
  if (!role.success) {
    return noRoute("role is not a known role");
  }
  const table = RoutingTable.safeParse(tableInput);
  if (!table.success) {
    return noRoute("routing table missing or invalid");
  }
  if (table.data.profileId !== policy.profileId) {
    return noRoute("routing table belongs to a different profile");
  }
  const route = table.data.routes[role.data];
  if (route === undefined) {
    return noRoute(`no route configured for role ${role.data}`);
  }

  const denied = checkRequested(policy, route);
  if (denied !== null) {
    return noRoute(`route denied by policy: ${denied}`);
  }

  const catalog = Catalog.safeParse(catalogInput);
  if (!catalog.success) {
    return noRoute("capability catalog missing or invalid");
  }
  const provider = catalog.data.providers.find(
    (candidate) => candidate.providerInstanceId === route.providerInstanceId && candidate.driverKind === route.driverKind,
  );
  if (provider === undefined) {
    return noRoute("provider instance not present in the capability catalog");
  }
  if (!provider.canRunChildTask) {
    return noRoute("provider cannot run child tasks in this environment");
  }
  const model = provider.models.find((candidate) => candidate.id === route.model);
  if (model === undefined) {
    return noRoute("model not present in the capability catalog");
  }

  const translation = translateReasoning(route.reasoning, model);
  return {
    kind: "routed",
    target: {
      role: role.data,
      t3Role: T3_ROLE[role.data],
      providerInstanceId: route.providerInstanceId,
      driverKind: route.driverKind,
      model: route.model,
      options: translation.options,
      runtimeMode: route.runtimeMode,
      interactionMode: route.interactionMode,
      isolation: route.isolation,
      notes: translation.notes,
    },
  };
}
