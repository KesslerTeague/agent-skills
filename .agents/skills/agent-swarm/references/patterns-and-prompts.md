# Canonical Swarm Patterns & Prompt Examples

Use these patterns to choose the right team shape, workspace mode, and verification loop for common multi-agent workloads.

## Choosing the Right Orchestration Mode

Before launching a swarm, verify that swarm orchestration is the best fit:

| Pattern | Best For | Why |
| --- | --- | --- |
| **Single Agent** | Small fixes, single-file edits, quick questions | Lowest latency and token overhead; no coordination cost. |
| **Single Subagent** | One focused side task (codebase lookup, browser check, isolated test run) | Keeps main context clean without spinning up a full team. |
| **Deep Single-Track Loop** | Tightly coupled bugs, subtle race conditions, tricky algorithms | Hard problems that cannot be cleanly partitioned benefit from iterative challenge-and-refine on one thread rather than parallel file slicing. |
| **Agent Swarm (This Skill)** | **Broad tasks that split cleanly across independent files, packages, test suites, or research tracks** | Parallel progress in clean contexts + adversarial `@verifier` sign-off on one shared board. |
| **Long-Horizon Milestone Plan** | Multi-day migrations or open-ended architecture overhauls | Needs upfront specification interviews and formal milestone gates beyond a single swarm run. |

---

## Pattern 1: Parallel Implementation Across Independent Files

**Use when:** Adding similar capabilities or isolated modules across 2–6 non-overlapping files or packages.

- **Workspace mode:** `shared` (if files and test invocations don't collide) or `worktree` (if builds/generated files overlap).
- **Roster:** One worker per file/module (`@users-route`, `@orders-route`, `@products-route`) + one `@verifier`.
- **Flow:**
  1. Coordinator registers all workers with disjoint `Owns` / `Must not touch` boundaries and posts public briefs.
  2. Workers implement changes + unit tests in parallel, then post diff summaries and test outputs to `@verifier`.
  3. `@verifier` reviews all diffs, checks consistency across modules, runs the full test suite, and either sends targeted fixes to the owning worker or signs off to `@coordinator`.

**Example task:**
> Add input validation to the three API handlers in `src/routes/users.ts`, `src/routes/orders.ts`, and `src/routes/products.ts`. Give each handler its own worker, add tests next to each handler, and have a verifier run the full test suite when they finish.

---

## Pattern 2: Cross-Model Coding & Adversarial Verification

**Use when:** Correctness, concurrency safety, security, or regression prevention is critical and the harness lets you choose different models per subagent.

- **Workspace mode:** `shared` or `worktree`.
- **Roster:** Implementation workers (`@httpclient`, `@webhooks`) on Model A + `@verifier` pinned to Model B.
- **Flow:**
  1. Workers implement the feature and write tests.
  2. `@verifier` (running on a different model family/tier to reduce correlated blind spots) inspects the diffs specifically for edge cases, race conditions, and weakened assertions, then runs race/stress checks (e.g., `go test -race ./...`).
  3. Any finding is posted to the owning worker on the board; the worker fixes and re-submits until `@verifier` passes with evidence.

**Example task:**
> Add retry with exponential backoff to `pkg/httpclient` and `pkg/webhooks`. Run `@verifier` on a different model than the workers, check for race conditions, confirm existing tests were not weakened, and run `go test -race ./...`.

---

## Pattern 3: Parallel Read-Only Investigation

**Use when:** Diagnosing performance bottlenecks, tracing root causes across subsystems, or auditing multiple hypotheses simultaneously.

- **Workspace mode:** `shared` (strictly read-only; no edits allowed).
- **Roster:** 2–4 read-only investigators (`@imports`, `@config`, `@plugins`) + optional `@verifier` (or `@coordinator` synthesis).
- **Flow:**
  1. Each investigator explores its assigned subsystem, gathers concrete measurements/file:line citations, and posts evidence to the board.
  2. Investigators cross-check each other's findings on the board to eliminate duplicate or contradictory theories.
  3. Coordinator synthesizes a ranked list of root causes and actionable fixes with supporting evidence.

**Example task:**
> Find out why the CLI takes four seconds to start. Have three read-only workers investigate module imports, configuration loading, and plugin discovery separately, then combine their findings on the board into a ranked list of fixes.

---

## Pattern 4: Multi-Package Test Repair (Sharded Pool)

**Use when:** A large test suite has failures scattered across multiple packages or suites.

- **Workspace mode:** `worktree` (if tests mutate fixtures/builds) or `shared` (if packages are independent).
- **Roster:** Sharded pool (`@fix-1` .. `@fix-N`, one per broken package) + one `@verifier`.
- **Flow:**
  1. Coordinator runs (or delegates) an initial test discovery pass to group failing tests by package.
  2. Coordinator spawns one worker per broken package with an explicit constraint: **fix root causes without deleting or weakening assertions**.
  3. Once all workers report passing package tests, coordinator wakes `@verifier` to audit diffs for weakened tests and re-run the entire repository suite.

---

## Pattern 5: Parallel Build + Live UI / Integration Verification

**Use when:** Building a multi-subsystem interactive app (for example, `@world`, `@physics`, `@gameplay`, `@ui`) where unit tests alone aren't enough.

- **Workspace mode:** `worktree` during heavy parallel construction, landed into an integration branch before end-to-end testing (or `shared` with strict interface contracts agreed up front on the board).
- **Flow:**
  1. Coordinator defines shared interfaces/types first (or assigns a brief foundation slice before parallelizing).
  2. Feature workers build their subsystems in parallel against the agreed contract.
  3. `@verifier` integrates/checks diffs, runs automated tests, and exercises the running app (via headless browser, API requests, or smoke scripts) before signing off.

---

## Scaling Guidelines

- **Keep teams lean:** Start with 2–5 workers. Too many workers on tightly coupled code creates merge friction rather than speed.
- **Verifier ratio:** Budget **1 `@verifier` per 2–4 workers**. For 5–8 workers, split verification into two focused verifiers (e.g., `@verifier-backend` and `@verifier-frontend`).
- **Token & quota awareness:** Every worker is a full agent session, so swarms consume quota significantly faster than a single thread. Prefer smaller, well-scoped briefs and park idle workers (`waiting`) rather than polling them.
