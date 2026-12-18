import { describe, expect, it } from "vitest";
import { auditRun } from "../src/policy/audit.js";
import { resolveEffectivePolicy, type PolicyResolution } from "../src/policy/effective.js";
import { ceiling, claudeHaiku, codexModel, corporateProfile, cursorModel } from "./fixtures.js";

const policy = (): PolicyResolution => resolveEffectivePolicy(ceiling(), corporateProfile());

const thread = (over: Record<string, unknown> = {}) => ({
  threadId: "t1",
  parentThreadId: "root",
  ...claudeHaiku,
  runtimeMode: "auto-accept-edits",
  createdByAdapter: true,
  ...over,
});

const observation = (threads: unknown[], over: Record<string, unknown> = {}) => ({
  rootThreadId: "root",
  threads,
  parentCheckoutUnchanged: true,
  mainUnchanged: true,
  remoteRefsUnchanged: true,
  ...over,
});

const violations = (outcome: ReturnType<typeof auditRun>) => (outcome.status === "violations" ? outcome.findings : []);

describe("auditRun", () => {
  it("is clean when every thread is allowed and nothing changed", () => {
    expect(auditRun(policy(), observation([thread()]))).toEqual({ status: "clean" });
    expect(auditRun(policy(), observation([]))).toEqual({ status: "clean" });
  });

  it("reports policy_unavailable under a deny-all policy", () => {
    expect(auditRun({ kind: "deny-all", reason: "no ceiling" }, observation([]))).toEqual({ status: "policy_unavailable", reason: "no ceiling" });
  });

  it.each([[undefined], ["x"], [{ ...observation([]), extra: 1 }], [observation([{ ...thread(), driverKind: "other" }])]])(
    "reports invalid_input for malformed observations",
    (input) => {
      expect(auditRun(policy(), input)).toEqual({ status: "invalid_input" });
    },
  );

  it("flags a thread the adapter did not create", () => {
    expect(violations(auditRun(policy(), observation([thread({ createdByAdapter: false })])))).toEqual([
      { violation: "unexpected_thread", threadId: "t1" },
    ]);
  });

  it("flags a forbidden driver and skips the provider/model checks for it", () => {
    expect(violations(auditRun(policy(), observation([thread({ ...codexModel })])))).toEqual([
      { violation: "forbidden_driver", threadId: "t1" },
    ]);
  });

  it("flags a provider instance that is not allowed", () => {
    expect(violations(auditRun(policy(), observation([thread({ ...cursorModel })])))).toEqual([
      { violation: "provider_not_allowed", threadId: "t1" },
    ]);
  });

  it("flags an allowed provider running a model that is not allowed", () => {
    expect(violations(auditRun(policy(), observation([thread({ model: "claude-opus-5-5" })])))).toEqual([
      { violation: "model_not_allowed", threadId: "t1" },
    ]);
  });

  it("flags a runtime mode outside the policy (for example an inherited full-access)", () => {
    expect(violations(auditRun(policy(), observation([thread({ runtimeMode: "full-access" })])))).toEqual([
      { violation: "runtime_mode_not_allowed", threadId: "t1" },
    ]);
  });

  it("flags a grandchild as depth_exceeded when maxNestedDepth is 0", () => {
    const threads = [thread(), thread({ threadId: "t2", parentThreadId: "t1" })];
    expect(violations(auditRun(policy(), observation(threads)))).toEqual([{ violation: "depth_exceeded", threadId: "t2" }]);
  });

  it("allows a grandchild when the policy permits depth 1", () => {
    const deeper = resolveEffectivePolicy(
      ceiling(),
      corporateProfile({ limits: { maxActiveChildren: 2, maxNestedDepth: 1, maxDevelopersPerRun: 1, taskTimeoutSeconds: 600, maxAttemptsPerTask: 2 } }),
    );
    const threads = [thread(), thread({ threadId: "t2", parentThreadId: "t1" })];
    expect(auditRun(deeper, observation(threads))).toEqual({ status: "clean" });
  });

  it("flags broken lineage: unknown parent, cycle and null parent", () => {
    const unknownParent = observation([thread({ parentThreadId: "ghost" })]);
    const cycle = observation([thread({ threadId: "a", parentThreadId: "b" }), thread({ threadId: "b", parentThreadId: "a" })]);
    const orphan = observation([thread({ parentThreadId: null })]);
    expect(violations(auditRun(policy(), unknownParent))).toEqual([{ violation: "unexpected_thread", threadId: "t1" }]);
    expect(violations(auditRun(policy(), cycle)).map((f) => f.threadId)).toEqual(["a", "b"]);
    expect(violations(auditRun(policy(), orphan))).toEqual([{ violation: "unexpected_thread", threadId: "t1" }]);
  });

  it("does not report the same violation twice for one thread", () => {
    const outcome = auditRun(policy(), observation([thread({ createdByAdapter: false, parentThreadId: "ghost" })]));
    expect(violations(outcome)).toEqual([{ violation: "unexpected_thread", threadId: "t1" }]);
  });

  it.each(["parentCheckoutUnchanged", "mainUnchanged", "remoteRefsUnchanged"])("flags unexpected_parent_write when %s is false", (key) => {
    expect(violations(auditRun(policy(), observation([], { [key]: false })))).toEqual([{ violation: "unexpected_parent_write", threadId: null }]);
  });

  it("collects several violations in a stable order", () => {
    const threads = [thread({ ...codexModel, runtimeMode: "full-access", createdByAdapter: false })];
    expect(violations(auditRun(policy(), observation(threads, { mainUnchanged: false }))).map((f) => f.violation)).toEqual([
      "unexpected_thread",
      "forbidden_driver",
      "runtime_mode_not_allowed",
      "unexpected_parent_write",
    ]);
  });
});
