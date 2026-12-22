# Level Design Patterns & Spatial Checklists

Engine-agnostic spatial metrics, onboarding beat sheets, sightline/pacing rules, procedural validation checks, and friend-slop multiplayer arena layouts. Treat numeric ratios as greybox starting points and tune after playtesting in motion.

---

## 1. Spatial Metric Blocks

Anchor every dimension to the player collider width (`W`), height (`H`), and maximum movement reach so levels stay consistent across 2D tiles, 3D meters, or engine units.

| Space Element | Solo Baseline | Co-op / Friend-Slop Baseline | Design Rule |
| --- | --- | --- | --- |
| **Safe Jump Gap** | `75–80%` of max jump | `70–75%` of max jump | Reserve `85–90%` gaps only for optional greedy shortcuts. |
| **Safe Jump Height** | `75–85%` of max jump | `70–80%` of max jump | Add generous ledge/step-up forgiveness if players carry props. |
| **Standard Corridor** | `2.0–2.5W` | `3.0–3.5W` | Enough to move cleanly without rubbing walls or snagging the camera. |
| **Comedy Bottleneck** | `1.3–1.6W` *(rare)* | `1.5–2.0W` | Forces single-file jostling and shoves without wedging colliders. |
| **Carry / Haul Doorway** | `1.5×` largest prop width | `2.0×` prop width (or intentional `1.3×` choke) | Keep turns near wide props `>= 2.5×` prop length unless awkward pivoting is the gag. |
| **Ceiling / Camera Headroom** | `1.8–2.2H` (3rd-person: `>= 2.5H`) | `2.5–3.0H` | Prevents camera clipping and leaves air clearance for thrown objects or ragdolls. |
| **Combat / Party Arena** | `8–14W` diameter | `12–20W` diameter | Large enough for kiting/flanking; small enough that teammates stay visible/audible. |

### Greybox Color-Coding Standard
Keep untextured greybox blocks immediately legible before art dressing:
- **Neutral Gray / Matte Off-White**: standard walkable floor and structural walls.
- **Warm Amber / Yellow**: interactive objects, switches, climbable ledges, carryable props.
- **Bright Red / Orange**: lethal hazards, traps, damage zones, timed crushers.
- **Cool Cyan / Blue**: player spawns, safe zones, cover blocks, checkpoints.
- **Bright Green**: primary objective, extraction drop-off, or exit beacon.

---

## 2. Teach–Test–Twist Beat Sheets

Teach every core verb or hazard spatially in 3–4 beats so players learn by doing—never via walls of tutorial text.

| Beat | Phase | Player Experience | Layout Rule |
| --- | --- | --- | --- |
| **1. Safe Intro** | **Teach** | Player must use the mechanic once to advance; failure deals zero or minimal penalty. | Isolate the mechanic; place the payoff directly in the entry sightline. |
| **2. Fair Challenge** | **Test** | Same mechanic with a mild timer, pit, patrol, or carry weight. | Clear recovery path or fast checkpoint immediately before the test. |
| **3. Compound Twist** | **Twist** | Combines the mechanic with a second hazard, moving geometry, or teammate dependency. | Offer two reads: a cautious method and a faster risky method. |
| **4. Breather / Payoff** | **Release** | Safe overlook, loot deposit, or score beat before the next escalation. | Let players look back at what they survived or preview the next landmark. |

### Zero-Text Onboarding Checklist
- [ ] Can a brand-new player deduce the mechanic within 10 seconds if all tutorial text is hidden?
- [ ] Does the first encounter make the *intended* action the shortest, brightest, or most natural path?
- [ ] Are hazardous surfaces visually distinct (silhouette + color + animation/audio cue) before the player touches them?
- [ ] If the player fails the **Teach** beat, can they retry in under 3 seconds?

---

## 3. Sightlines, Landmarks & Tension–Release Pacing

### Orientation Without Minimaps
- **Entry Frame ("The Postcard Shot")**: Upon entering a room or spawning, frame the primary landmark, exit, or extraction drop-off inside the central camera view.
- **Tall Weenies (Beacons)**: Give major goals tall silhouettes, beacon lights, or rising particles visible over cover and walls from multiple rooms away.
- **Leading Lines**: Align floor strips, cables, pipes, railings, or light pools toward objectives and away from dead ends.
- **Visual Contrast Hierarchy**: Keep floors low-contrast and desaturated so characters, loot, traps, and teammates pop effortlessly.

### Tension & Release Curve Patterns
- **Solo Stage Sawtooth**: `1 (Teach) -> 2 (Test) -> 1 (Release) -> 3 (Twist) -> 4 (Climax) -> 1 (Exit)`. Never hold intensity at `4–5` for more than 2–3 minutes without a short 10–20s breather.
- **Extraction / Run Escalation**: `1 (Enter & Scout) -> 2 (First Loot) -> 3 (Deeper Greed / Split) -> 5 (Alarm / Panic Return) -> 2 (Drop-Off Relief)`.
- **Party Arena Rounds**: `1 (5s Read Space) -> 3 (Center Scramble) -> 5 (Sudden-Death Shrink / Hazard Escalation) -> 1 (Instant Score & Rematch)`.

---

## 4. Procedural Room & Wave Validation Rules

When generating levels or enemy waves dynamically, enforce hard structural invariants so bad seeds never ruin a run:

### Modular Room-Stitching Guardrails
- **Standardized Sockets**: Snap all room doorways to a fixed grid multiple and locked corridor width (`W` metric); verify floor elevation offsets never exceed step-up height.
- **Guaranteed Critical Path**: Run a graph connectivity check (BFS/DFS) from `Spawn` to `Objective` to `Exit`; regenerate or patch if unreachable.
- **Dead-End Cap & Loop Ratio**: Cap linear dead-end chains (typically `<= 2` rooms deep) and connect at least 20–35% of branches back into loops so fleeing players aren't funneled into unfair traps.
- **Prop & Nav Clearance**: Keep a clean clearance margin (`>= 1.5W`) around every room connector so procedural props never block doorways.
- **Deterministic Seed Logging**: Print or display the run seed in debug/pause HUD so broken layouts can be reproduced immediately.

### Wave Arena Pacing Rules
- **Spawn Safe-Radius**: Never spawn enemies inside the player's immediate danger radius or directly on top of spawn pads; telegraph spawns (`0.8–1.5s` audio/visual cue) when spawning inside the arena.
- **Intensity Budget**: Cap simultaneous active threats per wave (referencing `docs/game/balance.md`) rather than spawning unbounded totals.
- **Breather Windows**: Insert `3–8s` low-pressure windows between waves for repositioning, reviving, or grabbing supplies.
- **Anti-Camping Geometry**: Provide at least two flanking lanes to every elevated perch or corner so players cannot trivially cheese every wave from one tile.

---

## 5. Friend-Slop Multiplayer Arena & Co-op Layout Patterns

Design multiplayer spaces as **comedy stages**: teammates need reasons to collide, split up, watch each other fail, and race back together.

### Pattern A: The Comedy Bottleneck (Jostle Without Softlock)
```text
[WIDE LOOT ROOM] ===> | narrow bridge (1.6W) | ===> [SAFE DROP]
                         (pit / water below)
```
- **Why it works**: Forces single-file negotiation when carrying awkward loot or fleeing together—accidental bumps create instant slapstick.
- **Safety rule**: Keep width `>= 1.5W` so colliding players push past or fall cleanly instead of permanently wedging in geometry.

### Pattern B: "Split the Party" Temptation & Reunion Loop
```text
                +--- (Side Switch / Bonus Loot) ---+
[ENTRY] ---> [HUB]                                [REUNION HALL] ---> [EXIT]
                +--- (Main Hazard Corridor) -------+
```
- **Why it works**: Tempts 1–2 greedy players down a side route while the rest push forward, creating panicked callouts before both paths merge back together in time for a chaotic reunion.
- **Safety rule**: Keep loop travel times short (`10–25s`) so separated players never feel stranded in a different game.

### Pattern C: The Fishbowl / Catwalk (Cross-Room Witness Sightlines)
```text
Upper Catwalk:  [PLAYER A watches safely] ---> (railing / glass wall)
                                                   |  line of sight
Lower Pit:      [PLAYER B triggers trap & ragdolls across the floor]
```
- **Why it works**: Friend-slop comedy multiplies when someone *sees* the disaster unfold live. Use glass windows, chain-link fences, low railings, open grates, and upper catwalks overlooking high-hazard rooms.
- **Safety rule**: Pair visual overlooks with proximity audio or clear visual hazard tells so witnesses hear and see the payoff even mid-chaos.

### Pattern D: Greedy Shortcut vs. Safe Long Way (Extraction Drama)
```text
[VAULT] --- (Safe Winding Corridor, 25s) -----------------> [EXTRACTION]
   \                                                            ^
    +=== (Timed Crusher / Jump Gap / Alarm Door, 8s) ===========+
```
- **Why it works**: When the timer ticks down or a monster chases the group, half the squad takes the safe road while one greedy friend tries the shortcut—creating clutch saves or legendary fumbles right at the finish line.

### Pattern E: Zero-Spawn-Trap Fast-Reset Arena
```text
[SPAWN A] --+                           +-- [SPAWN B]
  (cover)   |---> [CENTER OBJECTIVE] <--|   (cover)
            |      (high-risk toy)      |
[SPAWN C] --+                           +-- [SPAWN D]
```
- **Why it works**: Symmetrical or equidistant start pockets with immediate cover and 2+ exit lanes let chaotic 2–5 minute party rounds reset instantaneously with zero spawn-kill frustration.
- **Anti-softlock check**: Place out-of-bounds recovery triggers under every pit so dropped key items or objectives bounce back to the nearest safe ledge instead of bricking the round.
