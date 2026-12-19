---
name: agent-swarm
description: >-
  Portable multi-agent swarm orchestration and coordination modeled on
  coordinator, named parallel workers, adversarial verifiers, isolated
  workspaces, and a shared append-only message board. Use when a task splits
  cleanly across independent files, packages, test suites, or parallel
  investigation tracks, when the user asks to run an agent swarm or parallel
  team with independent verification, or when cross-model review is requested.
  Do not use for small single-file fixes or quick questions.
metadata:
  version: "1.0"
---

# Agent Swarm Orchestration

Coordinate a team of named agents—a **coordinator**, specialized **workers**, and independent **verifiers**—working in parallel and collaborating on one shared, append-only message board. Works across any agent harness or model.

## When to Use (and When Not to Use)

- **Use this skill** when a task is broad and divides cleanly into non-overlapping files, modules, packages, test suites, or parallel investigation tracks, and benefits from parallel execution plus independent verification.
- **Do not use this skill** for small single-file edits, quick questions (handle directly), a single isolated side lookup (delegate one subagent), or tightly coupled bugs/algorithms that cannot be partitioned cleanly. See `./references/patterns-and-prompts.md` for mode comparisons and canonical team shapes.

## Core Principles

1. **Coordinator orchestrates; workers execute.** Once you assume the `@coordinator` role, do **not** implement the technical slices yourself. Split work, issue briefs, judge results, resolve cross-slice conflicts, handle user steering, and report status.
2. **Non-overlapping ownership.** Every worker gets a clean context and explicit `Owns` and `Must not touch` boundaries so parallel edits never collide.
3. **One shared message board.** All briefs, handoffs, questions, diff summaries, review findings, and `[done]` signals live on one ordered, append-only board (`BOARD.md` / `board.jsonl`) using `@name`, `@group`, or `@all` mentions. No private worker-to-worker backchannels.
4. **Adversarial verification.** Pair workers with a dedicated `@verifier` (typically **1 `@verifier` per 2–4 workers**) that audits real diffs, checks boundaries and test integrity, and runs real verification commands before sign-off.
5. **Safe workspace isolation.** Use the shared workspace by default when owned files and builds do not collide; use isolated Git worktrees when parallel edits or builds could interfere. **Never remove a worktree worker before landing its changes.**
6. **Zero-cost waiting & calm error handling.** Idle members park in `waiting` until mentioned—never poll in a loop. If a member hits quota or a hard blocker, mark it `paused`, report once, and wait for steering or a model switch.

## Procedure

### 1. Scope & Partition the Task

1. Inspect the repository just enough (read key directory listings, test setup, or failing output) to partition the task cleanly.
2. Choose a short swarm title and split the work into **2–6 independent slices** (or a sharded pool such as `@fix-1`..`@fix-N` for uniform per-package tasks).
3. Assign **at least one `@verifier`** (unless the task is purely read-only research where `@coordinator` synthesizes peer-checked findings).
4. Choose workspace mode:
   - `shared` (default): owned files are strictly disjoint and builds/tests won't collide.
   - `worktree`: workers edit overlapping build artifacts, run competing test runners, or touch risky cross-cutting areas (requires Git).
5. Note any user model preferences (for example, pinning `@verifier` to a different model than coding workers if the harness supports per-subagent model selection).

### 2. Initialize the Shared Board

Initialize the swarm directory (default `.swarm/<swarm-id>/`; automatically added to `.git/info/exclude` inside Git repos so it stays untracked):

```text
node ./scripts/swarm-ctl.mjs init --title "<short title>" --goal "<concise goal>"
```

- If Node.js or shell execution is unavailable, create `BOARD.md` manually following `./references/board-protocol.md`.
- Always pass the **absolute path** to `<swarm-dir>` (and `<skill-dir>/scripts/swarm-ctl.mjs`) in worker briefs so every agent writes to the exact same board.

### 3. Register Workers & Post Public Briefs

For each worker, investigator, and verifier, register them and post their public brief to the board (use `./assets/brief-template.md` as the starting point):

```text
node ./scripts/swarm-ctl.mjs add --dir "<swarm-dir>" --name <name> --role <worker|verifier|investigator|monitor> --owns "<paths>" --avoid "<paths>" --done "<verification & reporting criteria>" --workspace <shared|worktree> --model "<model>"
```

- For homogeneous pools, pass `--count <N>` or `--tasks "slice-a||slice-b||slice-c"` to create `<name>-1`..`<name>-N`.
- Immediately share a concise roster summary with the user showing:
  - Swarm title and board path (`<swarm-dir>/BOARD.md`)
  - Each `@member`, its role, owned paths, workspace mode, and assigned model
  - How the user can steer (reply to `@coordinator` for scope changes, or target `@<name>` directly)

### 4. Dispatch & Coordinate Waves

Adapt dispatch to your current harness (see `./references/harness-adapters.md` for parallel-subagent, CLI-only, and single-agent fallback mechanics):

1. **Implementation / Investigation Wave:** Launch all independent workers in parallel with their complete public brief, workspace path, and board path. Wait reactively for them to report.
2. **Board Sync:** Confirm each worker posted its diff summary, commands run, and results to the board (mentioning `@verifier` or `@coordinator`) and parked in `waiting`. If a worker lacked shell access to run `swarm-ctl.mjs`, append its returned report to the board as `@coordinator` on its behalf.
3. **Cross-Worker Questions & Steering:** If a worker posts a `question` or `blocker` affecting another slice or shared interface, resolve it publicly on the board mentioning the relevant `@worker`(s) before proceeding.
4. **Optional Stall Check (`@monitor`):** On long-running async swarms, only nudge if all members go quiet before `[done]` or a `waiting` member has unhandled `pending_wakeup` mentions (`swarm-ctl.mjs status --dir "<swarm-dir>"`).

### 5. Adversarial Verification & Fix Loop

1. Once workers finish their slices (and commit to their branches if using `worktree`), wake or launch `@verifier` with:
   - The list of workers, diffs/branches, and board path
   - Exact test, lint, typecheck, race-detector, or live integration checks to run
2. `@verifier` must independently:
   - Inspect actual diffs (`git diff` / branch diffs) rather than trusting worker summaries
   - Verify every worker stayed within its `Owns` / `Must not touch` boundaries
   - Verify no existing tests or assertions were deleted, skipped, or weakened
   - Execute the required verification suite directly and report real output
3. **Fix Loop:** If `@verifier` finds defects, it posts concrete findings mentioning the owning `@worker` (file/line, reproduction command, expected vs. actual). Wake or message that `@worker` to fix and re-report to `@verifier`. Repeat until `@verifier` posts `VERIFIED` mentioning `@coordinator` with command outputs.

### 6. Land Changes, Retire Workers & Close

1. **Land isolated worktrees first:** For every `worktree` worker, verify its working tree is clean and committed, then merge/cherry-pick into the target branch before cleanup:
   ```text
   node ./scripts/swarm-ctl.mjs land --dir "<swarm-dir>" --member <name>
   ```
   If merge conflicts occur, resolve them cleanly (or assign a focused worker) and re-run `@verifier` on the integrated branch.
2. **Post-integration check:** Whenever multiple worker branches were landed, confirm the combined repository builds and passes the full test suite.
3. **Retire & Close:**
   - Optionally retire finished workers (`swarm-ctl.mjs kill --dir "<swarm-dir>" --member <name>` — refuses if unlanded worktree commits remain).
   - Close the swarm with a final `[done]` board post:
     ```text
     node ./scripts/swarm-ctl.mjs close --dir "<swarm-dir>" --summary "<final outcome>"
     ```
   - Generate the interaction graph if helpful (`swarm-ctl.mjs graph --dir "<swarm-dir>"`).
4. **Report to the user:** Present a concise final summary covering what each worker delivered, what `@verifier` verified (exact commands & pass counts), any remaining caveats, and a link to `<swarm-dir>/BOARD.md`.

## Verification

Before closing the swarm and reporting completion to the user, verify:
- Every assigned slice has been checked by `@verifier` (or peer-checked for read-only investigations) with real command output or file:line evidence.
- All isolated Git worktrees have been landed and cleaned up (no stranded branches or uncommitted changes).
- `git status` is clean of `.swarm/` runtime files.
- The board contains a clear `[done]` post summarizing the outcome.

## Edge Cases & Constraints

- **Quota / rate-limit errors:** Mark the affected member `paused` (`swarm-ctl.mjs status --dir "<swarm-dir>" --member <name> --state paused`), surface the error once to the user, and wait for instructions (resume, switch model, or reassign). Never retry-loop.
- **Model switching:** If a worker is moved to another model mid-swarm, log the switch on the board (`swarm-ctl.mjs status --dir "<swarm-dir>" --member <name> --model "<new-model>"`) and preserve its context/history from the board rather than starting over.
- **Permanent retirement:** Once a worker is `killed`, do not revive it—register a new named worker if more work is needed.
- **Overlapping edits discovered mid-run:** Pause conflicting workers, clarify interface ownership on the board, or migrate them to `--workspace worktree` before continuing.
- **Supporting files:**
  - Board schema, states, and manual fallback: `./references/board-protocol.md`
  - Team patterns and example prompts: `./references/patterns-and-prompts.md`
  - Cross-harness adaptation notes: `./references/harness-adapters.md`
  - Copy-ready brief templates: `./assets/brief-template.md`
  - Portable board & worktree CLI: `./scripts/swarm-ctl.mjs`
