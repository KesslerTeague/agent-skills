# Game Dev Skills Suite — 4-Phase Roadmap

A portable, engine-agnostic suite of Agent Skills for a **solo developer making games for fun** across **Freebuff**, **Antigravity**, and other compatible harnesses. Every skill is designed to support **both single-player games and multiplayer "friend-slop" games** (chaotic co-op, party, physics-comedy, and drop-in lobby sessions with friends).

---

## Suite Design Principles

- **Consistent `/game-*` naming:** Easy slash-command discovery (`/game-design`, `/game-architecture`, `/game-feel`, etc.) with crisp, non-overlapping trigger descriptions.
- **Solo-sized scope:** Prioritizes fast, playable milestones and explicit cut lists over studio-style heavyweight docs or enterprise over-engineering.
- **Solo + Friend-Slop first-class:** Every craft skill handles tight single-player loops *and* chaotic multiplayer party/co-op realities (shared risk, witnessable comedy, room-code lobbies, forgiving sync, readable chaos).
- **Engine-agnostic core + thin adapters later:** Core skills teach engine-neutral workflows (fixed timestep, signals/events, data-driven configs, authority tables). Engine-specific skills (`godot-dev`, `unity-dev`, `unreal-dev`) layer on top in Phase 4 without rewriting the core suite.
- **Shared project memory (`docs/game/`):** Skills read and update a lightweight convention inside the active game project so switching skills across sessions stays coherent automatically:
  - `docs/game/brief.md` — Mode, player count, core loop, verbs, pillars, social/chaos hooks, vertical slice, and v1 cut list (`game-design`)
  - `docs/game/architecture.md` — Game loop, state machine, module boundaries, events, configs, saves, and multiplayer sync/authority (`game-architecture`)
  - `docs/game/polish.md` — Verb feel matrix, tuning targets, localized vs. shared multiplayer feedback, and comfort toggles (`game-feel`)
  - `docs/game/balance.md` — Formulas, progression/difficulty curves, player-count scaling, and economy/RNG tables (`game-balance`)
  - `docs/game/levels.md` — Spatial metrics, pacing beat charts, ASCII blockouts, greybox test criteria, and co-op social geometry (`game-level-design`)
  - `docs/game/ui.md` — Screen flows, 3-tier HUD hierarchy, focus rules, accessibility, and fast multiplayer lobbies (`game-ui-ux`)
  - `docs/game/audio-spec.md` — Prioritized SFX/music matrix, dynamic states, and spatial/comedic sound cues (`game-audio`)

---

## Phase 1 — Foundation: "Zero to Playable & Fun" *(Completed)*

Covers the core loop of taking an idea from a raw pitch to a clean, responsive, genuinely fun prototype.

- [x] **`game-design`** — *Idea → Buildable 1-Page Brief* (`docs/game/brief.md`)
  - Turns a rough concept into a tight 3-layer core loop, 3–5 concrete player verbs, 2–3 tie-breaker pillars, a 5-minute vertical slice plan, and an explicit **"Not In v1" cut list**.
  - **Friend-slop coverage:** Player count & <60s lobby-to-play flow, asymmetric info / teamwork-sabotage friction, witnessable failure states, and keeping downed/eliminated friends engaged.
  - **Files:** [SKILL.md](../.agents/skills/game-design/SKILL.md), [brief-template.md](../.agents/skills/game-design/assets/brief-template.md), [friend-slop-design.md](../.agents/skills/game-design/references/friend-slop-design.md)

- [x] **`game-architecture`** — *Clean, Hackable Game Code* (`docs/game/architecture.md`)
  - Sets up solo-friendly structure before code turns into spaghetti: fixed/variable game loop, top-level FSM + deterministic Reset Contract, one-way dependencies, shallow composition + typed event bus, data-driven configs, multi-slot action input, and versioned save/load.
  - **Friend-slop coverage:** Pragmatic host-authoritative listen-server or thin relay topology (no dedicated-server over-engineering), room-code session lifecycle, Authority & Sync Table, root-anchor physics/ragdoll sync, and disconnect/late-join/host-restart handling.
  - **Files:** [SKILL.md](../.agents/skills/game-architecture/SKILL.md), [patterns.md](../.agents/skills/game-architecture/references/patterns.md)

- [x] **`game-feel`** — *Making Prototypes Actually Feel Good* (`docs/game/polish.md`)
  - Audits and implements tactile responsiveness ("juice"): input buffering, coyote time, snappy accel/decel curves, 4-beat action phrasing (`Input -> Anticipation -> Impact -> Recovery`), clutter-free audio-visual confirmation, and comfort toggles.
  - **Friend-slop coverage:** Latency-forgiving local feedback, readable chaos across the room (world-space diegetic tells), comedic physics/ragdoll timing without stun-lock fatigue, low-cost expressive animations, and keeping hitstop/screen-shake local so teammates aren't disoriented.
  - **Files:** [SKILL.md](../.agents/skills/game-feel/SKILL.md), [genre-feel-checklists.md](../.agents/skills/game-feel/references/genre-feel-checklists.md)

---

## Phase 2 — Depth & Content *(Completed)*

Expands prototypes that have legs with real math, purposeful spaces, and clean player-facing UI.

- [x] **`game-balance`** — *Math, Progression & Economy* (`docs/game/balance.md`)
  - Designs combat formulas, XP/difficulty curves, economy sinks/faucets, and loot/RNG tables.
  - **Friend-slop coverage:** Scaling quotas, enemy pressure, and chaos curves cleanly across player counts (1–4+ players), plus guarding against runaway snowballing, debt spirals, or accidental grief loops.
  - **Files:** [SKILL.md](../.agents/skills/game-balance/SKILL.md), [balance-patterns.md](../.agents/skills/game-balance/references/balance-patterns.md), [balance_sim.py](../.agents/skills/game-balance/scripts/balance_sim.py)

- [x] **`game-level-design`** — *Pacing, Flow & Encounters* (`docs/game/levels.md`)
  - Structures levels and arenas using locked spatial metrics, teach-test-twist onboarding, sightlines, greybox-first iteration, and procedural/wave pacing rules.
  - **Friend-slop coverage:** Shared-space bottlenecks, "split the party" temptation loops, cross-room sightlines so teammates can witness each other's disasters, risky shortcuts, and fast-reset arena layouts.
  - **Files:** [SKILL.md](../.agents/skills/game-level-design/SKILL.md), [level-patterns.md](../.agents/skills/game-level-design/references/level-patterns.md)

- [x] **`game-ui-ux`** — *Readable HUDs & Smooth Menus* (`docs/game/ui.md`)
  - Covers HUD hierarchy, diegetic feedback, zero-dead-end keyboard/mouse/gamepad focus navigation, pause/settings flows, and practical solo-dev accessibility synced with `docs/game/polish.md`.
  - **Friend-slop coverage:** Ultra-fast <60s room-code lobby UI (create/join/copy/ready-up/rematch), non-blocking local pause overlays, readable teammate indicators/pings, and comedic end-of-round awards + 1-click rematch.
  - **Files:** [SKILL.md](../.agents/skills/game-ui-ux/SKILL.md), [ui-checklists.md](../.agents/skills/game-ui-ux/references/ui-checklists.md)

---

## Phase 3 — Vibes, Polish & Finishing *(In Progress)*

Turns fun prototypes into memorable, shareable builds you actually finish and play with friends.

- [x] **`game-audio`** — *Sound Design Without a Sound Team* (`docs/game/audio-spec.md`)
  - Generates a prioritized SFX/music asset matrix, dynamic music state triggers, mix/ducking priorities, and solo-friendly procedural/placeholder audio workflows so prototypes aren't silent.
  - **Friend-slop coverage:** Proximity/spatial audio cues, comedic timing sounds (clatters, whiffs, alarms, panic tells), and keeping voice-chat headroom clean so SFX never drown out friends talking.
  - **Files:** [SKILL.md](../.agents/skills/game-audio/SKILL.md), [audio-matrix-template.csv](../.agents/skills/game-audio/assets/audio-matrix-template.csv), [audio-workflows.md](../.agents/skills/game-audio/references/audio-workflows.md)

- [ ] **`game-narrative`** — *Barks, Lore & Branching Dialogue*
  - Writes punchy in-game text, item flavor, character barks, and structured branching dialogue graphs (JSON/Ink/Yarn-style) without bloated writing overhead.
  - **Friend-slop coverage:** Short, interruptible situational barks, comedic mission briefings/modifiers, and environmental storytelling that works while friends are talking over it.
  - **Planned extras:** Python graph-linter in `scripts/` to catch dead ends, unreachable nodes, and broken IDs.

- [ ] **`game-playtest-ship`** — *Playtesting & Wrapping a Build*
  - Structured fun/friction playtest rubric, edge-case bug sweep (input spam, pause/resume, aspect ratios, save corruption), performance budget check, and a lightweight "ship it / share with friends" checklist.
  - **Friend-slop coverage:** Multi-client local testing checklist, simulated latency/packet-loss checks, mid-round disconnect/late-join verification, and rematch-loop stress testing.
  - **Planned extras:** `references/` playtest & release verification checklists.

---

## Phase 4 — Optional Engine Adapters *(In Progress)*

Thin companion skills added as needed when building in a specific engine—mapping the core `game-*` suite onto native engine idioms without duplicating core design principles:

- [x] **`godot-dev`** — Godot 4 adapter (GDScript-first + C# interop notes): Scene/Node composition, "Call down, Signal up", custom `Resource` (`.tres`) data tables, physics ticks, `InputMap`, `Control` UI/focus & pause modes, and host-authoritative Godot 4 multiplayer (`ENetMultiplayerPeer` / `WebSocketMultiplayerPeer`, `MultiplayerSpawner`, `MultiplayerSynchronizer`, `@rpc`).
  - **Files:** [SKILL.md](../.agents/skills/godot-dev/SKILL.md), [godot-patterns.md](../.agents/skills/godot-dev/references/godot-patterns.md)
- [ ] **`unity-dev`** — Prefabs, `ScriptableObject` data architecture, C# events, Input System, and Netcode / relay integration.
- [ ] **`unreal-dev`** — Actor/Component boundaries, Blueprint vs. C++ split, Enhanced Input, and Replication / Listen-Server patterns.
