---
name: game-architecture
description: >-
  Designs, documents, scaffolds, and audits pragmatic, engine-agnostic code
  architecture for solo-developed single-player games and multiplayer
  "friend-slop" co-op/party games. Use when the user asks to plan game code
  structure, design a game loop, state machine, save system, or folder layout,
  architect host-authoritative or room-code multiplayer networking and physics
  sync, scaffold initial game modules, or refactor tangled game code. Do not
  use for initial game concepting/pitch briefs (use game-design) or tactile
  polish/juice tuning (use game-feel).
metadata:
  version: "1.0"
---

# Game Architecture

Design, document, scaffold, or audit a clean, low-friction game codebase built for a solo developer—serving both **single-player games** and **multiplayer "friend-slop" games** (chaotic co-op, party, physics-comedy, and drop-in session games) without enterprise over-engineering.

## When to Use

- Turning a game brief (`docs/game/brief.md`) into a concrete technical blueprint saved at `docs/game/architecture.md`.
- Designing game loops, top-level state machines, module boundaries, data-driven config layouts, input abstraction, or versioned save/load schemas.
- Planning solo-friendly multiplayer networking (host-authoritative listen-server or thin relay, room-code lobbies, authority boundaries, physics/ragdoll sync, disconnect/late-join handling).
- Scaffolding an initial project folder structure or auditing/refactoring an existing game codebase for circular dependencies, state bugs, reset leaks, or network desyncs.

## Inputs & Prerequisites

- **Preferred**: Existing `docs/game/brief.md` (shared suite contract defining solo vs. friend-slop mode, player count, core verbs, session lifecycle, and the "Not In v1" cut list).
- **Optional**: Existing source tree (for audits/refactors) and target runtime/engine (web/JS/TS, Godot, Unity, Unreal, Python, Rust, etc.).
- If `docs/game/brief.md` is missing, gather up to 5 quick answers before designing:
  1. Target engine/language and platform (browser, desktop, local couch, etc.).
  2. Mode and player count: single-player, local couch co-op, or online friend-slop multiplayer.
  3. Core gameplay verbs and physics intensity (arcade movement vs. chaotic physics props/ragdolls).
  4. Target session length and replay loop (e.g., 5–15 min rounds with quick rematch vs. continuous campaign).
  5. Persistence needs (none, settings/cosmetics only, or full mid-run/campaign saves).

## Procedure

### 1. Read Context & Select Workflow Mode
- Read `docs/game/brief.md` if present, and inspect any existing project layout to match the user's language, engine idioms, and current complexity.
- Identify the game mode (**Single-Player**, **Local Co-op**, or **Online Friend-Slop**) and the requested workflow:
  - **Design**: Produce or update `docs/game/architecture.md`.
  - **Scaffold**: Produce `docs/game/architecture.md` and generate minimal, compiling skeleton modules matching the folder map.
  - **Audit / Refactor**: Inspect the existing codebase against the rules below, report concrete issues ranked by severity, and apply minimal-diff fixes (updating `docs/game/architecture.md` if present).
- Consult `./references/patterns.md` when weighing state machine structures, event bus vs. direct references, composition vs. ECS, or multiplayer authority tradeoffs.

### 2. Define Game Loop & Top-Level State Machine
- Split the main loop into **fixed-timestep simulation** (physics, movement integration, timers, AI, network ticks) and **variable-timestep presentation** (rendering, transform interpolation, camera smoothing, particles, UI).
- Clamp raw frame delta (`dt`, e.g., `<= 0.1s`) before feeding the fixed-step accumulator to prevent spiral-of-death freezes after tab switches or frame hitches.
- Define an explicit high-level state machine with strict `onEnter` / `onExit` hooks:
  - **Solo**: `Boot -> Menu -> Playing <-> Paused -> Results -> Playing | Menu`
  - **Multiplayer**: `Boot -> Menu -> Lobby -> Loading -> Playing -> Results -> Lobby` (pause is a local UI overlay that does not freeze the shared simulation).
- Specify a single deterministic **Reset Contract** executed on `Playing.onExit` (or before round start) that clears timers, transient entities, held physics joints, and round-scoped event listeners.

### 3. Establish Module Boundaries, Ownership & Event Bus
- Enforce **one-way dependencies**: `Presentation / UI -> Read-Only State & Events <- Simulation / Rules`. Simulation modules must never import or mutate UI components directly.
- Default to **shallow composition** (focused components or plain data structs + systems) over deep inheritance hierarchies; reserve full ECS only for games simulating thousands of uniform entities (see `./references/patterns.md`).
- Separate communication channels cleanly:
  - **Direct references / interfaces** for tight same-frame simulation logic (collision queries, inventory checks, damage math).
  - **Typed Event / Signal Bus** for cross-cutting notifications (`OnPlayerDamaged`, `OnItemDropped`, `OnRagdollLaunched`, `OnRoundEnded`) consumed by audio, VFX, HUD, and scoring.
- Assign a **single source of truth** for every piece of mutable state (HP, score, round phase, objective count, item holder). Never mirror authoritative gameplay counters inside UI state.

### 4. Design Data-Driven Configs & Input Abstraction
- Move tunable constants (movement speeds, jump arcs, cooldowns, spawn tables, hazard timers, throw impulses) into plain external config files (JSON/TOML/engine data tables) instead of scattering magic numbers through logic. This lets later polish passes (`game-feel` / `docs/game/polish.md`) tune feel safely without touching simulation code.
- Abstract raw devices into **semantic actions** (`Move`, `Look`, `Jump`, `Grab`, `Interact`, `Use`, `Emote`, `Pause`) tagged by `playerSlot` / `deviceId`. Keep the input frame contract identical for local keyboard/mouse, additional couch gamepads, and remote network input packets.
- Sample/buffer discrete button presses cleanly at the input-to-fixed-step boundary so single-frame presses are never silently dropped between simulation ticks.

### 5. Specify Lightweight Versioned Save/Load
- Persist only what the game genuinely needs (often just settings + cosmetics/unlocks for friend-slop, or settings + checkpoint/unlocks for solo). Never serialize raw physics worlds or transient UI state.
- Use a plain serializable format (such as JSON) with a top-level integer `schemaVersion`, sequential migration hooks (`v1 -> v2`), safe write/replace semantics, and graceful fallback to defaults if a save file is missing or corrupt (see `./references/patterns.md`).

### 6. Architect Multiplayer / Friend-Slop Mode (Skip if Strictly Single-Player)
- **Topology**: Default to a **host-authoritative listen-server** (direct P2P host or a thin stateless WebSocket/WebRTC relay for browser/NAT traversal). Avoid dedicated-server fleets, cloud matchmaking backends, and esports rollback netcode unless the brief explicitly demands them.
- **Lobby & Room-Code Session Lifecycle**: Support creating a room -> sharing a short room code / invite link -> Lobby ready-up (display name, color/cosmetic, host match settings) -> synchronized round start -> Results -> instant rematch back to Lobby on the same connection.
- **Authority & Sync Table**: Classify every replicated system as *Host-Authoritative*, *Client-Predicted (Soft Reconcile)*, or *Cosmetic / Local-Only* using the decision table in `./references/patterns.md`. Optimize for **comedic consistency** (every friend witnesses the same fumble, betrayal, or launch) over tamper-proof anti-cheat.
- **Physics & Ragdoll Sync Tradeoffs**: Simulate authoritative gameplay physics on the host; sync compact snapshots (root transform, velocity, and discrete state events like `grabbedBy` or `ragdollImpulse`) at 10–20 Hz with client interpolation and sleep-culling. Never stream per-bone ragdoll transforms or chase cross-machine deterministic physics.
- **Graceful Disconnect, Late-Join & Host-Restart Policy**:
  - *Non-host disconnect*: force-drop held items onto the map, despawn/neutralize the player cleanly, and re-evaluate quotas or alive counts so objectives never soft-lock.
  - *Late-join*: send current Lobby/Match snapshot and place late joiners in Spectator mode until the next round (or spawn at a safe checkpoint if the brief requires drop-in play).
  - *Host leave & restart*: notify clients cleanly and return to `Menu` (cut full host migration from v1); give the host a one-action "Restart Round / Back to Lobby" trigger.

### 7. Deliver `docs/game/architecture.md` (and Scaffold / Audit Output)
Write or update `docs/game/architecture.md` using this compact structure:

```markdown
# <Game Title> — Architecture
## 1. Overview & Mode (engine, solo vs. friend-slop, v1 scope & non-goals)
## 2. Folder & Module Map (directory tree, responsibilities, dependency rules)
## 3. Game Loop & State Machine (fixed/variable cadence, state flow, Reset Contract)
## 4. Entities, Ownership & Event Bus (composition model, single-source-of-truth table, core events)
## 5. Data Configs, Input Actions & Save Schema (config files, action contract, versioned JSON example)
## 6. Multiplayer Architecture (include only if multiplayer/friend-slop)
   - Topology & Room-Code Session Lifecycle
   - Authority & Sync Table (System | Authority | Rate/Trigger | Client Handling)
   - Physics & Ragdoll Sync Approach
   - Disconnect, Late-Join & Host-Restart Policy
```

- When **scaffolding**, create only the minimal directories, entry loop, state machine stub, config loader, and typed event/input contracts needed to run—zero speculative features.
- When **auditing**, list each finding with file location, failure mode, and smallest safe fix before refactoring.

## Verification

Before finishing, verify every applicable item:

- [ ] **No circular dependencies**: Module graph is acyclic; simulation never imports or mutates UI/presentation directly.
- [ ] **Single source of truth**: Every mutable gameplay value (health, score, round phase, item holder) has one clear authoritative owner.
- [ ] **Clean reset contract**: Restarting a run or returning to Lobby explicitly clears timers, physics bodies/joints, transient entities, and round-scoped listeners.
- [ ] **Data & input decoupling**: Tuning numbers live in config tables rather than hardcoded logic, and inputs map to semantic actions keyed by player slot.
- [ ] **Multiplayer completeness** *(if multiplayer/friend-slop)*: `docs/game/architecture.md` defines a solo-feasible topology, an explicit Authority & Sync Table, a pragmatic physics/ragdoll sync plan, and disconnect/late-join/host-restart handling.
- [ ] **Solo-dev minimal viable complexity**: No dedicated-server ops, speculative ECS, deep OOP trees, or host-migration complexity unless strictly justified; respects `docs/game/brief.md`'s "Not In v1" cut list.

## Edge Cases & Constraints

- **No `docs/game/brief.md` present**: Proceed after asking the 5 quick scoping questions above, and list explicit assumptions at the top of `docs/game/architecture.md`.
- **Local couch co-op vs. online multiplayer**: Local co-op requires multi-slot input routing, shared/split camera ownership, and drop-in player slots, but skips network serialization and Authority Tables.
- **Anti-overengineering guard**: Push back on "enterprise" patterns (plugin frameworks, microservices, deterministic rollback for casual party co-op) that stall a solo developer before the first playable vertical slice.
- **Suite cohesion**: Keep config table names, event names, and local-vs-networked feedback boundaries explicit in `docs/game/architecture.md` so downstream `game-feel` passes (`docs/game/polish.md`) can hook in cleanly.
