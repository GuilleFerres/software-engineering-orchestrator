// Routing table: for one profile, which provider, model and options serve each role.
// One route per role, no fallback chain (policy-design.md: a denied request is never
// retried with another provider or model). Local configuration; no real allowlist or
// model choice is shipped in this repository.
import { z } from "zod";
import { DriverKind, InteractionMode, Isolation, ProfileId, Role, RuntimeMode } from "../contracts/schemas.js";

// Abstract intent. Provider option ids and value sets differ, so the router translates.
export const ReasoningLevel = z.enum(["low", "medium", "high", "max"]);
export type ReasoningLevel = z.infer<typeof ReasoningLevel>;

export const Route = z.strictObject({
  providerInstanceId: z.string().min(1),
  driverKind: DriverKind,
  model: z.string().min(1),
  reasoning: ReasoningLevel.optional(),
  runtimeMode: RuntimeMode,
  interactionMode: InteractionMode,
  isolation: Isolation,
});
export type Route = z.infer<typeof Route>;

export const RoutingTable = z
  .strictObject({
    profileId: ProfileId,
    routes: z.partialRecord(Role, Route),
  })
  .superRefine((table, ctx) => {
    for (const [role, route] of Object.entries(table.routes)) {
      if (table.profileId === "corporate" && route.driverKind === "codex") {
        ctx.addIssue({ code: "custom", message: `corporate table routes ${role} to the codex driver` });
      }
    }
  });
export type RoutingTable = z.infer<typeof RoutingTable>;
