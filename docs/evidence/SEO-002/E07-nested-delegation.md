# E07 — Controlled nested delegation

**Status: VERIFIED** (propagation of cancellation: NOT_EXECUTED)

| Field | Value |
|-------|-------|
| Objective | Check whether a child can delegate; observe depth, permission inheritance, visibility |
| Limits | One child + at most one grandchild; `claudeAgent` / `claude-haiku-5-5` only; grandchild returns a harmless string |

## Operations

Child `seo002-e7-v1` (`async`, `shared`) was asked to inventory its tools, call `orchestrator_capabilities`, and make exactly one `delegate_task` call with fixed parameters (`clientRequestId: seo002-e7-grandchild-v1`).

## Observed

| Check | Result | Source |
|-------|--------|--------|
| Child has `delegate_task`, `task_status`, `task_cancel`, `orchestrator_capabilities` | Yes (deferred, loadable) | child self-report, consistent with process flags |
| Child has `t3_thread_launch`, `create_threads` | Listed (not called) | child self-report |
| Child has Claude `Agent` and `Workflow` | Available directly (not called) | child self-report |
| T3 tools pre-approved for children | Every observed Claude child process runs with `--allowedTools=mcp__t3-code__*` | **process flags, verified** (see E09) |
| Child `orchestrator_capabilities` | `inheritedProviderInstanceId: claudeAgent`, `inheritedModel: claude-haiku-5-5`, `runtimeMode: full-access`, `parentThreadId` = the child's own thread | child-reported tool output |
| Grandchild created | Yes: thread `…%3A62506a93-…%3Adelegate-task%3Aseo002-e7-grandchild-v1` | **verified by parent `t3_thread_read`** |
| Depth | 2 (root → child → grandchild); grandchild `parentThreadId` = child thread | verified |
| Grandchild provider/model | `claudeAgent` / `claude-haiku-5-5`, `executedModel: claude-haiku-5-5` | verified |
| Permission inheritance | Grandchild `runtimeMode: full-access` | verified |
| Visibility | Root can read the grandchild thread by ID | verified |
| Grandchild result | `E7-NESTED-OK` (≈ 1.4 s run) | verified |
| Role preamble for `role: general` | None (task text delivered verbatim) | verified |

## Findings

1. **Any child can delegate further**, to any provider/model the T3 server advertises, with runtime mode up to its own. Depth and provider restrictions are **instruction-only** today.
2. No native depth limit or delegation-disable switch was found (see E09).
3. Cancellation propagation (`task_cancel` stops "its delegates") is documented but was **not executed**: the grandchild completed before it could be safely tested.

## Limitations

The tool inventory is self-reported by the child; the pre-approval of all T3 tools is independently verified from process arguments.
