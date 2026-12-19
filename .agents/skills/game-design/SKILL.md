---
name: game-design
description: >-
  Turns a rough game concept into a lean, buildable 1-page game design brief at
  docs/game/brief.md for a solo developer, supporting both single-player games
  and multiplayer "friend-slop" co-op, party, and physics-comedy games. Use when
  brainstorming a new game idea, locking down a core loop, player verbs, design
  pillars, social/chaos hooks, vertical slice scope, or v1 cut list before
  writing code or designing architecture. Do not use for code/network
  architecture (use game-architecture) or tactile polish/juice tuning (use
  game-feel).
metadata:
  version: "1.0"
---

# Game Design Brief (Solo & Friend-Slop)

Turn a rough game idea into a lean, buildable **1-page game brief** at `docs/game/brief.md`. Designed for a solo developer making games for fun—serving both tight **single-player** games and chaotic **multiplayer "friend-slop"** co-op, party, physics-comedy, and proximity-social games (*Lethal Company*, *R.E.P.O.*, *Content Warning*, *Overcooked*, *Peak*, *Gang Beasts*).

## When to Use (and When Not to Use)

- **Use this skill** when starting a new game concept, distilling a sprawling pitch into a buildable vertical slice, designing multiplayer social/chaos hooks, enforcing a v1 cut list, or pivoting an existing game's core loop.
- **Do not use this skill** for software/networking architecture (`game-architecture` → `docs/game/architecture.md`) or responsiveness, juice, and audiovisual polish (`game-feel` → `docs/game/polish.md`).
- **Suite contract**: `docs/game/brief.md` is the upstream source of truth consumed by `game-architecture` and `game-feel`. Keep every decision concrete, scannable, and engine-agnostic.

## Inputs & Supporting Files

- **User input**: A rough pitch, mechanic, theme, or 1–3 inspiration games (even a single sentence is enough).
- **Existing brief check**: Inspect the workspace for `docs/game/brief.md`. If it exists, read it first so you refine or pivot intentionally instead of overwriting prior decisions.
- **Output template**: Read `./assets/brief-template.md` and follow its exact structure.
- **Multiplayer reference**: Whenever the game includes co-op, party, or social multiplayer, read `./references/friend-slop-design.md` before drafting social hooks, failure states, and session flow.

## Procedure

### 1. Clarify Mode & Core Fantasy (Keep It Fast)

Check for critical ambiguities before writing. Ask **at most 3–5 short questions** only when a missing answer would completely change the design; otherwise propose crisp defaults and list them under **Open Questions / Assumptions**.

Lock down three fundamentals first:
1. **Mode & Player Count**: Single-player (`1`), multiplayer friend-slop (`2–4`, `2–6`, etc.), or co-op with a solo fallback (always pick **one primary mode**).
2. **Session Length & Lobby Model**: Target round/run length (e.g., 3–8 min rounds for party/co-op; 10–20 min runs or levels for solo) and how players start (instant solo start, host room code, playable ready-up hub, or drop-in between rounds).
3. **The 2-Minute Hook**: The single mechanic or situation that makes a player grin or laugh within two minutes of playing.

Use this framing split so solo and multiplayer briefs never blur together:

| Design Axis | Single-Player Focus | Multiplayer / Friend-Slop Focus |
| --- | --- | --- |
| **Core Tension** | Mastery, flow, discovery, or buildcraft | Shared risk, greed, miscommunication, and chain-reaction chaos |
| **Failure State** | Fast, fair retry with clear lesson learned | Loud, witnessable 1–3s comedy disaster that teammates react to |
| **Downtime** | Instant respawn / reset | Zero-boredom loop (short rounds, risky revives, or ghost mischief) |
| **Start Flow** | Title → play in <10s | Launch → room code → playable lobby hub → playing in <60s |
| **Vertical Slice** | 1 graybox level/room proving the solo loop | 1 graybox sandbox playable by 2 friends with 1 hilarious payoff |

### 2. Lock Down the Core Design

Fill each section cleanly using `./assets/brief-template.md`:

1. **Design Pillars (2–3)**: Write short, opinionated tie-breaker statements that tell you what to *cut* as much as what to build (e.g., *"Clumsy physics over precision aiming"*, *"Greed always triggers the funniest failures"*). Reject vague filler like *"Fun and immersive"*.
2. **Core Loop (3 Layers)**:
   - **Moment-to-moment (seconds)**: The repeatable physical/tactical rhythm.
   - **Round / Run loop (minutes)**: Objective, escalating pressure, and risk-reward decisions.
   - **Session-end & rematch condition**: Exact win, loss, quota, extraction, or score trigger—plus how players reset into the next round in under 10 seconds.
3. **Player Verbs (3–5)**: List strictly **3–5 concrete, observable actions** (e.g., *Grab*, *Throw*, *Ping*, *Dash*, *Revive*). Map each verb to its input intent, world/teammate effect, and fun/risk payoff. If you have 6+ verbs, combine or defer extras to the Cut List.
4. **Social & Chaos Hooks** *(mandatory for multiplayer/friend-slop; brief emergent/shareable moment note or `N/A` for solo)*:
   - Apply `./references/friend-slop-design.md` to define **player roles or asymmetric info**, **shared risk & teamwork/sabotage friction**, and **witnessable funny failure states**.
   - Define the **lobby-to-gameplay flow** (target <60s to first laugh) and the **downed/eliminated player loop** so no dead friend sits staring at a static screen.

### 3. Scope the Vertical Slice & "Not In v1" Cut List

Protect solo-dev momentum by separating what proves the fun from everything else:

1. **Vertical Slice Plan (Smallest Playable Fun Build)**:
   - Target the smallest graybox build a solo dev can stand up quickly: **1 room/arena**, **3–5 working verbs**, **1–2 hazards or objectives**, placeholder shapes/SFX, and full start → play → end → restart flow.
   - Write a **5-Minute Playtest Goal** (one concrete yes/no question the slice must answer) and **3–5 testable Exit Criteria**.
2. **"Not In v1" Cut List**:
   - Explicitly cut tempting scope traps tailored to this pitch, with a 1-line rationale for each (e.g., skill trees/meta-progression, cosmetics shop, public matchmaking, dedicated servers, 10+ maps/biomes, voice-acted story, procedural everything).
   - If the user's pitch includes great late-stage ideas, park them here as **"Not In v1 (Future Ideas)"** rather than silently dropping them.

### 4. Write or Update `docs/game/brief.md`

- Write the completed brief to `docs/game/brief.md` matching `./assets/brief-template.md`.
- Keep it to **~1 page** (roughly 70–130 lines of crisp markdown; readable in ~2 minutes) so the developer actually opens and uses it while coding.
- **When updating an existing brief**: Preserve unchanged sections, summarize what pivoted in your reply, and—if `docs/game/architecture.md` or `docs/game/polish.md` exist—flag which downstream sections need a sync (for example, changing player count or adding a new verb).

## Verification

Before replying to the user, verify every item against `docs/game/brief.md`:

- [ ] **5-minute playtestability**: The Vertical Slice Plan describes a grayboxable core loop testable end-to-end in under 5 minutes.
- [ ] **Verb discipline**: Strictly **3–5 concrete player verbs** (observable actions, not genres or adjectives).
- [ ] **Sharp pillars**: **2–3 design pillars**, each specific enough to settle a scope tradeoff.
- [ ] **Non-empty, specific Cut List**: **"Not In v1"** cuts concrete, genre-tempting features with clear rationale.
- [ ] **Mode completeness**:
  - *Single-player*: Clear win/loss or progression loop, pacing target, and self-contained graybox playtest criteria.
  - *Multiplayer / Friend-Slop*: Explicitly defines player count, lobby/drop-in model, player roles or shared-chaos loop, witnessable failure states, session-end & rematch condition, and eliminated/downed-player engagement.
- [ ] **Suite readiness**: Saved at `docs/game/brief.md`, concise (~1 page), engine-agnostic, and ready for `game-architecture` and `game-feel` to consume directly.

## Edge Cases & Constraints

- **Massively overscoped pitches**: If the user pitches an MMO, open-world RPG, or 20-minigame party anthology, do not lecture—extract the sharpest 5-minute playable toy at the heart of the idea for v1 and park the rest cleanly in **"Not In v1"**.
- **Hybrid solo + co-op requests**: Never split focus evenly across two conflicting games. Pick one primary mode (e.g., 2–4 player co-op) and specify a lightweight fallback (e.g., solo test mode with scaled quota or dummy target).
- **Stay engine- and code-agnostic**: Define player experience, rules, verbs, loops, and constraints—leave engine classes, networking topologies, and save schemas to `game-architecture`, and leave frame-level hitstop, camera shake, and VFX/SFX tuning to `game-feel`.
- **No bloated GDDs**: Never produce a multi-page lore bible, exhaustive item spreadsheet, or dialogue script. A solo dev needs a sharp 1-page compass they can actually build.
