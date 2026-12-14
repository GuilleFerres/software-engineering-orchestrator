# E08 — Work handoff between agents

**Status: VERIFIED**

| Field | Value |
|-------|-------|
| Objective | An independent Reviewer reviews exactly the E02 commit without the Developer's history or uncommitted changes |
| Preconditions | Commit `e47bac55f9d20ede5d3feca677916b3fcc8be096` on `t3/seo-002-e2-worktree-isolation` (E02) |

## Operations

`delegate_task` `role: review`, `isolation: worktree`, `mode: wait`, `clientRequestId: seo002-e8-v1`, `claudeAgent` / `claude-haiku-5-5`. Handoff package in `task`: commit SHA, branch, original objective, acceptance criteria AC1–AC5. Read-only git commands only (instruction).

## Observed

| Check | Result |
|-------|--------|
| Reviewer location | Own worktree `~/.t3/worktrees/…/t3-6d29272f-…`, own branch `t3/seo-002-e2-handoff-review`, `HEAD` `923a6ec` |
| Marker in reviewer's own tree | Absent (expected; reviewer is not on the experimental branch) |
| Access to the reviewed commit | Yes, via shared object store and refs |
| AC1–AC5 | All PASS; reviewer noted the trailing newline and the `Co-Authored-By` trailer |
| Parent re-check | Parent independently confirmed parent SHA, message body with trailer, file content ending in `\n`, branch → `e47bac5` |
| Commit modified | No (`e47bac5` unchanged; no merge) |

## Handoff mechanism

`task` text (SHA + branch + objective + criteria) + **shared Git object database** across T3 worktrees. The reviewer needs no Developer history and no uncommitted state.

## Limitations

- The reviewer ran with inherited `full-access`; "read-only" was instruction-only.
- Handoff relies on all worktrees sharing one repository; cross-machine handoff would need a push or bundle (not tested).
- Unexpected trailers added by agents (attribution) can break exact-match criteria; contracts should specify subject-only or allow trailers.
