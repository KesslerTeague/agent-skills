---
name: godot-dev
description: >-
  Implements, scaffolds, structures, and debugs single-player and multiplayer
  "friend-slop" games in Godot 4 using idiomatic GDScript (with C# interop
  notes), translating docs/game/ specs into Scenes, Nodes, typed Signals, custom
  Resource configs, physics ticks, InputMap actions, Control UI/focus flows, and
  Godot 4 multiplayer (ENetMultiplayerPeer, WebSocketMultiplayerPeer,
  MultiplayerSpawner, MultiplayerSynchronizer, @rpc). Use when building,
  refactoring, or troubleshooting Godot 4 projects or porting engine-agnostic
  game specs into Godot. Do not use for engine-agnostic game concepting
  (game-design), abstract architecture theory (game-architecture), feel tuning
  theory (game-feel), math balancing (game-balance), level pacing
  (game-level-design), or UI/UX layout theory (game-ui-ux).
metadata:
  version: "1.0"
---

# Godot 4 Dev Adapter (Solo & Friend-Slop)

Translate engine-agnostic game plans into clean, idiomatic **Godot 4** (typed GDScript-first, with C# interop notes) for a solo developer building **single-player** and **multiplayer "friend-slop"** co-op/party games.

## When to Use (and When Not to Use)

- **Use this skill** when scaffolding a Godot 4 project, structuring Scenes/Nodes/Signals, defining custom `Resource` data tables, writing physics/input/juice code, configuring `Control` UI focus/pause behavior, implementing Godot 4 multiplayer, or debugging Godot 4 scripts.
- **Defer design theory to the core `game-*` suite**: use `game-design`, `game-architecture`, `game-feel`, `game-balance`, `game-level-design`, and `game-ui-ux` to decide *what* to build; use `godot-dev` to build it cleanly in Godot 4.

## Inputs & Suite Adapter Mapping

Before writing code, check `project.godot` (confirm Godot 4.x version, renderer, input actions, autoloads) and read any existing `docs/game/` files. Map each upstream spec directly onto native Godot 4 primitives instead of duplicating design prose:

| Upstream Doc (`docs/game/`) | Godot 4 Implementation Target |
| --- | --- |
| `brief.md` | Mode (solo vs. friend-slop), player count, vertical-slice scene list, v1 cuts |
| `architecture.md` | `res://` folder layout, Scene composition, minimal Autoloads, Reset Contract, Authority Table |
| `polish.md` | `Tween` / `AnimationPlayer` / `GPUParticles`, `AudioStreamPlayer` pitch jitter, local-only hitstop & trauma |
| `balance.md` | Typed `Resource` (`.tres`) tuning tables, player-count scaling curves |
| `levels.md` | Greybox `CSGBox3D` / `TileMapLayer` scenes, `Area2D/3D` triggers, `Marker2D/3D` spawn points |
| `ui.md` | `Control` container trees, `Theme` resources, `grab_focus()` flows, pause `process_mode` |

If no `docs/game/` files exist, inspect `project.godot` and the active workspace tree, then confirm up to 3 essentials before scaffolding: (1) 2D vs. 3D, (2) single-player vs. multiplayer friend-slop, and (3) GDScript vs. C#.

## Procedure

### 1. Select Workflow Mode & Read Context
- **Scaffold**: Stand up a lean feature-oriented `res://` tree, minimal Autoloads, input actions, and a runnable entry scene matching `docs/game/brief.md` and `docs/game/architecture.md`.
- **Implement**: Translate a specific gameplay, physics, UI, or multiplayer feature from `docs/game/` into idiomatic Godot 4 scenes and typed scripts.
- **Debug / Port**: Audit existing `.gd`/`.tscn` files for Godot 3 APIs, broken ownership, reset leaks, physics jitter, focus traps, or RPC authority bugs, and apply minimal-diff fixes.
- Consult `./references/godot-patterns.md` for copy-ready Godot 4 GDScript templates, the multiplayer authority table, and the Godot 3 → Godot 4 Pitfall Trap Table.

### 2. Enforce Project Layout, Scene Composition & Ownership
- Use a **feature-oriented `res://` layout** so each entity or feature keeps its `.tscn`, `.gd`, and local assets together:

```text
res://
├── autoload/        # EventBus, GameManager, AudioManager, NetworkManager
├── core/            # Shared custom Resource scripts & constants
├── data/            # Editable .tres tuning tables (balance.md / polish.md)
├── entities/<name>/ # Self-contained .tscn + .gd + local meshes/sprites
├── levels/<name>/   # Playable arena/level scenes + SpawnRoot
├── ui/<name>/       # HUD, Lobby, Pause, Results Control scenes
├── assets/          # Shared audio, shaders, ui_theme.tres
└── main.tscn        # Root shell owning MatchContainer + UILayer
```
- Favor **Node/Scene composition** (`PackedScene` + small single-purpose child nodes like `HealthComponent`, `GrabController`, `Hurtbox`) over deep script inheritance.
- Enforce **"Call down, Signal up"**:
  - Parents call typed methods directly on children (`@onready var health: HealthComponent = $HealthComponent`).
  - Children emit typed `signal` declarations (`signal died(peer_id: int)`) and never reach upward with `get_parent().get_parent()` or hardcoded `/root/...` paths.
  - Route sibling-to-sibling events through a shared parent or a minimal `EventBus` Autoload.
- Keep **Autoloads minimal** (typically at most `EventBus`, `GameManager`, `AudioManager`, and `NetworkManager` for multiplayer). Never dump transient round or entity state into globals.
- Implement a **clean Scene-owned Reset**: mount the active level/match under a dedicated `MatchContainer` node and free/re-instantiate it on round restart (or Lobby return) so timers, physics joints, and round-scoped signal connections reset deterministically (see `./references/godot-patterns.md`).

### 3. Wire Data-Driven Configs & Versioned Saves
- Put tunable numbers (`balance.md`, `polish.md`) into typed custom `Resource` scripts (`class_name MoveConfig extends Resource` with `@export` fields and `@export_group` / `@export_range` hints) saved as `.tres` files under `res://data/`.
- Call `.duplicate()` (or enable `resource_local_to_scene`) whenever runtime logic mutates a loaded `Resource` so cached `.tres` assets are never corrupted across instances or rounds.
- Persist user data under `user://`:
  - Use `ConfigFile` (`user://settings.cfg`) for audio bus volumes, comfort toggles (shake scale, reduced flash), and `InputMap` remaps.
  - Use versioned JSON (`user://save.json` with `"schema_version": 1`, `FileAccess.open`, `JSON.stringify` / `JSON.parse_string`) for progression/unlocks, falling back cleanly to defaults if missing or corrupt. Never serialize live `Node` trees or physics states.

### 4. Implement Loop, Physics, Input & Juice
- **Split callbacks strictly**:
  - `_physics_process(delta: float)` for movement, physics forces, timers, hitboxes, cooldowns, and authoritative network ticks.
  - `_process(delta: float)` for visual smoothing, camera follow/trauma decay, particles, and HUD interpolation.
- **Pick the right body node**:
  - `CharacterBody2D` / `CharacterBody3D` (set `velocity`, call `move_and_slide()` with no arguments) for crisp player locomotion with input buffering and coyote timers.
  - `RigidBody2D` / `RigidBody3D` (apply impulses via `apply_central_impulse()` or forces inside `_integrate_forces`) for chaotic friend-slop props, throwables, and tumble physics; use `PhysicalBoneSimulator3D` (Godot 4.3+) for 3D ragdoll triggers.
- **Semantic `InputMap` actions**: bind actions (`move_left`, `jump`, `grab`, `throw`, `interact`, `emote`, `pause`) in `project.godot` and read via `Input.get_vector(...)` for movement and `_unhandled_input(event)` (or `Input.is_action_just_pressed`) for discrete verbs so UI focus consumes clicks first.
- **Tactile juice**: drive squash-and-stretch, hit flashes, and UI pops with `create_tween()`, `AnimationPlayer`, and `GPUParticles2D/3D`; vary repeated SFX with `AudioStreamPlayer.pitch_scale = randf_range(0.92, 1.08)`. Keep hitstop and screen-shake strictly local/visual—never pause `SceneTree` for hitstop in multiplayer.

### 5. Build Responsive `Control` UI, Focus & Pause Modes
- Lay out HUDs and menus using `Control` anchors/presets and containers (`MarginContainer`, `VBoxContainer`, `HBoxContainer`, `GridContainer`) instead of hardcoded pixel offsets; configure `canvas_items` stretch mode + `expand` aspect in Project Settings.
- Centralize typography, buttons, and colors in a shared `Theme` resource (`res://assets/ui_theme.tres`).
- Guarantee **keyboard & gamepad navigation**: call `first_button.grab_focus()` when any menu or modal opens, set explicit `focus_neighbor_*` links where grid layouts are non-linear, and restore focus to the opener button on close.
- **Mode-aware pause `process_mode`**:
  - *Single-player*: set the pause menu root to `Node.PROCESS_MODE_WHEN_PAUSED` and toggle `get_tree().paused`.
  - *Multiplayer friend-slop*: keep `get_tree().paused = false` so the live world keeps simulating; toggle a non-blocking `Control` overlay (`PROCESS_MODE_INHERIT`) that captures menu input while teammates continue moving.

### 6. Implement Godot 4 Friend-Slop Multiplayer (Skip if Strictly Single-Player)
- **Transport**: default to a solo-feasible host-authoritative listen-server:
  - `ENetMultiplayerPeer` for desktop/LAN/direct IP play.
  - `WebSocketMultiplayerPeer` for browser (HTML5) exports or a thin NAT-traversal relay.
- **Lobby & lifecycle**: manage `peer_connected`, `peer_disconnected`, `connected_to_server`, `connection_failed`, and `server_disconnected` inside `NetworkManager`. Store lobby roster and ready states on the host (peer `1`), load the match scene together, and return to Lobby on the same connection for instant rematches.
- **Replication (`MultiplayerSpawner` + `MultiplayerSynchronizer`)**:
  - Place a `MultiplayerSpawner` pointing at a dedicated `SpawnRoot` node with all networked scenes registered in its Auto Spawn List; spawn players, props, and hazards on the host only.
  - Attach `MultiplayerSynchronizer` with explicit `replication_interval` / `delta_interval` (typically `0.05`–`0.1`s for props, watched/on-change for state flags). Never synchronize per-bone ragdoll transforms—sync the root anchor/velocity and broadcast a discrete impulse RPC.
- **Strict `@rpc` discipline**: always specify all three modifiers (`@rpc("authority"|"any_peer", "call_local"|"call_remote", "reliable"|"unreliable_ordered")`). On `"any_peer"` RPCs, validate `multiplayer.get_remote_sender_id()` on the server before mutating authoritative state (see `./references/godot-patterns.md`).
- **Disconnect cleanup**: on host `peer_disconnected(id)`, force-drop held items back into the world, queue-free the player's node, and re-check win/loss/quota conditions so matches never soft-lock. On client `server_disconnected`, clear `multiplayer.multiplayer_peer = null` and return cleanly to Main Menu.
- **Local multi-instance testing**: test 2–4 clients locally via **Debug → Customize Run Instances** (enable multiple instances and optionally pass `-- --host` / `-- --join` read via `OS.get_cmdline_user_args()`).

### 7. GDScript-First & Optional C# Interop Notes
- Default to **strictly typed GDScript** (`var speed: float = 6.0`, typed arrays `Array[ItemData]`, explicit return types `-> void`).
- If the project uses **Godot 4 .NET (C#)** for hot simulation loops or mixed scripts: map `@export` → `[Export]`, `signal` → `[Signal]` delegate, `@rpc(...)` → `[Rpc(...)]`, and keep cross-language boundaries `Variant`-compatible (primitives, `Node`, `Resource`, `Godot.Collections.Array/Dictionary`).

## Godot 4.x Accuracy Guard

**Never emit Godot 3 APIs.** Always use modern Godot 4 typed GDScript (`await`, `CharacterBody2D/3D`, `Node3D`, `signal.connect(callable)`, `@rpc(...)`, `ENetMultiplayerPeer`, `PackedScene.instantiate()`, `FileAccess.open`, `create_tween()`, `Node.PROCESS_MODE_*`). Consult the **Godot 3 → Godot 4 Pitfall Trap Table** in `./references/godot-patterns.md` whenever porting legacy patterns or double-checking API names.

## Verification

Before finishing any Godot 4 scaffolding, implementation, or debug pass, confirm:

- [ ] **Pure Godot 4 syntax**: Zero Godot 3 APIs or untyped legacy patterns remain in generated scripts.
- [ ] **Ownership & Autoload hygiene**: "Call down, Signal up" holds across new scenes; Autoloads stay minimal and hold no stale round state.
- [ ] **Reset cleanliness**: Restarting a round or returning to Lobby cleanly frees/resets transient nodes, timers, and physics joints.
- [ ] **Data & tick correctness**: Tuning values live in `.tres` `Resource` configs (duplicated if mutated); simulation runs in `_physics_process`, presentation in `_process`.
- [ ] **UI focus & pause mode**: Menus call `grab_focus()` and scale via containers; pause uses `PROCESS_MODE_WHEN_PAUSED` for solo or a non-blocking overlay for multiplayer.
- [ ] **Multiplayer safety** *(if multiplayer)*: Host owns spawning (`MultiplayerSpawner`), `@rpc` calls specify explicit authority/sync/reliability and validate `get_remote_sender_id()`, ragdolls sync root-anchor + impulse (not per-bone), and `peer_disconnected` cleans up without soft-locking.
- [ ] **Run-check**: Confirm zero script parse errors and, for multiplayer, verify lobby → play → disconnect → rematch using **Debug → Customize Run Instances**.

## Edge Cases & Constraints

- **Shared `.tres` mutation trap**: Godot caches loaded `Resource` instances by path. Always call `.duplicate()` (or enable `resource_local_to_scene`) before modifying runtime stats on an exported config.
- **`MultiplayerSpawner` Auto Spawn List**: Every `.tscn` instantiated under `SpawnRoot` must be registered on the `MultiplayerSpawner` (Inspector Auto Spawn List or `add_spawnable_scene()`), or clients will fail to replicate it.
- **Web export networking**: `ENetMultiplayerPeer` (UDP) is unsupported in HTML5 browser exports; use `WebSocketMultiplayerPeer` when targeting web builds.
- **High-refresh-rate jitter**: On 120 Hz+ monitors, enable Godot 4's built-in physics interpolation (2D/3D) or smooth visual child meshes in `_process()` rather than moving physics bodies outside `_physics_process()`.
- **Local `"call_local"` sender ID**: If a server-side `@rpc("any_peer", "call_local", ...)` handler is also invoked directly without `.rpc()`, `multiplayer.get_remote_sender_id()` returns `0`—normalize `0` to `multiplayer.get_unique_id()` before authority checks.
