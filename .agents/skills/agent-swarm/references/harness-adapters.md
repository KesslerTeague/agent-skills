# Harness Adaptation Guide (Optional Notes)

This skill is designed to work on **any** agent harness or model. Match your execution mechanics to the capabilities available in your current environment without changing the core coordinator/worker/verifier/board protocol.

## Tier 1: Harnesses with Parallel Subagent Delegation

Applies to harnesses that can launch multiple independent subagents in parallel and message or await them (for example, Antigravity subagents, Freebuff subagents, Claude Code subagents, Cursor subagents, Codex subagents).

- **Spawning workers:** Launch one independent subagent per named worker in parallel. Pass each subagent:
  1. Its member name (e.g., `@parser`) and role.
  2. The path to the shared swarm directory (`<swarm-dir>`) and `BOARD.md`.
  3. Its exact public brief (Goal, Owns, Must not touch, Workspace path, Done criteria).
  4. Instructions to post updates via `swarm-ctl.mjs post` (or return a formatted board post if it lacks shell access).
- **Waking idle workers (fix rounds):** When `@verifier` reports issues for `@parser`, **reuse/message the existing `@parser` subagent** if the harness supports messaging active/idle subagents—preserving its conversation context. If the harness only supports one-shot subagents, spawn a fresh follow-up subagent that reads `BOARD.md` (specifically its brief and `@verifier`'s review post) before applying the fix.
- **Cross-model verification:** If the harness allows choosing a model when spawning a subagent, honor user requests like "run `@verifier` on a different model" by setting the verifier's model parameter and recording it in `roster.json` (`--model <name>`).
- **Zero-token waiting:** After dispatching a parallel wave, wait reactively for subagents to finish rather than polling in a loop.
- **Stall monitoring:** If the harness supports background timers/schedules and the swarm is long-running, optionally spawn a lightweight `@monitor` or set a one-shot stall check. Otherwise, perform stall checks between waves as the coordinator.

## Tier 2: Harnesses with Shell Execution Only (No Native Subagent Tool)

Applies to minimal CLI agents or harnesses that can run terminal commands and Git, but cannot spawn built-in subagents.

- **Option A — Headless worker CLIs (if available and user-approved):** The coordinator can still initialize `.swarm/<id>/`, create per-worker Git worktrees (`--workspace worktree`), and dispatch worker prompts to a configured headless agent CLI in parallel background jobs, collecting exit statuses and board posts.
- **Option B — Strict role-isolated waves (single agent, zero extra tooling):**
  1. Run the **Coordinator pass**: initialize the board, split the task, write all public briefs to `BOARD.md`.
  2. Execute each **Worker pass** strictly one slice at a time, honoring only that worker's `Owns` / `Must not touch` rules, posting a structured update to the board after each slice.
  3. Execute an explicit **Adversarial Verifier pass**: re-read the full `git diff` from scratch with a skeptical lens (do not rely on memory from the implementation pass), run every test/lint command fresh, and record defects on the board before fixing them.

## Tier 3: Harnesses with a Built-in Native Swarm Utility

Some harnesses (such as Antigravity's built-in `/swarm` command) ship with a dedicated native swarm runtime and live UI pane.

- **Important:** Do **not** invoke a harness's internal/native swarm tool unprompted unless the user explicitly requested the native utility or invoked its built-in slash command.
- When this portable `agent-swarm` skill is triggered, default to the portable workflow (standard subagent delegation + `.swarm/<id>/` shared board) so behavior stays consistent across harnesses and models.
- If the user asks how this compares to a harness's native `/swarm`, explain that this skill replicates the same coordinator/worker/verifier/board/worktree architecture portably using standard file, Git, and subagent primitives.

## Handling Tool Approvals & User Steering

- **Coordinator is the user's interface:** When the user changes scope, priorities, or constraints mid-swarm, update the board as `@coordinator` mentioning the affected `@worker`(s), then forward the updated instructions to those workers.
- **Direct worker steering:** If the user addresses a specific worker (e.g., "`@verifier` also run integration tests"), post the steering note on the board for traceability and route it directly to `@verifier`.
- **Quota / rate-limit pauses:** If any worker fails due to quota exhaustion or model unavailability, mark it `paused` on the board, report the error once to the user, and ask whether to switch models, reassign the slice, or wait—never silently retry-loop or switch models without user awareness when a model choice was requested.
