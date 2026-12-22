---
name: game-level-design
description: >-
  Designs, structures, and audits engine-agnostic levels, arenas, encounter
  pacing, and spatial layouts for solo-developed single-player games and
  multiplayer "friend-slop" co-op/party games, documenting metrics, beat
  charts, ASCII blockouts, and greybox criteria in docs/game/levels.md. Use
  when locking movement/spatial metrics, greyboxing rooms or arenas, pacing
  encounters with Teach-Test-Twist onboarding, improving sightlines and
  landmarks, designing procedural/wave room rules, or building chaotic co-op
  bottlenecks and witnessable layouts. Do not use for concept/core-loop scoping
  (use game-design), code architecture (use game-architecture), combat/economy
  math (use game-balance), tactile juice (use game-feel), or HUD/menus (use
  game-ui-ux).
metadata:
  version: "1.0"
---

# Game Level Design (Pacing, Flow & Encounters)

Design purposeful, readable, greybox-ready levels, arenas, and procedural room rules for a solo developer—serving both tight **single-player** progression and chaotic **multiplayer "friend-slop"** co-op/party spaces without drowning in studio-scale level Bibles.

## When to Use (and When Not to Use)

- **Use this skill** when defining spatial/movement metrics, planning level progression or arena geometry, onboarding mechanics via Teach–Test–Twist without tutorial text walls, improving sightlines and landmarks, writing procedural room-stitching or wave pacing rules, or designing chaotic co-op layouts.
- **Do not use this skill** for initial concept/core-loop scoping (`game-design`), code/networking structure (`game-architecture`), combat/economy/scaling formulas (`game-balance`), tactile movement/juice tuning (`game-feel`), or HUD/menu/lobby flows (`game-ui-ux`).

## Inputs & Suite Contract

1. Read `docs/game/brief.md` if present to confirm **Mode** (solo vs. multiplayer friend-slop), **Player Count**, **Player Verbs**, **Session Length**, and the **Vertical Slice** scope.
2. Read `docs/game/architecture.md` if present to respect simulation scale, physics/prop handling, reset contracts, and scene/level loading boundaries.
3. Read `docs/game/balance.md` if present to align encounter intensity, wave timers, enemy counts, and loot/quota density with the math spec.
4. Read `docs/game/levels.md` if present so edits extend or refine existing metrics and layouts rather than breaking established spaces.
5. If `docs/game/` does not exist, inspect any existing scenes/maps or ask **at most 3–5 quick questions** (perspective/camera, solo vs. friend-slop player count, primary movement/carry verbs, handcrafted vs. procedural/wave structure) and record assumptions at the top of `docs/game/levels.md`.
6. Consult [./references/level-patterns.md](./references/level-patterns.md) for metric ratios, Teach–Test–Twist beat templates, procedural validation rules, and friend-slop arena patterns.

## Procedure

### 1. Lock Movement & Spatial Metrics First

Never sketch rooms before establishing consistent physical measurements. Define every metric relative to the player collider (`W` width, `H` height) and movement capabilities (see [./references/level-patterns.md](./references/level-patterns.md)):

- **Locomotion envelopes**: max jump height/distance vs. **safe jump** (typically 75–85% of max), step-up height, mantle/climb reach, and dash/dodge distance.
- **Corridor & doorway clearances**: comfortable solo passage, two-player passing width, wide combat/arena diameter, and camera-safe ceiling height so the camera never clips into low roofs.
- **Throw, carry & prop clearances**: doorway widths, turn radii, and overhead height required to haul bulky loot or toss objects without snagging or permanently wedging props.
- **Sightline & camera framing**: typical view distance, maximum gap visible before committing to a leap, and vertical framing limits for hazards above or below.

### 2. Design Encounters, Onboarding & Pacing

Structure each stage, sector, or arena using spatial rhythm rather than text instructions:

- **Teach–Test–Twist onboarding**: introduce each mechanic or hazard in three escalating beats—(1) **Teach** in a safe, isolated space where failure costs almost nothing, (2) **Test** under mild pressure or timing to verify understanding, and (3) **Twist** by combining it with another verb, hazard, or constraint. Avoid tutorial pop-up walls whenever layout geometry can demonstrate the rule.
- **Sightlines & landmarks**: give every space an immediate **entry sightline** toward the goal, extraction point, or next landmark. Use distinct vertical silhouettes, lighting/color anchors, and leading lines so players orient themselves in under 2 seconds without staring at a minimap.
- **Tension-and-release pacing**: alternate high-intensity friction (combat, chase, carry panic, hazard gauntlet) with short **release beats** (safe landing, loot appraisal, regroup balcony, wave breather) so spikes feel memorable instead of exhausting.

### 3. Greybox First & Validate Procedural / Wave Rules

Protect solo-dev time by proving spatial flow before touching art assets:

- **Greybox-first iteration**: build the playable space with untextured primitive geometry color-coded by gameplay function (walkable, hazard, climbable/interactive, cover, objective/exit). Lock jump distances, timing windows, and sightlines in greybox before dressing the level with props or lighting polish.
- **Procedural rooms & wave arenas** *(when applicable)*: define explicit generation constraints rather than relying on lucky RNG—standardize room-connector sockets to locked metrics, verify a guaranteed reachable critical path, cap dead-end chains, require loop/shortcut density where backtracking occurs, and enforce wave spawn budgets with minimum spawn-to-player safe distance and breather intervals (see [./references/level-patterns.md](./references/level-patterns.md)).

### 4. Apply Friend-Slop Multiplayer Level Design Rules

Skip this step for strictly single-player games. For co-op, party, and physics-comedy games, design geometry that naturally manufactures shared stories and laughs:

- **Shared-space bottlenecks**: include purposeful tight choke points (narrow walkways, single-file ledges, revolving/timed doors, two-person carry turns) that provoke hilarious jostling, accidental shoves, and traffic jams—while keeping clearances large enough to prevent permanent physics wedging.
- **"Split the party" temptation loops**: place tempting side loot, switches, or shortcuts just off the main path to entice players to separate, paired with short **reunion loops** so separated teammates naturally cross paths again mid-panic.
- **Cross-room sightlines**: connect neighboring zones with glass panels, railings, catwalks, grated floors, or elevation overlooks so friends can watch each other fumble, trigger traps, or flee monsters from across the room.
- **Risky extraction & shortcut paths**: pair a dependable, slower main route with a greedy, high-risk shortcut (crumbling bridge, moving conveyor, alarm door, tight jump over a pit) leading back to the drop-off or exit.
- **Fast-reset arena geometry & zero spawn traps**: shield spawn areas from instant hazard kills or blind ambushes, provide at least two clear exits from spawn, eliminate geometry pockets that permanently trap players or required objective props, and support clean one-button rematch resets.

### 5. Write or Update `docs/game/levels.md`

Document the spatial blueprint concisely in `docs/game/levels.md` using the structure below:

````markdown
# <Game Title> — Level & Encounter Design

- **Mode**: Solo | Multiplayer Friend-Slop (player count)
- **Perspective & Structure**: e.g., First-Person 3D Modular Rooms | 2D Handcrafted Stages | Top-Down Wave Arena
- **Upstream Docs**: `brief.md`, `architecture.md`, `balance.md` *(note assumptions if missing)*

## 1. Spatial Metrics Standard
| Metric | Value / Ratio | Gameplay Rule |
| --- | --- | --- |
| Player footprint (`W × H`) | e.g., `0.8m × 1.8m` | Baseline collider; camera eye at `1.6m` |
| Safe / Max jump | e.g., `2.4m / 3.0m` | Standard gaps `<= 2.4m`; greedy shortcuts `2.6–2.8m` |
| Corridor (solo / 2-player / carry) | e.g., `2W / 3W / 3.5W` | Bottlenecks `1.6–2W`; haul doorways `>= 2.5W` |

## 2. Pacing & Beat Chart
| Beat | Zone | Phase | Intensity (1–5) | Core Mechanics / Hazards | Sightline & Landmark |
| --- | --- | --- | --- | --- | --- |
| 1 | Entry Airlock | Teach | 1 | Safe grab + carry test | Glowing extraction beacon ahead |
| 2 | Split Catwalk | Test | 3 | Narrow bridge + moving hazard | Glass overlook to lower vault |

## 3. Top-Down ASCII Blockout Map
```text
[EXIT / DROP-OFF] <===(Risky Bridge)===+
        ^                              |
   (Safe Ramp)                    [OVERLOOK] (glass sightline)
        |                              |
   [SPAWN HUB] --- (Bottleneck) ---> [VAULT / LOOT]
```
- **Legend**: `[ZONE]` landmark/room, `===` risky shortcut, `---` standard path, `(Bottleneck)` jostle point.

## 4. Procedural / Wave Pacing Rules *(omit if purely handcrafted)*
- Connectivity & socket rules, dead-end cap, spawn safe-radius, and wave intensity/breather cadence.

## 5. Friend-Slop Social Geometry *(omit if strictly solo)*
- **Bottlenecks**: where players jostle without permanent wedging.
- **Split & Reunion Loops**: side temptations and reconvergence paths.
- **Cross-Room Witness Sightlines**: overlooks/windows showing teammate disasters.
- **Risky Extraction / Shortcuts**: safe vs. greedy return routes.
- **Spawn Safety & Prop Recovery**: zero spawn traps; out-of-bounds respawn for critical props.

## 6. Greybox Test Criteria (Pass Before Art Dressing)
- [ ] All jumps, doorways, and carry turns succeed cleanly at locked metrics.
- [ ] First-time player identifies objective/exit within 3 seconds of entry without text hints.
- [ ] Playtest confirms distinct tension/release rhythm and zero soft-lock geometry pockets.
````

## Verification

Before replying to the user, verify every applicable item against `docs/game/levels.md` (and any greybox scenes modified):

- [ ] **Metrics locked first**: Player footprint, jump/dash envelopes, corridor/doorway widths, carry clearances, and camera framing are explicitly defined and respected by all blockouts.
- [ ] **Teach–Test–Twist onboarding**: Core mechanics and hazards are introduced spatially in safe-to-escalated beats without relying on tutorial text walls.
- [ ] **Sightlines, landmarks & pacing**: Every level/arena specifies entry sightlines, orientation landmarks, and alternating tension-and-release beats.
- [ ] **Greybox-first gate**: Concrete greybox playtest criteria are listed before any art dressing or prop polish.
- [ ] **Procedural/wave validity** *(if applicable)*: Critical-path reachability, dead-end caps, socket clearances, and safe spawn distances are explicitly bounded.
- [ ] **Friend-slop completeness** *(if multiplayer)*: Layout explicitly includes shared bottlenecks, split-the-party loops, cross-room witness sightlines, risky extraction/shortcuts, and zero-spawn-trap fast-reset geometry.
- [ ] **Concise & engine-agnostic**: Saved at `docs/game/levels.md`, scannable, tool-agnostic, and aligned with upstream `brief.md`, `architecture.md`, and `balance.md`.

## Edge Cases & Constraints

- **Vertical-slice discipline**: For a solo dev, design **1 complete greybox level or arena** (or 1 modular room set of 4–6 rooms) thoroughly before planning multi-biome campaigns—respect `docs/game/brief.md`'s "Not In v1" cut list.
- **Physics-prop softlocks**: In carry/physics games, never rely on a single required item that can fall into an unreachable pit or wedge in a doorway; specify respawn/teleport recovery volumes or alternate spare spawns.
- **Over-constrained procedural generation**: Keep room-stitching constraints minimal (socket width, max dead-end depth, required critical path) so generators never stall or fail to place mandatory rooms.
- **Stay in lane**: Reference enemy HP, spawn counts, or quota math from `docs/game/balance.md` and movement forgiveness (coyote time, jump buffer) from `docs/game/polish.md` instead of redefining them here.
