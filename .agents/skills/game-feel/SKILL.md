---
name: game-feel
description: >-
  Audits, plans, and implements game feel, control responsiveness, tactile
  "juice", and readable multiplayer comedy across single-player and friend-slop
  games, recording tuning targets in docs/game/polish.md. Use when controls feel
  floaty, sluggish, or flat; when adding input buffering, coyote time, hitstop,
  camera shake, or audio-visual feedback; or when making chaotic co-op physics
  and teammate mistakes readable. Do not use for initial concept scoping
  (use game-design) or core system/netcode architecture (use game-architecture).
metadata:
  version: "1.0"
---

# Game Feel & Tactile Polish

Make controls feel immediate, actions feel weighty, and chaotic multiplayer moments unmistakable—without visual clutter, teammate screen griefing, or over-engineered animation pipelines.

## When to Use (and When Not to Use)

- **Use this skill** when prototyping feels stiff, floaty, or unresponsive; when tuning movement curves, forgiveness windows, hitstop, camera trauma, VFX/SFX loops, or ragdoll/physics comedy; or when planning a focused polish pass.
- **Do not use this skill** to define core loops, genres, or v1 scope (use `game-design`), or to design game loops, state machines, save schemas, or networking topology (use `game-architecture`).

## Inputs & Context

1. Read `docs/game/brief.md` if present to identify **Mode** (solo vs. multiplayer friend-slop), **Player Verbs**, and **Design Pillars**.
2. Read `docs/game/architecture.md` if present to respect the project's **input abstraction**, **event/signal bus**, **data-driven config layout**, and **multiplayer authority boundaries**.
3. Read `docs/game/polish.md` if present to preserve prior tuning decisions and open polish items.
4. If `docs/game/` does not exist yet, inspect the current movement, action, camera, and audio code directly and infer the primary player verbs (confirming solo vs. multiplayer mode with the user if ambiguous).

## Procedure

### 1. Audit Verbs & Pick the Feel Archetype

List the 3–5 primary player verbs (e.g., move, jump, grab, throw, shoot, shove) and match the game to one or more archetypes in [./references/genre-feel-checklists.md](./references/genre-feel-checklists.md) (Action/Platformer, Top-Down/Shooter, Turn-Based/Tactical, or Friend-Slop Co-op / Physics-Comedy).

Sequence work in **high-ROI order** so a solo developer feels an immediate upgrade in under 5 minutes of playtesting:
1. Core locomotion & primary verb responsiveness (feels good even with gray boxes).
2. Action phrasing & audio-visual confirmation on the 1–2 most-used verbs.
3. Multiplayer comedic readability & physics/ragdoll timing *(if multiplayer)*.
4. Secondary verbs, transitions, and UI micro-polish.

### 2. Fix Responsiveness & Forgiveness First

Before adding particles or shake, make raw controls feel crisp:

- **Input buffering**: queue button presses slightly before an action becomes legal (e.g., jump pressed just before landing, attack pressed near recovery end) so inputs never feel "eaten."
- **Coyote time & geometry forgiveness**: allow brief grace windows after leaving ledges or near corner edges where appropriate for the genre.
- **Snappy accel/decel & turn curves**: tune startup acceleration, stopping friction, and reverse-direction snap separately from top speed; avoid uniform linear interpolation that feels muddy.
- **Cancel windows**: define explicit frames where recovery animations can be canceled into movement, dodge, or the next verb so players feel in control.
- **Latency-forgiving local feedback (multiplayer)**: play local anticipation, sound, and light cosmetic recoil immediately on input instead of waiting for a host round-trip, then reconcile gracefully with authoritative state.

### 3. Phrase Every Primary Action

Map every primary verb through four clear beats:

1. **Input**: immediate confirmation that the command registered (instant pose shift, click/chirp, or charge start).
2. **Anticipation / Telegraph**: short wind-up cue (pull-back, glint, charge pitch rise, stance shift) so the player feels weight and observers can read intent.
3. **Impact**: crisp release using targeted **hitstop** (brief freeze on heavy contact), **recoil/knockback**, and **camera trauma** (nonlinear decayed shake—typically trauma squared—rather than raw random jitter).
4. **Follow-Through & Recovery**: brief settle (squash-and-stretch return, dust/debris settle, weapon/limb swing-back) transitioning cleanly into cancel windows or buffered inputs.

Keep anticipation snappy on player-initiated verbs (avoid sluggish input delay) and broader on hazards or teammate blunders so others have time to react or laugh.

### 4. Layer Audio-Visual Confirmation Without Clutter

Pair every gameplay state change with redundant, low-clutter cues:

- **Visual confirmation**: brief hit flash (high-contrast silhouette pop), subtle squash-and-stretch or spring-damped motion, directional impact sparks/dust, and clean hit vs. whiff vs. blocked distinctions.
- **Audio confirmation**: pitch- and volume-jittered SFX for repeated actions to prevent ear fatigue; layer a crisp transient (click/thwack) over body weight (thud/whoosh); use ascending pitch or harmonic cues for streaks/combos.
- **Readability budget**: cap simultaneous particle counts and keep VFX off character silhouettes and hazard telegraphs. If an effect obscures why the player took damage or dropped an item, tone it down.

### 5. Apply Friend-Slop & Multiplayer Feel Rules

Skip this step for strictly single-player games. For co-op, party, or physics-comedy multiplayer games, optimize for **shared comedic readability**:

- **Readable chaos across the room**: make teammates' panic, fumbling, encumbrance, low stamina, or imminent disaster unmistakable from a distance using exaggerated silhouettes and **diegetic world-space cues** (swaying under heavy loot, flickering headlamp, panic sweat/sparks, loud fumbling clatter, frantic beam/aim wobble).
- **Comedic physics & ragdoll timing**: tune impulse thresholds so light bumps cause amusing stumbles while big hits launch clean ragdolls; add a brief readable beat before recovery, and cap helplessness so pratfalls stay hilarious rather than feeling like unfair stun-locks.
- **Expressive low-cost animations**: get huge personality without expensive mocap via procedural look-at/head-tracking, movement- or voice-driven head-bob/mouth-flap, limb flail while falling or carrying, and instant-trigger emotes/pointing.
- **Localized vs. shared camera & time effects**:
  - Keep **hitstop**, **screen shake**, **FOV kicks**, and **hit vignettes** strictly **local** to the affected player—or strongly **distance-attenuated** for nearby explosions. Never freeze or violently shake a teammate's screen because someone else landed a hit or tripped.
  - Reserve shared screen/time effects exclusively for rare whole-party beats (final buzzer, team wipe, boss collapse, round-end freeze).
- **Respect authority & avoid desync**: keep hitstop purely visual/local (e.g., freezing the struck mesh/animator or local actor presentation briefly) rather than pausing the shared physics step or network tick.

### 6. Implement High-ROI Changes & Log Tuning Targets

1. Externalize new feel parameters (buffer windows, coyote time, accel curves, shake trauma weights, pitch jitter, ragdoll recovery) into the project's config/data layer rather than scattering magic numbers.
2. Add or expose **comfort toggles** (screen shake intensity 0–100%, reduced flash/strobe, camera bob/FOV kick toggle) whenever adding intense camera or flash effects.
3. Create or update `docs/game/polish.md` using the structure below so future sessions share one source of truth for feel targets.

## Polish Log Format (`docs/game/polish.md`)

Keep `docs/game/polish.md` compact and scannable so future sessions share one source of truth:

```markdown
# Game Feel & Polish Log

- **Mode**: Solo | Multiplayer Friend-Slop
- **Feel Archetype(s)**: e.g., Action/Platformer + Friend-Slop Co-op
- **Comfort Toggles**: Shake scale (0–100%), Reduced flash (on/off), Camera bob/FOV kick (on/off)

## Verb Feel Matrix
| Verb | Input & Forgiveness | Anticipation / Telegraph | Impact | Recovery & Audio-Visual |
| --- | --- | --- | --- | --- |
| Jump | 120 ms buffer, 90 ms coyote | 1-frame crouch squash | Launch puff + upward pitch chirp | Landing squash + dust scaled by fall speed |

## Tuning Targets
| Parameter | Config Location | Current | Target / Notes |
| --- | --- | --- | --- |
| `jump_buffer_ms` | `config/feel.json` | 120 | Feels crisp; test on 60 Hz & 120 Hz |

## Multiplayer Feedback Scope *(omit if solo)*
- **Local-Only**: Melee hitstop, aim recoil, damage vignette, personal FOV kick
- **Distance-Attenuated**: Explosion trauma shake, dropped-loot clatter, spatialized panic cues
- **Shared-Party**: Round-end buzzer freeze, extraction launch camera cue
- **Diegetic Teammate Tells**: Heavy-carry sway, low-stamina wheeze/sweat, flickering lamp

## Playtest Notes & Next Polish
- [ ] Next highest-ROI feel issue observed during playtesting
```

## Verification

Before finishing, verify every item below:

- [ ] **Verb coverage**: Every primary player verb has `Input -> Anticipation -> Impact -> Recovery/Feedback` explicitly mapped in `docs/game/polish.md` (and implemented if code changes were requested).
- [ ] **Tunable constants**: Forgiveness timings, movement curves, shake weights, and audio pitch ranges are named/configurable rather than buried magic literals.
- [ ] **Clutter & fatigue check**: Repeated SFX use pitch/volume variation, and VFX preserve character/hazard silhouette readability.
- [ ] **Multiplayer safety** *(if multiplayer)*: No individual player's hitstop or full-screen shake disorients teammates; hitstop never pauses authoritative network/physics ticks; teammate panic/mistakes have world-space diegetic tells; local inputs confirm immediately under latency.
- [ ] **Comfort toggles**: Motion/shake, flash reduction, and camera-bob comfort options are implemented or explicitly scheduled in `docs/game/polish.md`.
- [ ] **Archetype pass**: Relevant items from [./references/genre-feel-checklists.md](./references/genre-feel-checklists.md) have been checked against the game.

## Edge Cases & Constraints

- **Avoid over-juicing**: More shake and particles do not equal better feel. Start subtle, test in motion, and remove anything that blurs gameplay intent.
- **Keep feel decoupled from simulation rules**: Cosmetic squash-and-stretch, hit flash, local hitstop visuals, and particles should subscribe to gameplay events rather than mutating authoritative hitboxes or netcode state.
- **No stun-lock comedy fatigue**: In friend-slop games, repeated ragdolls without brief post-recovery grace turn laughter into frustration—add short knockdown immunity or quick mash-to-recover when physics chaos piles up.
- **Strict portability**: Keep recommendations engine-agnostic unless adapting directly to the user's active engine/framework in the workspace.
