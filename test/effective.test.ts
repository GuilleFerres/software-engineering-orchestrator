import { describe, expect, it } from "vitest";
import { resolveEffectivePolicy } from "../src/policy/effective.js";
import { canonicalJson } from "../src/policy/canonical.js";
import { ceiling, claudeHaiku, claudeSonnet, codexModel, corporateProfile, cursorModel, personalProfile } from "./fixtures.js";

describe("resolveEffectivePolicy", () => {
  it("intersects allow rules by exact (instance, driver, model)", () => {
    const result = resolveEffectivePolicy(ceiling(), corporateProfile({ allow: [claudeHaiku, { ...claudeSonnet, model: "claude-sonnet-other" }] }));
    expect(result.kind).toBe("policy");
    if (result.kind !== "policy") return;
    expect(result.allow).toEqual([claudeHaiku]);
    expect(result.profileId).toBe("corporate");
    expect(result.environmentId).toBe("test-env");
  });

  it("takes the union of forbidden drivers", () => {
    const result = resolveEffectivePolicy(ceiling({ allow: [claudeHaiku], forbiddenDrivers: ["cursor"] }), personalProfile());
    if (result.kind !== "policy") throw new Error("expected policy");
    expect(result.forbiddenDrivers).toEqual(["cursor"]);
    expect(result.allow).toEqual([claudeHaiku]);
  });

  it("drops an allow rule whose driver the other side forbids", () => {
    const result = resolveEffectivePolicy(ceiling(), personalProfile({ forbiddenDrivers: ["claudeAgent"], allow: [cursorModel] }));
    if (result.kind !== "policy") throw new Error("expected policy");
    expect(result.allow).toEqual([cursorModel]);
  });

  it("intersects modes and isolation and takes the minimum of every limit", () => {
    const result = resolveEffectivePolicy(ceiling(), corporateProfile());
    if (result.kind !== "policy") throw new Error("expected policy");
    expect(result.allowedRuntimeModes).toEqual(["approval-required", "auto-accept-edits"]);
    expect(result.allowedIsolation).toEqual(["worktree"]);
    expect(result.limits).toEqual({ maxActiveChildren: 2, maxNestedDepth: 0, maxDevelopersPerRun: 1, taskTimeoutSeconds: 600, maxAttemptsPerTask: 2 });
  });

  it("never widens the ceiling: a profile rule absent from the ceiling is dropped", () => {
    const result = resolveEffectivePolicy(ceiling({ allow: [claudeHaiku] }), personalProfile({ allow: [claudeHaiku, cursorModel] }));
    if (result.kind !== "policy") throw new Error("expected policy");
    expect(result.allow).toEqual([claudeHaiku]);
  });

  it("de-duplicates repeated rules and orders them deterministically", () => {
    const a = resolveEffectivePolicy(ceiling(), personalProfile({ allow: [cursorModel, claudeHaiku, claudeHaiku] }));
    const b = resolveEffectivePolicy(ceiling(), personalProfile({ allow: [claudeHaiku, cursorModel] }));
    if (a.kind !== "policy" || b.kind !== "policy") throw new Error("expected policy");
    expect(a.allow).toHaveLength(2);
    expect(a.allow).toEqual(b.allow);
    expect(a.policyHash).toBe(b.policyHash);
  });

  it("changes the hash when the policy changes", () => {
    const a = resolveEffectivePolicy(ceiling(), corporateProfile());
    const b = resolveEffectivePolicy(ceiling(), corporateProfile({ allowedIsolation: ["shared", "worktree"] }));
    if (a.kind !== "policy" || b.kind !== "policy") throw new Error("expected policy");
    expect(a.policyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.policyHash).not.toBe(b.policyHash);
  });

  it("returns deny-all when the ceiling is missing or invalid", () => {
    expect(resolveEffectivePolicy(undefined, corporateProfile())).toEqual({ kind: "deny-all", reason: "environment ceiling missing or invalid" });
    expect(resolveEffectivePolicy({ ...ceiling(), extra: 1 }, corporateProfile()).kind).toBe("deny-all");
  });

  it("returns deny-all when the profile is missing or invalid", () => {
    expect(resolveEffectivePolicy(ceiling(), null)).toEqual({ kind: "deny-all", reason: "profile missing or invalid" });
  });

  it("rejects a corporate profile that does not forbid codex", () => {
    expect(resolveEffectivePolicy(ceiling(), corporateProfile({ forbiddenDrivers: [] })).kind).toBe("deny-all");
  });

  it("rejects a profile or ceiling whose allow list uses a forbidden driver", () => {
    expect(resolveEffectivePolicy(ceiling(), corporateProfile({ allow: [codexModel] })).kind).toBe("deny-all");
    expect(resolveEffectivePolicy(ceiling({ allow: [codexModel], forbiddenDrivers: ["codex"] }), personalProfile()).kind).toBe("deny-all");
  });

  it("yields an empty allowlist (deny everything) when the intersection is empty", () => {
    const result = resolveEffectivePolicy(ceiling({ allow: [cursorModel] }), corporateProfile());
    if (result.kind !== "policy") throw new Error("expected policy");
    expect(result.allow).toEqual([]);
  });
});

describe("canonicalJson", () => {
  it("sorts object keys and keeps array order", () => {
    expect(canonicalJson({ b: [2, 1], a: { d: null, c: "x" } })).toBe('{"a":{"c":"x","d":null},"b":[2,1]}');
  });
});
