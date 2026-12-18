import { describe, expect, it } from "vitest";
import { PolicyDecision, Profile, TaskRequest, Violation } from "../src/index.js";
import { corporateProfile, personalProfile, request } from "./fixtures.js";

describe("contracts", () => {
  it("accepts a valid request and rejects unknown fields", () => {
    expect(TaskRequest.safeParse(request()).success).toBe(true);
    expect(TaskRequest.safeParse({ ...request(), extra: 1 }).success).toBe(false);
  });

  it("has no 'inherit' runtime mode", () => {
    const bad = request({ requested: { ...request().requested, runtimeMode: "inherit" } });
    expect(TaskRequest.safeParse(bad).success).toBe(false);
  });

  it("requires corporate profiles to forbid codex", () => {
    expect(Profile.safeParse(corporateProfile()).success).toBe(true);
    expect(Profile.safeParse(corporateProfile({ forbiddenDrivers: [] })).success).toBe(false);
    expect(Profile.safeParse(personalProfile()).success).toBe(true);
  });

  it("models allow/deny decisions as a closed union", () => {
    expect(PolicyDecision.safeParse({ decision: "allow", ruleIds: ["x"] }).success).toBe(true);
    expect(PolicyDecision.safeParse({ decision: "allow", ruleIds: [] }).success).toBe(false);
    expect(PolicyDecision.safeParse({ decision: "deny", reasons: ["r"], extra: 1 }).success).toBe(false);
    expect(PolicyDecision.safeParse({ decision: "maybe" }).success).toBe(false);
  });

  it("lists the audit violations from the design", () => {
    expect(Violation.options).toContain("forbidden_driver");
  });
});
