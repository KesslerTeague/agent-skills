# Genre Game Feel Checklists

Quick, engine-agnostic polish checklists by feel archetype. Pick the primary archetype (or blend two, such as Top-Down/Shooter + Friend-Slop Co-op) and treat the numeric ranges as playtest starting points, not rigid laws.

---

## Starter Tuning Ranges (Cross-Genre Baseline)

| Parameter | Typical Starting Range | Notes |
| --- | --- | --- |
| Input buffer window | 80–150 ms | Covers jump, attack, interact, or dodge pressed just before ready. |
| Coyote time | 70–120 ms | Platformers/3D ledge drops; disable once player intentionally jumps. |
| Local hitstop (light / heavy) | 25–45 ms / 55–90 ms | Cosmetic/local only in multiplayer; never stall shared netcode tick. |
| Camera trauma decay | 1.5–3.5 trauma/sec | Apply shake proportional to `trauma^2` or `trauma^3` for snappy falloff. |
| Repeated SFX pitch jitter | ±5% to ±12% | Pair with ±1–2 dB volume jitter to eliminate machine-gun ear fatigue. |
| Hit flash duration | 50–100 ms | Crisp solid/rim highlight; respect reduced-flash comfort toggle. |
| Ragdoll recovery / grace | 0.6–1.5 s / 0.4–0.8 s | Long enough for the gag to land; brief grace stops infinite stun-lock. |

---

## 1. Action / Platformer

**Controls & Forgiveness**
- [ ] **Jump buffering** queues jump pressed just before touching ground.
- [ ] **Coyote time** grants a brief ledge-grace window when running off platforms.
- [ ] **Variable jump height** cuts upward velocity cleanly on early button release.
- [ ] **Apex feel**: slightly lower gravity or subtle horizontal control boost near jump peak makes mid-air adjustments feel heroic.
- [ ] **Fall gravity > rise gravity** (often 1.3x–1.8x) removes "moon physics" floatiness.
- [ ] **Corner correction / ledge nudge** gently slides the player around tiny ceiling or platform snags instead of dead-stopping.
- [ ] **Snappy turn-around**: higher deceleration/traction when reversing direction than when coasting to a stop.

**Action Phrasing & Feedback**
- [ ] **Clear melee/dash phrasing**: crisp wind-up -> active swing arc/trail -> local hitstop + directional knockback -> cancelable recovery.
- [ ] **Landing weight**: brief squash on touchdown, dust puff scaled by fall speed, distinct footstep/landing SFX by surface.
- [ ] **Damage readability**: brief invulnerability blink, directional knockback away from hazard, distinct hurt sound that cuts through music.
- [ ] **Camera look-ahead**: subtle smooth lead in movement/facing direction with deadzone so tiny jiggles don't yank the camera.

---

## 2. Top-Down / Shooter

**Controls & Aiming**
- [ ] **Zero-mud movement**: crisp acceleration/deceleration and clear sprint/dodge velocity transitions.
- [ ] **Aim clarity**: unmistakable reticle/laser/arc showing spread, charge state, or effective range.
- [ ] **Gamepad friendliness** (if supported): proper radial deadzone, subtle aim magnetism or bullet-width forgiveness.
- [ ] **Input buffering** on dashes, reloads, and semi-auto fire triggers so fast clicks never drop.

**Impact & Combat Feedback**
- [ ] **Immediate shot punch**: muzzle flash, brief weapon kickback, brass/particle cue, and subtle directional camera kick (not violent random jitter).
- [ ] **Projectile readability**: bright core + subtle trail so players track shots and enemy bullets instantly against busy floors.
- [ ] **Hit confirmation loop**: crisp hitmarker visual, target hit flash, knockback/stagger twitch, and pitch-escalating confirm SFX (distinct sound for armor, crit, and kill).
- [ ] **Diegetic ammo/heat/reload**: clip gauge near reticle or weapon, audible "low ammo" pitch shift on last rounds, snappy reload click on completion.
- [ ] **Readable danger**: clear enemy wind-up telegraph (flash/sound/ground indicator) before lethal attacks; directional damage indicator when hit.

---

## 3. Turn-Based / Tactical

**Responsiveness & Input Clarity**
- [ ] **Instant UI/grid feedback**: hover, cursor movement, and tile selection react on frame 1 with crisp micro-sounds (no sluggish tween blocking input).
- [ ] **Preview before commit**: hovering an action clearly previews range, AoE, hit chance, knockback destination, and lethal-damage icons.
- [ ] **Snappy undo/cancel**: right-click / back button cancels targeting cleanly with a distinct low-tone audio cue.
- [ ] **Pacing control**: offer snappy default animation speeds plus a fast-forward or hold-to-speed-up option for repeat encounters.

**Tactile Weight & Clarity**
- [ ] **Action cadence**: brief selection pop -> lunge/charge anticipation -> punchy impact (micro-hitstop, directional camera nudge, damage popup with crisp pop-in) -> clean settle.
- [ ] **Card / piece tactility** (if applicable): subtle tilt, lift shadow, magnetic snap into slots, and satisfying "slap/thud" SFX on play.
- [ ] **Stacking readability**: stagger simultaneous damage/status popups slightly in time or space so numbers never overlap into unreadable blobs.
- [ ] **Turn transition rhythm**: unmistakable banner/chime and brief beat separating player turn, enemy intent, and resolution without long unskippable dead air.

---

## 4. Friend-Slop Co-op / Physics-Comedy

**Readable Chaos (The "Across-the-Room" Test)**
- [ ] **Silhouette tells**: carrying heavy/awkward objects visibly bends posture, slows turns, or wobbles the prop so friends spot the struggle immediately.
- [ ] **Diegetic panic & status cues**: world-space tells (flickering flashlight, sweat/spark bursts, overheating smoke, frantic aim jitter, stamina wheeze) instead of hiding crucial comedy in tiny corner HUD bars.
- [ ] **Witnessable failure beats**: give traps, slips, dropped loot, and misfires a split-second telegraph (banana-peel skid, fuse hiss, creaking floorboard) so teammates turn just in time to watch it happen.
- [ ] **Spatialized & proximity audio**: clattering dropped gear, panicked footsteps, muffled distant screams/SFX, and brief comedic silence before a big boom.

**Expressive Low-Cost Character Polish**
- [ ] **Procedural look-at**: heads/eyes track aim direction, held objects, or nearby talking teammates—huge social expressiveness with almost zero animation authoring.
- [ ] **Cheap life signals**: movement head-bob, voice-amplitude jaw/head bounce (if voice chat exists), arm flail while airborne/ragdolled, and 2–4 instant emotes (point, wave, panic, dance).
- [ ] **Clumsy-on-purpose, responsive-on-input**: controls should feel immediately responsive even when the *physics outcome* is clumsy; players should laugh at the physics, never fight unresponsive buttons.

**Comedic Physics & Multiplayer Safety**
- [ ] **Tuned ragdoll timing**: clear stumble vs. full launch impulse thresholds, snappy stand-up animation, and brief post-recovery grace so players aren't endlessly stun-locked.
- [ ] **Strictly local / attenuated juice**: hitstop, heavy screen shake, hit vignettes, and FOV kicks stay local to the triggering player (or sharply distance-attenuated); never freeze or shake an unrelated teammate's camera.
- [ ] **Shared beats reserved for party moments**: whole-team camera/time cues trigger only on round end, team wipe, extraction launch, or boss defeat.
- [ ] **Latency-forgiving presentation**: play local grab/throw/shove anticipation and SFX immediately; interpolate authoritative corrections smoothly so minor lag reads as bouncy physical chaos instead of frozen controls.
- [ ] **Zero-friction reset feel**: snappy round-end scoreboard/highlights, funny death-recap or MVP gag if in scope, and fast one-button retry back into the chaos.
