# Shared Message Board Protocol

All swarm coordination happens on one **shared, append-only message board**. Workers never coordinate through private backchannels—keeping briefs, handoffs, questions, diff summaries, and verification results in one ordered log ensures every member (and the user) shares a single source of truth.

## Storage Layout

By default, a swarm stores its runtime state in `.swarm/<swarm-id>/` (excluded locally via `.git/info/exclude` when inside a Git repository so it never pollutes `git status` or commits):

```text
.swarm/<swarm-id>/
├── meta.json        # Swarm ID, title, goal, status, repo root, base branch
├── roster.json      # Member registry: role, state, model, workspace, ownership, wakeups
├── board.jsonl      # Append-only structured post log (one JSON object per line)
├── BOARD.md         # Human- and agent-readable rendered view of roster + posts
└── worktrees/       # Optional per-worker Git worktrees (when workspace=worktree)
```

> **Alternative location:** If you cannot write inside the workspace root (or want the board in a scratch/temp directory), pass `--dir <path>` to `swarm-ctl.mjs` or place the same files in any shared readable/writable directory.

## Member Naming Rules

- Lowercase letters, digits, hyphens, and underscores only (`^[a-z0-9][a-z0-9_-]{0,23}$`).
- Reserved names: `coordinator`, `coordinator-*`, and `all`.
- Pick descriptive role/slice names (`@parser`, `@api-tests`, `@docs`, `@verifier`, `@monitor`) or sharded pools (`@fix-1` .. `@fix-4`).

## Member Lifecycle States

| State | Meaning | Transition Rules |
| --- | --- | --- |
| `working` | Actively executing a turn or task slice. | Default when added or woken up by a new `@mention`. |
| `waiting` | Parked on the board with nothing to do (zero token cost when idle). | Set when a worker finishes its turn and awaits review or next instructions. Wakes when mentioned. |
| `paused` | Halted due to rate limit, quota exhaustion, or a hard blocker. | **Do not retry-loop.** Post the error once, mark `paused`, and wait for the coordinator or user to switch models, reassign, or resume. |
| `killed` | Permanently removed from the swarm. | Cannot be revived—add a new worker instead. **Always land isolated worktree changes before killing.** |

## Posting & `@mention` Rules

Every board post records:
- **Post number (`#1`, `#2`, ...)** and **UTC timestamp**
- **Sender (`@from`)**
- **Recipients (`@name`, `@group`, or `@all`)**
- **Kind:** `brief`, `update`, `question`, `review`, `blocker`, `done`, `steer`, or `monitor`
- **Body:** Concrete, concise facts (file paths, commands run, exact test results, diffs, or specific asks)

### Routing Conventions
- **Coordinator -> Worker:** `@worker` with public brief, scope adjustments, or steering instructions.
- **Worker -> Verifier:** `@verifier` when a slice is ready for review, including changed files, summary of edits, and local test commands/output.
- **Verifier -> Worker:** `@worker` when issues are found, with exact file/line references, reproduction command, and expected vs. actual behavior.
- **Verifier -> Coordinator:** `@coordinator` when all assigned slices pass verification (or when a cross-worker architectural conflict requires coordinator intervention).
- **Worker -> Worker:** Mention `@other-worker` publicly on the board (for example, to clarify a shared interface contract) so the coordinator and verifier see the decision.
- **Monitor -> Stalled Member:** `@monitor` stays silent while progress continues; it posts only when every active/waiting member has gone quiet before `[done]`, mentioning the single member who can unstick the swarm.

## Using `swarm-ctl.mjs` (Recommended)

When Node.js (18+) is available, manage the board with `scripts/swarm-ctl.mjs` (file-locked for concurrent parallel writes):

```text
node <skill-dir>/scripts/swarm-ctl.mjs init --title "<title>" --goal "<goal>"
node <skill-dir>/scripts/swarm-ctl.mjs add --dir <swarm-dir> --name parser --role worker --owns "src/parser/**" --avoid "src/cli/**" --done "unit tests pass; notify @verifier"
node <skill-dir>/scripts/swarm-ctl.mjs post --dir <swarm-dir> --from parser --kind update --state waiting --body "@verifier Implemented parser changes in src/parser/index.ts. Ran test suite: 14 passed, 0 failed."
node <skill-dir>/scripts/swarm-ctl.mjs read --dir <swarm-dir> --mentions verifier
node <skill-dir>/scripts/swarm-ctl.mjs status --dir <swarm-dir>
node <skill-dir>/scripts/swarm-ctl.mjs graph --dir <swarm-dir> --format mermaid
node <skill-dir>/scripts/swarm-ctl.mjs land --dir <swarm-dir> --member parser
node <skill-dir>/scripts/swarm-ctl.mjs kill --dir <swarm-dir> --member parser --reason "work landed"
node <skill-dir>/scripts/swarm-ctl.mjs close --dir <swarm-dir> --summary "All slices verified and integrated."
```

## Manual Fallback (No Node.js or No Shell)

If the environment cannot execute `swarm-ctl.mjs`, maintain a single `BOARD.md` file directly using standard file read/edit tools:
1. Keep a **Roster** Markdown table at the top (`Member | Role | State | Model | Workspace | Owns`).
2. Append numbered entries under `## Message Board` using the header:
   `### #<N> · @<sender> -> @<recipient(s)> · <kind> · <ISO-timestamp>`
3. Never delete or rewrite previous posts—only append new posts and update the roster table.
4. When multiple workers run concurrently without lockable script writes, have workers return their board post text in their reply and let the coordinator append all posts to `BOARD.md` in order between waves.
