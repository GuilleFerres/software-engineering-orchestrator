import type { EnvironmentCeiling, Profile, TaskRequest } from "../src/contracts/schemas.js";
import type { RunState } from "../src/policy/evaluate.js";

export const SHA_A = "a".repeat(40);
export const SHA_B = "b".repeat(40);

export const claudeHaiku = { providerInstanceId: "claudeAgent", driverKind: "claudeAgent", model: "claude-haiku-5-5" } as const;
export const claudeSonnet = { providerInstanceId: "claudeAgent", driverKind: "claudeAgent", model: "claude-sonnet-5-5" } as const;
export const codexModel = { providerInstanceId: "codex", driverKind: "codex", model: "example-codex-model" } as const;
export const cursorModel = { providerInstanceId: "cursor", driverKind: "cursor", model: "example-cursor-model" } as const;

const limits = {
  maxActiveChildren: 2,
  maxNestedDepth: 0,
  maxDevelopersPerRun: 1,
  taskTimeoutSeconds: 600,
  maxAttemptsPerTask: 2,
};

export const ceiling = (overrides: Partial<EnvironmentCeiling> = {}): EnvironmentCeiling => ({
  environmentId: "test-env",
  allow: [claudeHaiku, claudeSonnet, cursorModel],
  forbiddenDrivers: [],
  allowedRuntimeModes: ["approval-required", "auto-accept-edits", "auto", "full-access"],
  allowedIsolation: ["shared", "worktree"],
  limits: { ...limits, maxActiveChildren: 4, maxNestedDepth: 2, maxDevelopersPerRun: 2, taskTimeoutSeconds: 1200, maxAttemptsPerTask: 3 },
  ...overrides,
});

export const corporateProfile = (overrides: Partial<Profile> = {}): Profile => ({
  id: "corporate",
  allow: [claudeHaiku],
  forbiddenDrivers: ["codex"],
  allowedRuntimeModes: ["approval-required", "auto-accept-edits"],
  allowedIsolation: ["worktree"],
  limits,
  ...overrides,
});

export const personalProfile = (overrides: Partial<Profile> = {}): Profile => ({
  id: "personal",
  allow: [claudeHaiku, cursorModel],
  forbiddenDrivers: [],
  allowedRuntimeModes: ["approval-required", "auto-accept-edits", "auto"],
  allowedIsolation: ["shared", "worktree"],
  limits,
  ...overrides,
});

export const request = (overrides: Record<string, unknown> = {}): TaskRequest =>
  ({
    runId: "run-1",
    taskId: "task-1",
    attempt: 1,
    role: "developer",
    objective: "Implement the feature.",
    acceptanceCriteria: [{ id: "ac-1", text: "It works." }],
    git: { baseSha: SHA_A, baseRef: "refs/heads/feat/example" },
    requested: { ...claudeHaiku, runtimeMode: "auto-accept-edits", interactionMode: "default", isolation: "worktree" },
    limits: { timeoutSeconds: 300, maxAttempts: 1 },
    ...overrides,
  }) as TaskRequest;

export const state = (overrides: Partial<RunState> = {}): RunState => ({
  activeChildren: 0,
  developersInRun: 0,
  nestedDepth: 0,
  baseShaResolved: true,
  reviewShaDescendsFromBase: null,
  ...overrides,
});
