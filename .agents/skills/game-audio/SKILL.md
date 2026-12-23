---
name: game-audio
description: >-
  Designs and structures practical, engine-agnostic game audio for solo
  single-player and multiplayer "friend-slop" games, producing a prioritized
  SFX/music matrix, dynamic music states, bus/mix/ducking rules, spatial
  comedy cues, voice-chat headroom targets, and placeholder/procedural audio
  workflows in docs/game/audio-spec.md. Use when planning game sound effects,
  building an SFX or music asset list, fixing silent prototypes, tuning audio
  buses or mixing priorities, preventing physics collision audio spam, or
  designing proximity/spatial cues for co-op games. Do not use for initial
  concepting (use game-design), code/engine plumbing (use game-architecture or
  godot-dev), movement/combat timing and feel (use game-feel), or settings menu
  layouts (use game-ui-ux).
metadata:
  version: "1.0"
---

# Game Audio Direction (Solo & Friend-Slop)

Turn a silent prototype into a readable, punchy, hilarious soundscape without a sound team—serving both **single-player** games and chaotic **multiplayer "friend-slop"** co-op/party games while protecting solo-dev scope and voice-chat clarity.

## When to Use (and When Not to Use)

- **Use this skill** when creating a prioritized SFX/music asset matrix, fixing a silent prototype with fast placeholder/procedural audio, defining audio buses/ducking/voice limits, planning dynamic music states, preventing physics-collision sound spam, or designing spatial/comedic audio cues for multiplayer.
- **Do not use this skill** for core concept scoping (`game-design`), software/engine audio node wiring (`game-architecture` or `godot-dev`), action timing/hitstop/camera feel (`game-feel`), or settings/HUD screen layouts (`game-ui-ux`).

## Inputs & Suite Contract

1. Read `docs/game/brief.md` if present to confirm **Mode** (solo vs. multiplayer friend-slop), **Player Count**, **Player Verbs**, **Session Length**, and **v1 Cut List**.
2. Read `docs/game/polish.md` if present to align with existing verb confirmation cues, pitch-jitter rules, and comfort considerations.
3. Read `docs/game/architecture.md` if present to map sound triggers cleanly onto existing **event/signal bus names** (never couple audio playback tightly to simulation math).
4. Read `docs/game/ui.md` if present to align audio bus names with the Settings panel sliders (`Master`, `SFX`, `Music`, `Ambience`, `Voice`).
5. Read `docs/game/audio-spec.md` if present so edits refine an existing spec instead of overwriting prior asset decisions.
6. Consult [./assets/audio-matrix-template.csv](./assets/audio-matrix-template.csv) for the asset matrix schema and [./references/audio-workflows.md](./references/audio-workflows.md) for solo sourcing, mixing targets, physics-impact filtering, and dynamic music patterns.

## Procedure

### 1. Scope by Priority Tier (Kill Silence Fast)

Never block a prototype waiting for 150 final sounds. Classify every sound into three strict tiers so a solo dev gets a playable mix quickly:

- **P0 — Playable Prototype (~8–15 sounds)**: Primary player verbs (input + impact), damage/failure cue, objective/score confirm, UI confirm/cancel, and one core hazard telegraph. Must exist on Day 1 using fast synth/placeholder audio.
- **P1 — Readability & Vibe (~10–15 sounds)**: Footsteps/movement textures, physics prop impacts, secondary verb cues, subtle room ambience, and 1–2 core music loops.
- **P2 — Polish & Delight (Cuttable for v1)**: Extra variation layers, rare comedic stingers, biome-specific ambiences, and adaptive music stems.

### 2. Build the Prioritized SFX & Music Matrix

Map each sound to an upstream gameplay event using the columns in [./assets/audio-matrix-template.csv](./assets/audio-matrix-template.csv):

- **Trigger & Ownership**: Exact event name from `docs/game/architecture.md` (e.g., `OnItemDropped`, `OnRagdollLaunched`).
- **Anti-Fatigue Controls**: Specify **variation count** (2–4 clips for frequent sounds like footsteps/impacts), **pitch jitter** (typically `±5–10%`), **volume jitter** (`±1–2 dB`), **cooldown (`ms`)**, and **max simultaneous voices**.
- **Source Method & License**: Mark whether each asset comes from synth/procedural generation, CC0 packs, DIY foley, or bespoke composition—and log license/attribution status so nothing blocks sharing later.

### 3. Define Audio Buses, Mix Targets & Ducking Rules

Keep the bus graph flat and matched to `docs/game/ui.md`:

`Master (Hard Limiter @ -1 dB) <- [SFX, Music, Ambience, UI, Voice (if MP)]`

- **Mix Hierarchy**: Gameplay telegraphs & critical alerts sit highest -> Player verbs & impacts -> UI confirms -> Ambience -> Music (lowest in friend-slop games). See starting dB targets in [./references/audio-workflows.md](./references/audio-workflows.md).
- **Lightweight Ducking**: Duck `Music` by `-4` to `-6 dB` during major alarms, round-end stingers, or critical telegraphs; apply a gentle low-pass filter on `Music`/`SFX` during single-player Pause or downed/low-HP states.
- **Voice-Stealing & Spam Guards**: Cap concurrent instances per SFX (typically `2–4` voices) and enforce per-source cooldowns (`50–120 ms`) plus velocity thresholds on physics collisions so tumbling props never clip into distorted noise.

### 4. Design Solo-Sized Dynamic Music States

Limit v1 to **3–4 clean music states** plus **2 short stingers** (`Win / Extraction`, `Wipe / Fail`):

- Example states: `Menu/Lobby` -> `Explore/Calm` -> `Tension/Hazard` -> `Panic/Extraction`.
- Prefer simple **timed crossfades (1–2s)** or **2–3 synchronized toggleable stems** (base groove + percussion/tension layer) over complex branching middleware graphs.

### 5. Apply Friend-Slop Multiplayer Audio Rules

Skip this step for strictly single-player games. For co-op, party, and physics-comedy games, optimize for **shared laughter and voice-chat clarity**:

- **Protect Voice-Chat Headroom (Rule #1)**: Friends talking and laughing in Discord or proximity voice are the real centerpiece. Keep default `Music` quiet (`-12` to `-18 dB`), avoid dense mid-range (`300 Hz–3 kHz`) music/ambience drones, and leave generous headroom so spoken callouts never fight game audio.
- **Spatial & Proximity Storytelling**: Spatialize (3D/2D distance attenuation + stereo pan) teammate fumbles, alarms, monster footsteps, and heavy drops. Hearing a muffled clatter or frantic alarm from two rooms away creates instant shared stories.
- **Comedic Timing Punctuation**: Prioritize crisp, unmistakable comedy cues—slip/whiff swooshes, fragile-loot metallic clanks, heavy ragdoll thuds, rising fuse/timer whines, and quick emote honks/pings—gated by strict cooldowns so multi-player pileups stay funny instead of ear-splitting.
- **Local vs. Broadcast Sound Scope**:
  - *Local-Only (Non-Spatial)*: Menu clicks, local interact confirms, personal low-stamina/damage cue, hitmarker confirmations.
  - *World-Spatial (Broadcast Event)*: Footsteps, prop collisions, shoves/ragdolls, alarms, voice/emote barks, explosions (attenuated by distance).

### 6. Pick a Zero-Silence Placeholder & Procedural Workflow

Never leave a build mute while waiting on "final audio." Select the fastest production path from [./references/audio-workflows.md](./references/audio-workflows.md):

1. **Synth / Procedural (fastest for P0)**: Retro/arcade generators (JSFXR/sfxr/Chiptone) or lightweight code-generated tones/noise envelopes for instant verb feedback.
2. **Curated CC0 Packs**: Consistent packs (e.g., Kenney, Sonniss GDC, verified CC0 Freesound clips) trimmed to crisp transients with zero leading silence.
3. **Quick DIY Foley**: Phone-mic knocks, clinks, paper crinkles, or vocal pops pitch-shifted and EQ'd—especially effective for quirky friend-slop physics comedy.

### 7. Write `docs/game/audio-spec.md` (and Optional CSV Matrix)

Create or update `docs/game/audio-spec.md` using the compact structure below (and copy/populate [./assets/audio-matrix-template.csv](./assets/audio-matrix-template.csv) at `docs/game/audio-matrix.csv` when tracking >15 assets):

```markdown
# <Game Title> — Audio Spec

- **Mode**: Solo | Multiplayer Friend-Slop (Voice-Chat Headroom: Enabled/N/A)
- **Aesthetic & Sourcing**: e.g., Punchy DIY Foley + Retro Synth P0 Placeholders
- **Bus Layout (synced with `docs/game/ui.md`)**: Master (Limiter -1 dB) <- SFX, Music, Ambience, UI [, Voice]

## 1. Mix & Ducking Targets
- Default levels, ducking triggers (e.g., alarms duck Music -5 dB), and voice-chat EQ/headroom rules.

## 2. Dynamic Music States
| State | Trigger Event | Transition | Loop / Stems |
| --- | --- | --- | --- |
| Lobby | `OnLobbyEntered` | 1.0s fade-in | Chill loop (-16 dB) |

## 3. Prioritized SFX Matrix (or linked `docs/game/audio-matrix.csv`)
| ID | Priority | Event Trigger | Bus | Spatial | Pitch / Cooldown / Cap | Source & License |
| --- | --- | --- | --- | --- | --- | --- |

## 4. Multiplayer Spatial & Comedy Rules *(omit if solo)*
- **Local-Only**: UI clicks, personal hit/pickup confirms
- **World-Spatial**: Prop impacts (vel threshold + 80 ms cooldown), ragdoll thuds, alarms, pings
- **Comedic Punctuation**: Top 3–5 unmistakable funny sounds
```

## Verification

Before replying to the user, verify every applicable item against `docs/game/audio-spec.md`:

- [ ] **P0 completeness & solo scope**: Every primary verb, fail/win state, hazard telegraph, and UI confirm/cancel has a P0 sound; v1 list stays lean instead of bloated.
- [ ] **Anti-fatigue & spam protection**: Repeated and physics-driven SFX define pitch/volume jitter, cooldown (`ms`), max voice cap, and (for physics props) minimum impact velocity threshold.
- [ ] **Bus & mix alignment**: Bus hierarchy matches `docs/game/ui.md` sliders, includes Master limiter protection, and specifies clear ducking priorities.
- [ ] **Dynamic music restraint**: Music uses <=4 states/stems with explicit event triggers and simple crossfade/stem transitions.
- [ ] **Multiplayer clarity** *(if multiplayer)*: Voice-chat headroom is explicitly protected (quiet default Music, clean mid-range), local-only vs. world-spatial sounds are separated, and comedic cues have distance attenuation + cooldown caps.
- [ ] **Zero-silence path & license hygiene**: A concrete P0 placeholder/procedural sourcing workflow is selected, and external asset tracking records license/attribution status.
- [ ] **Suite alignment**: `docs/game/audio-spec.md` is concise, engine-agnostic, and aligned with `brief.md`, `architecture.md`, `polish.md`, and `ui.md`.

## Edge Cases & Constraints

- **Physics resting-jitter audio storms**: Resting or sliding rigidbodies fire micro-collisions every tick. Always gate impact sounds with a minimum relative velocity threshold, per-body cooldown (`60–120 ms`), and impulse-to-volume mapping (see [./references/audio-workflows.md](./references/audio-workflows.md)).
- **Leading silence kills game feel**: Untrimmed WAV/OGG files with 30–80 ms of dead air at the start make responsive controls feel sluggish. Always trim SFX transients tight to `0 ms`.
- **Never block on final music**: A prototype with crisp P0 SFX and clean silence beats a muted prototype or an overpowering loop that fatigues playtesters after 2 minutes.
- **Stay engine- and tool-agnostic**: Specify buses, triggers, attenuation ranges, and mix rules conceptually; defer engine-specific audio nodes (e.g., Godot `AudioStreamPlayer3D`, `AudioBusLayout`) to engine adapter skills.
