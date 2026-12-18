# E04 — Task lifecycle and cancellation

**Status: VERIFIED** (second attempt; first attempt blocked by the provider harness)

| Field | Value |
|-------|-------|
| Objective | Observe async task states, completion events, incremental read, cancellation, repeated cancellation, residual processes |
| Preconditions | `claudeAgent` / `claude-haiku-5-5`; `isolation: shared`; no file changes requested |
| Limits | Max 2 attempts; idle waits only (no CPU load) |

## Attempt 1 — `seo002-e4-v1`

Task: `echo`, then `sleep 40 && echo …` twice.

- Step 2 **blocked by the Claude Code harness**: `Blocked: sleep 40 followed by: echo … To wait for a condition, use Monitor … use run_in_background …`. The child stopped as instructed.
- Task completed on its own (`startedAt 14:19:16.638Z`, `completedAt 14:19:23.063Z`).
- **Completion event delivered to the parent automatically** as a message in the parent turn (no polling).

## Attempt 2 — `seo002-e4-v2`

Task: `echo`, then `timeout 90 tail -f /dev/null; echo …` twice.

| Time (local) | Operation | Observation |
|--------------|-----------|-------------|
| 15:19:32 | `delegate_task` `mode: async` | Returned immediately: `status: starting`, `workState: working`, `executedModel: null`, `next: "Completion wakes this thread. Do not wait on it or poll it."` |
| 15:19:35 | `ps` | No wait process yet |
| ~15:19:36 | `t3_thread_read view: activity` | Step 1 `completed`; step 2 `command_execution` `status: running`; thread `status: running` |
| 15:19:39 | `ps` | Wrapper shell (pid 725159) → `timeout 90 tail -f /dev/null` (725160) → `tail` (725161) |
| 15:19:39 | `task_cancel` #1 | `status: cancel_requested` |
| 15:19:43 | `task_cancel` #2 | `status: interrupted` (idempotent, no error) |
| 15:19:43 | `ps` | **No residual processes** (all three PIDs gone) |
| after | `task_status` | `status: interrupted`, `workState: result_available`, summary: `Child task ended with status interrupted. Stopped by an agent: SEO-002 E4: intentional cancellation test.`; a `resultContextTransferId` was issued |

## Observed states

Task/thread statuses seen: `starting`, `running`, `completed`, `interrupted`, `cancel_requested` (cancel response). `workState`: `working`, `result_available`.

## Findings

1. Async delegation, event-driven completion, incremental activity reads, and cancellation all work.
2. Repeated cancellation is safe and returns the terminal state.
3. Cancellation kills the child's process tree within ~4 s.
4. Provider harness rules (e.g. Claude Code blocking foreground `sleep`) can change child behavior; orchestration must tolerate provider-specific tool restrictions.

## Limitations

Cancellation propagation to nested delegates is documented but not tested (see E07).
