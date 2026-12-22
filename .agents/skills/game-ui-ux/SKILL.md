---
name: game-ui-ux
description: >-
  Designs, audits, and structures clean, low-clutter game UI/UX for solo
  single-player and multiplayer friend-slop games, documenting screen flows,
  HUD hierarchy, focus navigation, accessibility, and fast lobbies in
  docs/game/ui.md. Use when designing HUD layouts, diegetic cues, menu and
  pause flows, keyboard/mouse/gamepad focus navigation, safe-zones,
  accessibility toggles, room-code lobbies, teammate indicators, or
  end-of-round rematch screens. Do not use for core loop scoping (use
  game-design), code or state-machine architecture (use game-architecture),
  combat/movement juice (use game-feel), or spatial level layouts (use
  game-level-design).
metadata:
  version: "1.0"
---

# Game UI & UX Design

Build clean, readable HUDs, friction-free menus, and fast multiplayer lobbies that stay within solo-developer scope—keeping eyes on gameplay instead of cluttered overlays or broken menu focus.

## When to Use (and When Not to Use)

- **Use this skill** when planning screen/menu flows, decluttering a HUD, moving info to world-space diegetic cues, wiring keyboard/mouse/gamepad focus navigation, checking safe-zones and accessibility, or designing room-code lobbies, teammate indicators, and rematch screens.
- **Do not use this skill** for initial concepting or v1 feature cuts (use `game-design`), game loop/FSM/netcode architecture (use `game-architecture`), tactile control responsiveness or combat/movement juice (use `game-feel`), or spatial arena/level layouts (use `game-level-design`).

## Inputs & Context

1. Read `docs/game/brief.md` if present to confirm **Mode** (solo vs. multiplayer friend-slop), **Player Verbs**, **Target Player Count**, and the **v1 Cut List**.
2. Read `docs/game/architecture.md` if present to align with the top-level **state machine**, **event/signal bus**, **semantic input actions**, and **session/lobby lifecycle**.
3. Read `docs/game/polish.md` if present to sync **comfort toggles** (shake scale, reduced flash, camera bob/FOV kick) and existing diegetic feedback tells.
4. Read `docs/game/ui.md` if present to preserve prior screen-flow and layout decisions. If `docs/game/` does not exist yet, inspect existing menu/HUD screens directly and confirm solo vs. multiplayer mode if ambiguous.

## Procedure

### 1. Map a Lean Screen & State Flow

Define the minimum set of screens needed for a playable loop:

`Title -> Play / Lobby -> Active HUD -> Pause / Settings -> Results -> Instant Rematch`

- **Cut menu bloat early**: Omit multi-tab inventories, lore codices, nested settings sub-trees, or profile screens unless explicitly required by `docs/game/brief.md`. Every extra screen adds layout, focus, and state-transition bugs for a solo dev.
- **Include recovery paths**: Map explicit transitions for error/disconnect modals (e.g., host left, room full, version mismatch) back to `Title` or `Lobby` so no state ever soft-locks.
- **Keep UI decoupled**: UI reads replicated/view state and emits semantic commands or events defined by `docs/game/architecture.md`; widgets must never mutate authoritative gameplay simulation directly.

### 2. Enforce HUD Information Hierarchy & Diegetic Cues

Assign every piece of player-facing information to exactly one tier:

1. **Tier 1 — Critical Combat / Survival (Persistent HUD)**: Always visible during active play and readable in peripheral vision (e.g., health/downed state, primary resource/ammo, core objective or round timer). Cap persistent HUD to **3–5 compact clusters** anchored away from screen center.
2. **Tier 2 — Contextual & Diegetic (World-Space / On-Demand)**: Prefer world-space tells over static HUD text so eyes stay on the action—reticle charge/reload arcs, backpack/gear meters, contextual interact prompts near the object, directional damage indicators, and floating pickup/status pings. Hide when inactive.
3. **Tier 3 — Pause-Only / Reference**: Full control bindings, detailed stat breakdowns, audio/comfort settings, and secondary rules belong in Pause/Settings, never permanently stamped over gameplay.

Run the **HUD Clutter Audit** in [./references/ui-checklists.md](./references/ui-checklists.md) and demote or delete any element that duplicates a clearer world-space cue.

### 3. Wire Zero-Dead-End Input & Focus Navigation

Design every interactive menu for **keyboard + mouse + gamepad** from day one (or explicitly mark mouse-only exceptions in `docs/game/ui.md`):

- **Guaranteed initial focus**: Opening any screen or modal immediately focuses the primary safe action (e.g., `Resume` in Pause, `Play`/`Host` on Title, never a destructive `Quit` or `Delete Save` button).
- **Deterministic traversal**: Wire explicit Up/Down/Left/Right focus neighbors with clean list/grid wrapping; give focus states an unmistakable high-contrast outline/indicator distinct from mouse hover.
- **Modal focus stack**: Closing a sub-overlay (e.g., Settings -> Pause) returns focus to the button that opened it; `Cancel / Back` always steps back one level cleanly.
- **Mixed-device recovery**: Clicking blank space with a mouse or switching from mouse to gamepad/keyboard must automatically recover focus to a valid control on the next directional press—never leave the player stranded with invisible focus.
- **Dynamic prompt glyphs**: Bind prompts to semantic action names and swap displayed glyphs cleanly when the player switches between keyboard/mouse and gamepad.

### 4. Apply Responsive Safe-Zones & Practical Solo-Dev Accessibility

Cover high-impact legibility and comfort without studio-scale overhead:

- **Safe-zones & aspect scaling**: Anchor HUD clusters cleanly to edges/corners inside a **3–5% safe margin** so layouts survive 16:9, 16:10, ultrawide (21:9), and 720p–4K resolutions without clipping or stretching.
- **Contrast & silhouette backing**: Place subtle translucent backplates, drop shadows, or crisp outlines behind HUD text and icons so they remain readable over bright effects or dark rooms.
- **Redundant encoding (never color-only)**: Pair color with shape, icon, or label for health vs. shield, interactable vs. hazard, and teammate identities so color-vision differences never obscure state.
- **Text & HUD scaling**: Keep base text legible at 720p and provide a simple global UI scale option (e.g., 85%–130%) instead of bespoke per-widget sizing hacks.
- **Remapping & comfort sync**: Surface semantic input remapping plus one flat, instant-apply Settings panel containing audio buses (Master/SFX/Music/Voice) and every comfort toggle tracked in `docs/game/polish.md` (screen-shake scale 0–100%, reduced flash/strobe, camera bob/FOV kick).

### 5. Apply Friend-Slop Multiplayer UI Rules

Skip this step for strictly single-player games. For co-op, party, or physics-comedy multiplayer games, optimize for **fast entry, readable chaos, and instant rematches**:

- **<60-Second Room-Code Lobby**: From `Title`, reach a lobby in 1–2 clicks (`Host` / `Join`). Use short, unambiguous room codes (exclude `O/0`, `I/1/L`), a 1-click **Copy Code** button with confirmation toast, paste-friendly Join input with clear error copy (invalid code, full, mismatch), live player list with Ready ticks, optional 1-screen map/modifier picker, and clear `Start` feedback.
- **Non-Blocking Local Pause Overlay**: Pausing in multiplayer must **never freeze teammates or halt the match**. Show a compact translucent overlay (`Resume`, `Copy Room Code`, `Settings`, `Unstuck/Respawn` if supported, `Leave Match`) while gameplay stays visible, and show a small world-space "In Menu / AFK" icon over that player so friends know why they stopped moving.
- **Readable Teammate Indicators & Pings**: Use short, distance-faded nameplates, color+shape player badges, edge-of-screen offscreen pointers for teammates/objectives, unmistakable downed/revive/carrying icons, and a 1-button contextual world ping (`Look / Hazard / Help`) readable even when voice chat is chaotic.
- **Comedic End-of-Round Awards & 1-Click Rematch**: Keep Results punchy and screenshot-worthy—core score/outcome plus 2–4 lighthearted superlatives (e.g., "Most Ragdolls", "Friendly-Fire Menace", "Loot Goblin", "MVP") paired with a **1-click Rematch / Ready Next** flow that keeps the existing lobby intact without re-entering room codes.

### 6. Document the UI Spec in `docs/game/ui.md`

Create or update `docs/game/ui.md` using the compact structure below, then audit every applicable section in [./references/ui-checklists.md](./references/ui-checklists.md).

## UI Spec Format (`docs/game/ui.md`)

```markdown
# Game UI & UX Spec

- **Mode**: Solo | Multiplayer Friend-Slop
- **Target Input Devices**: Keyboard+Mouse, Gamepad
- **Base Reference Resolution & Safe Margin**: 1920x1080 (tested down to 1280x720), 5% HUD margin

## Screen Flow
`Title -> Play / Lobby -> Active HUD -> Pause (Local Overlay if MP) / Settings -> Results -> Instant Rematch`
- **Error / Disconnect Recovery**: Modal with reason + single confirm returning to `Title` (or `Lobby` if host persists).

## HUD Information Hierarchy
| Element | Tier (1/2/3) | Presentation (HUD / Diegetic / Pause) | Anchor / Trigger |
| --- | --- | --- | --- |
| Health / Downed | Tier 1 | Compact bar + shape icon | Bottom-left |
| Interact / Carry | Tier 2 | World-space glyph + progress ring | Above target when in range |
| Controls & Comfort | Tier 3 | Flat Settings overlay | Pause / Title |

## Focus, Scaling & Accessibility Rules
- **Initial Focus**: Safe default action on every screen; modal close restores caller focus.
- **Redundant Encoding**: Color + distinct icon/shape for statuses and players.
- **Comfort Toggles (synced with `docs/game/polish.md`)**: Shake scale (0–100%), Reduced flash, Camera bob/FOV kick, UI scale (85%–130%), Audio buses.

## Multiplayer UI Flows *(omit if solo)*
- **Lobby (<60s)**: Host generates 5-char unambiguous code + 1-click Copy; Join supports paste + inline error feedback; Ready ticks + Host Start.
- **Pause Behavior**: Non-blocking translucent local overlay + diegetic "Paused" icon above local avatar.
- **Teammate Cues**: Color+symbol badges, offscreen edge arrows, downed/revive markers, 1-button contextual ping.
- **Results & Rematch**: Core outcome + 3 comedic awards + 1-click Rematch keeping current room alive.
```

## Verification

Before finishing, verify every item below:

- [ ] **Screen flow & recovery**: Every screen has a clean entry, exit, cancel/back path, and error/disconnect return with zero soft-locks.
- [ ] **HUD restraint**: Persistent HUD stays within 3–5 clusters; secondary cues use world-space diegetic indicators or move to Pause.
- [ ] **Zero-dead-end focus**: Keyboard, mouse, and gamepad traverse every menu, restore focus after modals, and recover cleanly after mouse-to-gamepad switching.
- [ ] **Safe-zones & accessibility**: Layouts hold across 16:9, 16:10, 21:9, and 720p; contrast backplates, color+shape encoding, UI scaling, semantic remappable prompts, and `docs/game/polish.md` comfort toggles are covered.
- [ ] **Multiplayer UI** *(if multiplayer)*: Room-code lobby reaches gameplay in <60s with 1-click copy, Pause never freezes teammates, teammate status/offscreen/pings are unmistakable, and Results supports 1-click rematch without re-hosting.
- [ ] **Checklist audit**: Relevant sections of [./references/ui-checklists.md](./references/ui-checklists.md) have been verified against `docs/game/ui.md` (and any implemented UI).

## Edge Cases & Constraints

- **No pause griefing in multiplayer**: Never allow one client's Pause menu to stall shared physics, timers, or teammates' inputs; reserve full simulation pause strictly for single-player mode.
- **Graceful host/peer loss**: If the host disconnects or a join fails mid-transition, dismiss any stuck loading overlay immediately and return focus to a clear confirmation dialog.
- **Avoid premature UI polish**: Wire layout containers, anchors, and focus order cleanly with simple placeholder shapes before spending time on custom art or ornate animations.
- **Strict portability**: Keep guidance engine-agnostic unless directly adapting to the active engine in the user's workspace.
