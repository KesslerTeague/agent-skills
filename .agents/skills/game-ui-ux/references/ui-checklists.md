# Game UI & UX Audit Checklists

Compact, engine-agnostic checklists for auditing HUD clarity, input focus, responsive accessibility, and multiplayer friend-slop UI flows. Use alongside `docs/game/ui.md`.

---

## Starter UI Baselines

| Metric | Practical Starting Target | Notes |
| --- | --- | --- |
| Persistent HUD clusters | 3–5 max | Keep center screen clear for aim, movement, and sightlines. |
| Safe-zone inner margin | 3%–5% from screen edges | Prevents overscan clipping and keeps corner clusters balanced across 16:9–21:9. |
| Minimum legible body text | >= 18–22 px at 1080p | Must remain crisp when scaled down to 1280x720. |
| UI scale range | 85%–130% | Single global multiplier beats manual per-screen layouts. |
| Room code format | 4–6 uppercase chars | Omit ambiguous characters (`0/O`, `1/I/L`); support clipboard paste. |
| Lobby-to-play target | < 60 seconds | Host/Join + Copy Code + Ready + Start in minimal clicks. |
| Rematch friction | 1 click (or Ready vote) | Reuse existing lobby/session; never force re-entering room codes. |

---

## 1. HUD Clutter Audit

**Information Restraint**
- [ ] **3–5 cluster cap**: Persistent HUD shows only Tier 1 combat/survival/objective essentials; everything else is contextual, diegetic, or Pause-only.
- [ ] **Zero duplicate info**: Health, ammo, cooldown, or timer is not repeated in two places unless one is a subtle reticle/world-space echo.
- [ ] **Clear center sightline**: No static text banners, permanent control legends, or chat boxes overlap the character silhouette or aiming reticle.
- [ ] **Notification budget**: Toasts, kill/event feeds, and pickup popups auto-expire cleanly and cap visible rows (e.g., max 3–4 stacked items) so chaos never floods the screen.

**Diegetic & Contextual Discipline**
- [ ] **World-space first**: Interaction prompts, charge/reload progress, overheat, and carry encumbrance appear near the actor or prop instead of distant corner text.
- [ ] **Contextual visibility**: Situational bars (stamina, oxygen, boss health, revive progress) fade out smoothly when full or inactive.
- [ ] **Readable over busy backgrounds**: Critical numbers and icons use a subtle dark backplate, drop shadow, or crisp outline so they stay legible over bright explosions or dark corridors.

---

## 2. Keyboard, Mouse & Gamepad Focus Flow

**Initial Focus & Navigation**
- [ ] **Safe default focus**: Every screen and modal focuses a sensible primary button immediately on open—never `Quit`, `Kick`, or `Reset Save`.
- [ ] **Zero dead-ends**: Pressing Up/Down/Left/Right (D-pad, stick, arrow keys, or Tab/Shift+Tab) reaches every interactive control and wraps cleanly without getting trapped.
- [ ] **Distinct focus state**: Focused buttons have a high-contrast outline, arrow, or scale bump clearly distinguishable from hover and disabled states.
- [ ] **Disabled controls skipped**: Non-interactable buttons (e.g., `Start` while waiting on players) either stay cleanly focus-skipped or clearly explain why they are locked.

**Modals, Cancellation & Device Switching**
- [ ] **Consistent Confirm / Back**: Primary confirm (`Enter`/`Space`/`A`/`Cross`) and cancel (`Esc`/`B`/`Circle`) behave identically across Title, Lobby, Pause, Settings, and Results.
- [ ] **Modal focus restoration**: Closing Settings, Confirmation, or Error dialogs restores focus to the exact element that opened them.
- [ ] **Mouse-to-gamepad recovery**: Clicking empty background space and then pressing a keyboard/gamepad direction immediately snaps focus back to a valid control.
- [ ] **Input spam resilience**: Rapidly toggling Pause, double-clicking `Host`/`Join`, or mashing `Rematch` cannot spawn duplicate overlays or leave input locked.
- [ ] **Live prompt glyphs**: On-screen button prompts reflect the active device (keyboard/mouse vs. gamepad) and update automatically after remapping.

---

## 3. Safe-Zones, Scaling & Solo-Dev Accessibility

**Responsive Layout Resilience**
- [ ] **Aspect-ratio check**: Tested across 16:9, 16:10, and ultrawide (21:9) without overlapping widgets, stretched icons, or edge clipping.
- [ ] **720p readability test**: Every label, prompt, room code, and stat number remains readable at 1280x720 without squinting or overflowing its container.
- [ ] **Safe margins respected**: Corner HUD elements sit inside a consistent 3%–5% margin; full-screen vignettes/backdrops fill the viewport cleanly.
- [ ] **Dynamic text overflow**: Long player names, localized labels, or large numbers truncate (`...`) or shrink gracefully instead of breaking layouts.

**Practical Solo-Dev Accessibility**
- [ ] **Color-blind safety**: No gameplay state, team identity, or alert relies on color alone—pair color with distinct icons, shapes, patterns, or text labels.
- [ ] **High contrast**: Foreground text and active icons maintain strong contrast against both light and dark scenes.
- [ ] **UI scale toggle**: Global HUD/text scaling adjusts cleanly without clipping buttons off-screen.
- [ ] **Semantic input remapping**: Core actions can be rebound and on-screen prompts automatically display the updated key/button.
- [ ] **Comfort toggle sync (`docs/game/polish.md`)**: Settings exposes screen-shake intensity (0–100%), reduced flash/strobe, camera bob/FOV kick, and separate Master/SFX/Music/Voice volume sliders that apply immediately.

---

## 4. Friend-Slop Lobby, Teammate & Rematch UI

**<60-Second Room-Code Lobby**
- [ ] **1–2 click entry**: `Host` and `Join` sit right on the Title screen (no buried Multiplayer -> Region -> Profile sub-menus).
- [ ] **Unambiguous room code**: Large, easy-to-read code (no `O/0`, `I/1/L`), paired with a 1-click **Copy Code** button and crisp "Copied!" toast (plus optional hide/streamer toggle if desired).
- [ ] **Frictionless join & errors**: Join input accepts direct paste, auto-uppercases, strips whitespace, and shows plain-English errors (invalid code, room full, host closed, version mismatch) with 1-click retry.
- [ ] **Clear ready state**: Roster clearly shows host badge, connected players, Ready checkmarks, and a visible `Start` trigger (or short countdown) so nobody wonders why the game hasn't started.

**Non-Blocking Local Pause Overlay**
- [ ] **World keeps running**: Opening Pause in multiplayer never freezes teammates, physics, or round timers.
- [ ] **Compact & clear**: Translucent overlay keeps gameplay peripheral visibility and offers `Resume`, `Copy Room Code` (for late-joiners), `Settings`, `Unstuck/Respawn` (if supported), and `Leave Match` (with confirmation if host).
- [ ] **Diegetic AFK cue**: Teammates see a small "Paused / Menu" icon above a paused player's head so they know not to rely on them mid-chaos.

**Teammate Indicators, Pings & Status**
- [ ] **Distinct identity at a glance**: Short clamped nameplates + matching color-and-symbol badges make teammates unmistakable across the room.
- [ ] **Offscreen pointers**: Compact edge-of-screen arrows track offscreen teammates and urgent downed/objective alerts without cluttering center screen.
- [ ] **Unmistakable crisis states**: Downed, bleeding out, reviving, carrying heavy loot, or low-health states show clear world-space icons/rings readable mid-panic.
- [ ] **1-button world ping**: Contextual ping (`Look / Hazard / Help`) drops a short-lived visual + subtle audio marker so squads coordinate even when talking over each other.

**Comedic End-of-Round Awards & 1-Click Rematch**
- [ ] **Punchy Results screen**: Shows win/loss outcome, compact key stats, and 2–4 lighthearted awards (e.g., "Most Ragdolls", "Friendly-Fire Menace", "Carried Hard", "Disaster Magnet") that spark laughs in 5–10 seconds.
- [ ] **1-click Rematch**: `Rematch / Play Again` (or quick Ready-Next vote) launches the next round inside the same room without disconnecting or re-sharing codes.
- [ ] **Clean Lobby/Exit options**: Secondary `Back to Lobby` (to swap map/modifiers or wait for a friend) and `Leave` buttons sit cleanly beside `Rematch` with safe default focus on `Rematch`.
