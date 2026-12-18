import { describe, expect, it } from "vitest";
import {
  RoutingTable,
  TaskRequest,
  T3_ROLE,
  evaluateRequest,
  resolveEffectivePolicy,
  routeRole,
  translateReasoning,
  type CatalogModel,
} from "../src/index.js";
import { ceiling, claudeHaiku, claudeSonnet, corporateProfile, cursorModel, personalProfile, request, state } from "./fixtures.js";

const effortModel = (id: string, values: string[], optionId = "effort"): CatalogModel => ({
  id,
  options: [{ id: optionId, values }],
});

const ALL = ["low", "medium", "high", "xhigh", "max", "ultrathink"];

// Shape of `orchestrator_capabilities` output, trimmed to what the router reads.
const catalog = (overrides: Record<string, unknown> = {}) => ({
  providers: [
    {
      providerInstanceId: "claudeAgent",
      driverKind: "claudeAgent",
      displayName: "Claude",
      canRunChildTask: true,
      models: [effortModel("claude-haiku-5-5", ALL), effortModel("claude-sonnet-5-5", ALL)],
    },
    {
      providerInstanceId: "cursor",
      driverKind: "cursor",
      canRunChildTask: true,
      models: [
        effortModel("example-cursor-model", ["intelligence", "balanced", "cost"], "optimize_for"),
        effortModel("grok-like", ["low", "medium", "high", "xhigh"], "reasoning_effort"),
        { id: "no-options" },
      ],
    },
    { providerInstanceId: "codex", driverKind: "codex", canRunChildTask: false, models: [] },
  ],
  ...overrides,
});

const route = (overrides: Record<string, unknown> = {}) => ({
  ...claudeHaiku,
  reasoning: "high",
  runtimeMode: "auto-accept-edits",
  interactionMode: "default",
  isolation: "worktree",
  ...overrides,
});

const table = (routes: Record<string, unknown>, profileId = "personal") => ({ profileId, routes });

const personal = () => resolveEffectivePolicy(ceiling(), personalProfile());
const corporate = () => resolveEffectivePolicy(ceiling(), corporateProfile());

describe("routeRole", () => {
  it("routes a role and records the T3 role, explicit mode and translated options", () => {
    const result = routeRole(personal(), table({ developer: route() }), catalog(), "developer");
    expect(result).toEqual({
      kind: "routed",
      target: {
        role: "developer",
        t3Role: "implementation",
        ...claudeHaiku,
        options: { effort: "high" },
        runtimeMode: "auto-accept-edits",
        interactionMode: "default",
        isolation: "worktree",
        notes: [],
      },
    });
  });

  it("maps every contract role to a T3 role", () => {
    expect(T3_ROLE).toEqual({ architect: "design", developer: "implementation", reviewer: "review", qa: "test" });
  });

  it("is deterministic", () => {
    const run = () => routeRole(personal(), table({ qa: route() }), catalog(), "qa");
    expect(run()).toEqual(run());
  });

  it("produces a request that the pre-flight allows", () => {
    const routed = routeRole(personal(), table({ developer: route() }), catalog(), "developer");
    if (routed.kind !== "routed") throw new Error("expected a route");
    const { target } = routed;
    const built = request({
      requested: {
        providerInstanceId: target.providerInstanceId,
        driverKind: target.driverKind,
        model: target.model,
        options: target.options,
        runtimeMode: target.runtimeMode,
        interactionMode: target.interactionMode,
        isolation: target.isolation,
      },
    });
    expect(TaskRequest.safeParse(built).success).toBe(true);
    expect(evaluateRequest(personal(), built, state()).decision).toBe("allow");
  });

  it("denies at the router what the policy denies", () => {
    const cases: [string, unknown, string][] = [
      ["model", route({ model: "claude-opus-5-5" }), "model is not allowed"],
      ["provider", route({ providerInstanceId: "other", driverKind: "cursor" }), "provider instance is not allowed"],
      ["runtime mode", route({ runtimeMode: "full-access" }), "runtime mode full-access is not allowed"],
      ["isolation", route({ isolation: "shared" }), "isolation shared is not allowed"],
    ];
    const strict = resolveEffectivePolicy(ceiling(), personalProfile({ allowedIsolation: ["worktree"] }));
    for (const [, selected, reason] of cases) {
      const result = routeRole(strict, table({ developer: selected }), catalog(), "developer");
      expect(result).toEqual({ kind: "no-route", reasons: [`route denied by policy: ${reason}`] });
    }
  });

  it("never routes a model that only the profile or only the ceiling allows", () => {
    // sonnet is in the ceiling but not in the personal profile
    const result = routeRole(personal(), table({ developer: route({ ...claudeSonnet }) }), catalog(), "developer");
    expect(result.kind).toBe("no-route");
  });

  it("denies a forbidden driver", () => {
    const policy = resolveEffectivePolicy(ceiling({ allow: [claudeHaiku], forbiddenDrivers: ["cursor"] }), personalProfile({ allow: [claudeHaiku] }));
    const result = routeRole(policy, table({ developer: route({ ...cursorModel }) }), catalog(), "developer");
    expect(result).toEqual({ kind: "no-route", reasons: ["route denied by policy: driver cursor is forbidden"] });
  });

  it("never routes to codex in the corporate profile, even by table or catalog", () => {
    expect(RoutingTable.safeParse(table({ developer: route({ providerInstanceId: "codex", driverKind: "codex", model: "m" }) }, "corporate")).success).toBe(false);
    const result = routeRole(
      corporate(),
      table({ developer: route({ providerInstanceId: "codex", driverKind: "codex", model: "m" }) }, "corporate"),
      catalog(),
      "developer",
    );
    expect(result).toEqual({ kind: "no-route", reasons: ["routing table missing or invalid"] });
  });

  it("allows codex routes only where policy allows them", () => {
    const codex = { providerInstanceId: "codex", driverKind: "codex" as const, model: "m" };
    const policy = resolveEffectivePolicy(ceiling({ allow: [claudeHaiku, codex] }), personalProfile({ allow: [claudeHaiku, codex] }));
    const withCatalog = catalog();
    (withCatalog.providers[2] as { canRunChildTask: boolean; models: CatalogModel[] }).canRunChildTask = true;
    (withCatalog.providers[2] as { models: CatalogModel[] }).models = [{ id: "m" }];
    expect(routeRole(policy, table({ developer: route(codex) }), withCatalog, "developer").kind).toBe("routed");
    expect(routeRole(personal(), table({ developer: route(codex) }), withCatalog, "developer").kind).toBe("no-route");
  });

  it("returns no route when the policy is unavailable", () => {
    const denyAll = resolveEffectivePolicy(null, personalProfile());
    expect(routeRole(denyAll, table({ developer: route() }), catalog(), "developer")).toEqual({
      kind: "no-route",
      reasons: ["policy unavailable: environment ceiling missing or invalid"],
    });
  });

  it("returns no route for an unknown role, bad table, other profile or unconfigured role", () => {
    const ok = table({ developer: route() });
    expect(routeRole(personal(), ok, catalog(), "orchestrator")).toEqual({ kind: "no-route", reasons: ["role is not a known role"] });
    expect(routeRole(personal(), { profileId: "personal" }, catalog(), "developer").kind).toBe("no-route");
    expect(routeRole(personal(), table({ developer: route() }, "corporate"), catalog(), "developer")).toEqual({
      kind: "no-route",
      reasons: ["routing table belongs to a different profile"],
    });
    expect(routeRole(personal(), ok, catalog(), "reviewer")).toEqual({ kind: "no-route", reasons: ["no route configured for role reviewer"] });
  });

  it("returns no route when the catalog cannot serve the route", () => {
    const ok = table({ developer: route() });
    const reason = (cat: unknown, selected: unknown = ok) => {
      const result = routeRole(personal(), selected, cat, "developer");
      return result.kind === "no-route" ? result.reasons[0] : "routed";
    };
    expect(reason(undefined)).toBe("capability catalog missing or invalid");
    expect(reason({ providers: [] })).toBe("provider instance not present in the capability catalog");
    const cannotRun = catalog();
    cannotRun.providers[0] = { ...cannotRun.providers[0]!, canRunChildTask: false };
    expect(reason(cannotRun)).toBe("provider cannot run child tasks in this environment");
    const missingModel = catalog();
    missingModel.providers[0] = { ...missingModel.providers[0]!, models: [] };
    expect(reason(missingModel)).toBe("model not present in the capability catalog");
  });

  it("does not use the display label for identity", () => {
    const relabelled = catalog();
    relabelled.providers[1] = { ...relabelled.providers[1]!, displayName: "Claude" } as never;
    const result = routeRole(personal(), table({ developer: route({ ...cursorModel, reasoning: undefined }) }), relabelled, "developer");
    expect(result.kind === "routed" && result.target.driverKind).toBe("cursor");
  });
});

describe("translateReasoning", () => {
  it("emits no options when no reasoning is requested", () => {
    expect(translateReasoning(undefined, effortModel("m", ALL))).toEqual({ options: {}, notes: [] });
  });

  it("uses the option id the model offers", () => {
    expect(translateReasoning("high", effortModel("m", ["low", "medium", "high", "xhigh"], "reasoning_effort")).options).toEqual({
      reasoning_effort: "high",
    });
  });

  it("prefers effort over reasoning_effort when both exist", () => {
    const model: CatalogModel = {
      id: "m",
      options: [
        { id: "reasoning_effort", values: ["low"] },
        { id: "effort", values: ["low", "medium"] },
      ],
    };
    expect(translateReasoning("medium", model).options).toEqual({ effort: "medium" });
  });

  it("clamps to the nearest offered level and says so", () => {
    expect(translateReasoning("max", effortModel("m", ["low", "medium", "high", "xhigh"]))).toEqual({
      options: { effort: "xhigh" },
      notes: ["reasoning max mapped to xhigh: not offered by model m"],
    });
  });

  it("breaks ties toward the lower level", () => {
    expect(translateReasoning("medium", effortModel("m", ["high", "low"])).options).toEqual({ effort: "low" });
  });

  it("maps high to the exact level and never to xhigh when high exists", () => {
    expect(translateReasoning("high", effortModel("m", ["xhigh", "high"]))).toEqual({ options: { effort: "high" }, notes: [] });
  });

  it("does not apply reasoning to models without a reasoning option", () => {
    const note = "reasoning high not applied: model m has no reasoning option";
    expect(translateReasoning("high", { id: "m" })).toEqual({ options: {}, notes: [note] });
    expect(translateReasoning("high", effortModel("m", ["intelligence", "cost"], "optimize_for"))).toEqual({ options: {}, notes: [note] });
    // values outside the scale are never chosen
    expect(translateReasoning("high", effortModel("m", ["ultrathink", "auto"]))).toEqual({ options: {}, notes: [note] });
  });

  it("ignores boolean option values", () => {
    const model: CatalogModel = { id: "m", options: [{ id: "effort", values: [false, true, "low"] }] };
    expect(translateReasoning("low", model)).toEqual({ options: { effort: "low" }, notes: [] });
  });
});

describe("RoutingTable", () => {
  it("is closed: unknown fields and unknown roles are rejected", () => {
    expect(RoutingTable.safeParse(table({ developer: route() })).success).toBe(true);
    expect(RoutingTable.safeParse({ ...table({}), extra: 1 }).success).toBe(false);
    expect(RoutingTable.safeParse(table({ orchestrator: route() })).success).toBe(false);
    expect(RoutingTable.safeParse(table({ developer: { ...route(), extra: 1 } })).success).toBe(false);
    expect(RoutingTable.safeParse(table({ developer: route({ runtimeMode: "inherit" }) })).success).toBe(false);
  });

  it("accepts a corporate table without codex", () => {
    expect(RoutingTable.safeParse(table({ developer: route() }, "corporate")).success).toBe(true);
  });
});

describe("TaskRequest options", () => {
  it("accepts string and boolean option values only", () => {
    const withOptions = (options: unknown) => request({ requested: { ...request().requested, options } });
    expect(TaskRequest.safeParse(withOptions({ effort: "high", fastMode: false })).success).toBe(true);
    expect(TaskRequest.safeParse(withOptions({})).success).toBe(true);
    expect(TaskRequest.safeParse(withOptions({ effort: 3 })).success).toBe(false);
    expect(TaskRequest.safeParse(withOptions({ "": "x" })).success).toBe(false);
  });
});
