# Provider Router

> **Status:** implemented in SEO-005 as a pure function: [`src/router/route.ts`](../../src/router/route.ts). Decision record: [ADR-0012](../decisions/0012-single-route-per-role-no-fallback.md). Evidence: [SEO-005](../evidence/SEO-005-provider-router.md).

The router answers one question: *for this role, under this profile, which provider, model and options do we ask T3 for?* Roles never name a provider ([roles.md](roles.md)); the routing table does.

## What it is not

- **Not an authorization layer.** The router grants nothing. Its choice is checked with the same function as the pre-flight (`checkRequested`, shared with `evaluateRequest`), and the request built from it still goes through `evaluateRequest` before delegation. Layers L0–L5 are unchanged ([policy-design.md](policy-design.md)).
- **Not a fallback chain.** One route per role per profile. If it is unavailable the result is `no-route`; the router never tries another provider or model ([ADR-0012](../decisions/0012-single-route-per-role-no-fallback.md)).
- **Not a source of identity.** Providers are matched on `(providerInstanceId, driverKind, model)`; the display label ("Grok Build", Q3) is ignored.

## Inputs

| Input | Origin | Trust |
|-------|--------|-------|
| `PolicyResolution` | `resolveEffectivePolicy(ceiling, profile)` | Authoritative. `deny-all` ⇒ `no-route`. |
| `RoutingTable` | Local configuration, one per profile. **No real table is committed.** | Parsed with a closed schema; a corporate table cannot contain a `codex` route. |
| Capability catalog | Snapshot of `orchestrator_capabilities` | Not authority. Says what T3 can run and which options a model has. Unknown fields are stripped. |
| `role` | Caller | Parsed against the closed role enum. |

## Decision order

First failure returns `no-route` with a reason; nothing is defaulted.

1. Policy is available.
2. Role is known.
3. Table parses and its `profileId` equals the effective policy's.
4. A route exists for the role.
5. `checkRequested`: driver not forbidden (and never `codex` in corporate), exact `(instance, driver, model)` in `allow`, runtime mode and isolation allowed.
6. Catalog parses, lists the provider instance with the same driver kind, `canRunChildTask` is true, and lists the model.
7. Options are translated.

## Output

`RoutedTarget`: role, the T3 `delegate_task` role (`architect→design`, `developer→implementation`, `reviewer→review`, `qa→test`), `providerInstanceId`, `driverKind`, `model`, `options`, explicit `runtimeMode`, `interactionMode`, `isolation`, and `notes`. `notes` records any translation that was not exact, so it is visible in the run record.

## Option translation

Option ids and value sets differ per provider and per model (observed in the catalog, [evidence](../evidence/SEO-005-provider-router.md)). The table therefore stores an abstract `reasoning` level (`low | medium | high | max`), and the router translates it:

- The option id is the first of `effort`, `reasoning_effort` that the model lists. `optimize_for` (Cursor Auto) is a cost trade-off, not reasoning, and is never used for it.
- The value is the nearest level the model offers on the scale `low < medium < high < xhigh < max`. A tie goes to the lower level. Values outside the scale (`ultrathink`, `auto`) are never chosen.
- If the model has no reasoning option, nothing is sent and a note says so. An id or value that the catalog does not list is never emitted.
- `fastMode`, `ultracode`, `contextWindow`, `thinking` and similar options are **never set by the router**; they keep the model default. They change cost or behaviour, not authorization, and the policy does not gate them.
- `options` is always present. An empty object clears options inherited from the parent thread (documented by T3, **not verified**), so a run does not depend on the parent's `effort`.

## Known limits

- A model that is absent from the catalog snapshot is `no-route`, even though T3 can run catalog models that the short list omits. The adapter must query the catalog (`search`) for the routed model before routing.
- Translation was verified only against the catalog schema. No delegation was executed in SEO-005, so T3 acceptance of a translated option on a real run is **documented, not verified**, except `effort` on `claudeAgent` (SEO-002 E05b).
- The router cannot know whether a model is *corporately authorized*; that is the allowlist (Q4, still open). Until it is filled the corporate table can produce no route.
- Runtime failure handling (retry, cancel) is SEO-009, not the router's job.
