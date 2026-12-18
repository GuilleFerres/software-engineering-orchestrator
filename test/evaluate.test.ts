import { describe, expect, it } from "vitest";
import { resolveEffectivePolicy, type PolicyResolution } from "../src/policy/effective.js";
import { evaluateRequest } from "../src/policy/evaluate.js";
import { SHA_A, SHA_B, ceiling, claudeHaiku, codexModel, corporateProfile, cursorModel, personalProfile, request, state } from "./fixtures.js";

const corporate = (): PolicyResolution => resolveEffectivePolicy(ceiling(), corporateProfile());
const personal = (): PolicyResolution =>
  resolveEffectivePolicy(ceiling({ allow: [claudeHaiku, cursorModel, codexModel] }), personalProfile({ allow: [claudeHaiku, cursorModel, codexModel] }));

const requested = (over: Record<string, unknown>) => ({
  ...claudeHaiku,
  runtimeMode: "auto-accept-edits",
  interactionMode: "default",
  isolation: "worktree",
  ...over,
});

const reasonOf = (decision: ReturnType<typeof evaluateRequest>): string =>
  decision.decision === "deny" ? decision.reasons.join("; ") : "";

describe("evaluateRequest: allow path", () => {
  it("allows a request fully inside the policy", () => {
    expect(evaluateRequest(corporate(), request(), state())).toEqual({
      decision: "allow",
      ruleIds: ["driver", "model", "runtime-mode", "isolation", "limits", "git"],
    });
  });

  it("allows a reviewer with a reviewSha that descends from baseSha", () => {
    const decision = evaluateRequest(
      corporate(),
      request({ role: "reviewer", git: { baseSha: SHA_A, baseRef: "HEAD", reviewSha: SHA_B } }),
      state({ reviewShaDescendsFromBase: true }),
    );
    expect(decision.decision).toBe("allow");
  });

  it("accepts refs/tags/* as a base ref", () => {
    const decision = evaluateRequest(corporate(), request({ git: { baseSha: SHA_A, baseRef: "refs/tags/v1" } }), state());
    expect(decision.decision).toBe("allow");
  });
});

describe("evaluateRequest: deny by default", () => {
  it("denies everything under a deny-all policy", () => {
    const decision = evaluateRequest({ kind: "deny-all", reason: "boom" }, request(), state());
    expect(reasonOf(decision)).toBe("policy unavailable: boom");
  });

  it.each([
    ["undefined", undefined],
    ["a string", "go"],
    ["an unknown field", { ...request(), extra: true }],
    ["a missing field", { ...request(), objective: undefined }],
    ["a short sha", request({ git: { baseSha: "abc", baseRef: "HEAD" } })],
    ["no acceptance criteria", request({ acceptanceCriteria: [] })],
  ])("denies a request that fails validation: %s", (_name, input) => {
    expect(reasonOf(evaluateRequest(corporate(), input, state()))).toBe("request failed contract validation");
  });

  it("denies the codex driver in the corporate profile even if an allow rule existed", () => {
    // Build a policy object by hand: schemas would have rejected this, so the engine must still refuse.
    const forced: PolicyResolution = {
      kind: "policy",
      profileId: "corporate",
      environmentId: "x",
      allow: [codexModel],
      forbiddenDrivers: [],
      allowedRuntimeModes: ["auto-accept-edits"],
      allowedIsolation: ["worktree"],
      limits: { maxActiveChildren: 2, maxNestedDepth: 0, maxDevelopersPerRun: 1, taskTimeoutSeconds: 600, maxAttemptsPerTask: 2 },
      policyHash: "h",
    };
    const decision = evaluateRequest(forced, request({ requested: requested({ ...codexModel }) }), state());
    expect(reasonOf(decision)).toBe("codex is forbidden in the corporate profile");
  });

  it("denies codex in the corporate profile through the normal rules too", () => {
    const decision = evaluateRequest(corporate(), request({ requested: requested({ ...codexModel }) }), state());
    expect(reasonOf(decision)).toBe("codex is forbidden in the corporate profile");
  });

  it("denies a driver in forbiddenDrivers (non-corporate)", () => {
    const policy = resolveEffectivePolicy(ceiling({ allow: [claudeHaiku], forbiddenDrivers: ["cursor"] }), personalProfile());
    const decision = evaluateRequest(policy, request({ requested: requested({ ...cursorModel }) }), state());
    expect(reasonOf(decision)).toBe("driver cursor is forbidden");
  });

  it("allows codex only where the personal profile and ceiling explicitly list it", () => {
    const decision = evaluateRequest(personal(), request({ requested: requested({ ...codexModel }) }), state());
    expect(decision.decision).toBe("allow");
  });

  it("denies an unlisted provider instance", () => {
    const decision = evaluateRequest(corporate(), request({ requested: requested({ ...cursorModel }) }), state());
    expect(reasonOf(decision)).toBe("provider instance is not allowed");
  });

  it("denies the right instance when the driver differs", () => {
    const decision = evaluateRequest(corporate(), request({ requested: requested({ driverKind: "cursor" }) }), state());
    expect(reasonOf(decision)).toBe("provider instance is not allowed");
  });

  it("denies an unlisted model of a listed instance, with no family or prefix matching", () => {
    for (const model of ["claude-haiku-5", "claude-haiku-5-5-extra", "CLAUDE-HAIKU-5-5", "claude-opus-5-5"]) {
      const decision = evaluateRequest(corporate(), request({ requested: requested({ model }) }), state());
      expect(reasonOf(decision)).toBe("model is not allowed");
    }
  });

  it("denies a runtime mode outside the policy", () => {
    const decision = evaluateRequest(corporate(), request({ requested: requested({ runtimeMode: "full-access" }) }), state());
    expect(reasonOf(decision)).toBe("runtime mode full-access is not allowed");
  });

  it("denies an isolation outside the policy", () => {
    const decision = evaluateRequest(corporate(), request({ requested: requested({ isolation: "shared" }) }), state());
    expect(reasonOf(decision)).toBe("isolation shared is not allowed");
  });
});

describe("evaluateRequest: limits", () => {
  it("denies when the active-children limit is reached", () => {
    expect(reasonOf(evaluateRequest(corporate(), request(), state({ activeChildren: 2 })))).toBe("maximum active children reached");
  });

  it("denies a second developer in one run, but not a second reviewer", () => {
    expect(reasonOf(evaluateRequest(corporate(), request(), state({ developersInRun: 1 })))).toBe("maximum developers per run reached");
    const reviewer = request({ role: "reviewer", git: { baseSha: SHA_A, baseRef: "HEAD", reviewSha: SHA_B } });
    expect(evaluateRequest(corporate(), reviewer, state({ developersInRun: 1, reviewShaDescendsFromBase: true })).decision).toBe("allow");
  });

  it("denies nested delegation beyond maxNestedDepth", () => {
    expect(reasonOf(evaluateRequest(corporate(), request(), state({ nestedDepth: 1 })))).toBe("maximum nested delegation depth exceeded");
  });

  it("denies an attempt number or attempt budget above the limit", () => {
    expect(reasonOf(evaluateRequest(corporate(), request({ attempt: 3 }), state()))).toBe("attempt limit exceeded");
    expect(reasonOf(evaluateRequest(corporate(), request({ limits: { timeoutSeconds: 10, maxAttempts: 3 } }), state()))).toBe("attempt limit exceeded");
  });

  it("denies a timeout above the limit", () => {
    expect(reasonOf(evaluateRequest(corporate(), request({ limits: { timeoutSeconds: 601, maxAttempts: 1 } }), state()))).toBe("task timeout exceeds the limit");
  });
});

describe("evaluateRequest: git rules", () => {
  it.each([
    "origin/main",
    "refs/remotes/origin/main",
    "remotes/origin/main",
    "main",
    "-fetch",
    "refs/heads/a..b",
    "refs/heads/a@{1}",
    "refs/heads/has space",
    "refs/heads/",
    "FETCH_HEAD",
  ])("denies a non-local or unsafe baseRef: %s", (baseRef) => {
    const decision = evaluateRequest(corporate(), request({ git: { baseSha: SHA_A, baseRef } }), state());
    expect(reasonOf(decision)).toBe("baseRef must be a full local ref (HEAD, refs/heads/*, refs/tags/*)");
  });

  it("denies a baseSha that does not resolve locally", () => {
    expect(reasonOf(evaluateRequest(corporate(), request(), state({ baseShaResolved: false })))).toBe("baseSha does not resolve locally");
  });

  it("requires reviewSha for reviewer and qa", () => {
    for (const role of ["reviewer", "qa"]) {
      const decision = evaluateRequest(corporate(), request({ role }), state({ reviewShaDescendsFromBase: true }));
      expect(reasonOf(decision)).toBe("reviewSha is required for this role");
    }
  });

  it("rejects reviewSha for architect and developer", () => {
    for (const role of ["architect", "developer"]) {
      const decision = evaluateRequest(corporate(), request({ role, git: { baseSha: SHA_A, baseRef: "HEAD", reviewSha: SHA_B } }), state());
      expect(reasonOf(decision)).toBe("reviewSha is not allowed for this role");
    }
  });

  it("denies a review whose sha is not a descendant of baseSha or is unknown", () => {
    const input = request({ role: "qa", git: { baseSha: SHA_A, baseRef: "HEAD", reviewSha: SHA_B } });
    for (const reviewShaDescendsFromBase of [false, null]) {
      expect(reasonOf(evaluateRequest(corporate(), input, state({ reviewShaDescendsFromBase })))).toBe("reviewSha is not a descendant of baseSha");
    }
  });
});

describe("evaluateRequest: determinism and purity", () => {
  it("returns the same decision for the same inputs and does not mutate them", () => {
    const policy = corporate();
    const input = request();
    const snapshot = JSON.stringify([policy, input]);
    expect(evaluateRequest(policy, input, state())).toEqual(evaluateRequest(policy, input, state()));
    expect(JSON.stringify([policy, input])).toBe(snapshot);
  });
});
