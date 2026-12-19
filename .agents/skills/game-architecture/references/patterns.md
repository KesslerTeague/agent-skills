# Game Architecture Patterns & Decision Reference

Engine-agnostic patterns and tradeoff tables for solo developers building single-player games and multiplayer "friend-slop" co-op/party games.

---

## 1. State Machines

### High-Level Game Flow FSM
Keep top-level lifecycle states flat, explicit, and mutually exclusive. Every transition must run `onExit(prev)` before `onEnter(next)`.

```text
Solo:        Boot -> Menu -> Playing <-> Paused -> Results -> Playing | Menu
Multiplayer: Boot -> Menu -> Lobby -> Loading -> Playing -> Results -> Lobby
```

**Transition discipline:**
- **Single transition gateway**: Route all changes through one `transitionTo(nextState, payload)` method that rejects invalid transitions (e.g., `Menu -> Results`).
- **Deterministic cleanup**: `Playing.onExit` must cancel active timers, detach round-scoped event listeners, clear transient entities/projectiles, and release held physics constraints.
- **Multiplayer pause**: Never freeze the simulation clock in online play. Treat "Pause" as a local UI overlay state while the `Playing` state keeps ticking underneath.

### Entity / Character State Machines
- **Flat FSM (default)**: One enum (`Idle`, `Move`, `Jump`, `Carry`, `Ragdoll`, `Downed`) plus per-state `enter / fixedUpdate / exit`. Ideal for 90% of solo games.
- **Orthogonal sub-states (when states multiply)**: If combinations explode (e.g., `Walking + HoldingItem + Speaking` vs. `Jumping + HoldingItem`), split into 2–3 small independent sub-machines (`LocomotionState`, `HandsState`, `StatusState`) instead of building a sprawling nested state tree.

---

## 2. Event Bus (Signals) vs. Direct References

Using an event bus for *everything* creates unreadable spaghetti; using direct references for *everything* tangles simulation with UI and audio. Split cleanly by coupling direction:

| Interaction Type | Preferred Mechanism | Examples |
| :--- | :--- | :--- |
| Tight per-frame simulation logic | **Direct reference / interface** | Player movement querying terrain collision, inventory checking item weight, combat resolving damage math |
| Simulation -> Presentation / UI / Audio | **Typed Event Bus / Signals** | `OnPlayerDamaged`, `OnItemDropped`, `OnRagdollLaunched`, `OnRoundEnded`, `OnScoreChanged` |
| Cross-subsystem one-off triggers | **Typed Event Bus / Signals** | Door unlocked by pressure plate, quota reached triggering extraction alarm |
| Continuous HUD values (HP, timer, speed) | **Read-only state snapshot / polling** | HUD reads current `matchState.timeRemaining` or player `stamina` each UI frame instead of firing 60 events/sec |

**Event bus rules for solo sanity:**
1. **No return values from events**: Events announce *what already happened* (past tense: `ItemPickedUp`), never request decisions.
2. **Scoped lifetimes**: Distinguish *App-scoped* listeners (audio mixer, network transport) from *Round-scoped* listeners (auto-cleared on `Playing.onExit`).
3. **Avoid event chains deeper than 2 hops**: If `A` emits `X` which emits `Y` which mutates `A`, replace the chain with an explicit coordinator function.

---

## 3. Composition vs. Inheritance vs. ECS (Solo Dev Tradeoffs)

| Approach | How It Works | Best For | Avoid When |
| :--- | :--- | :--- | :--- |
| **Deep Inheritance** (`Entity -> Actor -> PhysicsActor -> Enemy -> FlyingEnemy`) | Shared behavior via multi-level base classes | Almost never beyond 1–2 shallow levels | Items/characters mix traits (e.g., a carryable explosive enemy) — leads to diamond problems and bloated base classes |
| **Shallow Composition (Default)** | Small focused components/traits (`Health`, `Grabbable`, `CarrySlot`, `Ragdollable`) attached to an entity or plain struct | **Most solo single-player & friend-slop games** (platformers, co-op chaos, top-down action, party games) | Thousands of identical tiny entities causing per-object overhead |
| **Data-Oriented ECS** | Pure data components in contiguous arrays iterated by stateless systems | Bullet-hell, horde survivors, boids, large factory/city sims (1,000+ active entities) | Small-cast games (<200 active entities) where ECS boilerplate slows down quirky one-off friend-slop mechanics |

**Practical rule**: Start with **shallow composition** (or your engine's native node/component composition) plus plain data config structs. Refactor a single hot subsystem (e.g., particles or enemy swarm) into a data-oriented array only if profiling actually shows a bottleneck.

---

## 4. Data-Driven Configs & Versioned Save Schema

### Config Separation
Keep tuning values in external data files loaded at startup (and optionally hot-reloaded in dev) rather than hardcoded inside behavior scripts:
- `config/player.json` (move speed, jump force, coyote time, carry slowdown)
- `config/items.json` (mass, value, durability, throw impulse, break threshold)
- `config/rounds.json` (round duration, quota scaling, hazard spawn weights)

### Lightweight Versioned Save Pattern
```json
{
  "schemaVersion": 2,
  "settings": { "masterVolume": 0.8, "screenShakeScale": 1.0 },
  "profile": { "displayName": "Alex", "hatId": "cone_orange" },
  "progression": { "unlockedLevels": ["level_1", "level_2"], "bestScore": 4200 }
}
```

**Migration discipline:**
- On load, compare `data.schemaVersion` against `CURRENT_SCHEMA_VERSION`.
- Run small pure migration functions sequentially (`v1 -> v2 -> v3`) before validating defaults.
- If JSON parsing fails or version is newer than supported, back up the file and fall back to fresh defaults—never crash on boot.

---

## 5. Multiplayer Topology Cheat Sheet (Solo Dev)

| Topology | How It Works | Pick When | Avoid When |
| :--- | :--- | :--- | :--- |
| **Local Couch Co-op** | Single machine, multi-slot input map, shared/split camera | Same-room party games or Remote Play Together | Players primarily expect online room codes |
| **Host-Authoritative Listen-Server (Default)** | One player's game runs the authoritative sim; friends connect via P2P/NAT punch or a thin stateless relay (WebSocket/WebRTC/platform lobby) | **Almost all solo friend-slop games** (2–8 players, 5–30 min sessions, trusted friend groups) | Competitive ranked PvP where host advantage or cheating breaks the game |
| **Dedicated Authoritative Server** | Headless server process hosted in the cloud | Persistent worlds, 16+ players, or competitive public matchmaking | Solo-dev fun projects (high ops cost, deployment overhead, slower iteration) |

**Relay tip for browser/indie games**: A tiny stateless relay server (forwarding room-code messages between a designated host client and peers) solves NAT/firewall pain while keeping 100% of game logic inside the client codebase—one language, one build, zero server-side physics deployment.

---

## 6. Friend-Slop Authority & Sync Decision Table

In friend-slop games, **shared comedic clarity beats esports anti-cheat**. Everyone needs to agree on *who dropped the priceless vase* and *who got launched off the cliff*, even if minor cosmetic limbs settle differently by a few centimeters.

| System / Data | Authority | Sync Rate / Trigger | Client Handling | Friend-Slop Tradeoff Note |
| :--- | :--- | :--- | :--- | :--- |
| **Lobby, Room Code & Ready State** | Host | Reliable on-change | Render lobby UI immediately; disable Start until host confirms | Keep lobby state tiny so full-state resync on join is trivial |
| **Round Timer, Quota, Score & Win/Loss** | Host | Reliable on-change + 1 Hz timer sync | Local countdown between ticks; snap to host on phase change | Single source of truth prevents split endings |
| **Local Player Movement** | Client-predicted, Host-validated | Client sends input/pose 20–30 Hz; Host broadcasts 15–20 Hz | Move immediately on local input; smoothly blend toward host correction if drift exceeds threshold | Generous error tolerance avoids rubber-banding during harmless physics bumps |
| **Remote Player Movement** | Host | Unreliable snapshots 15–20 Hz | Interpolate ~50–100 ms behind latest snapshot | Smooth motion matters more than raw sub-frame freshness |
| **Look Direction, Head-Bob & Emotes** | Owning Client (relayed by Host) | 10–15 Hz (look) / Reliable event (emote) | Blend head/arm pose locally | Low bandwidth, huge comedic readability ("why is Sam staring at the floor?") |
| **Grabs, Carry & Item Ownership** | Host | Reliable RPC (`RequestGrab` -> `GrantGrab` / `DenyGrab`) | Play brief anticipation anim locally; snap/attach on host confirm (or optimistic attach with clean rollback) | Prevents item duplication and tug-of-war desyncs |
| **Shared Physics Props / Throwables** | Host | 10–20 Hz root transform + velocity while awake; stop syncing when sleeping | Disable local dynamic collision authority or interpolate toward host transform | Sleep-culling saves 80%+ bandwidth in clutter-heavy rooms |
| **Ragdoll / Knockback / Flop Comedy** | Host triggers + root/pelvis anchor | Reliable event (`StartRagdoll(impulse)`) + 10 Hz pelvis/root position | Run local ragdoll limbs driven loosely toward host root position | Everyone sees the same launch arc and landing spot without streaming 15+ bones |
| **Enemies, Hazards & Traps** | Host | Reliable state transitions + 10–15 Hz transform | Play telegraphed wind-up animation on reliable trigger; interpolate path | Telegraphs must fire reliably so dodging feels fair to non-hosts |
| **Particles, Decals, Camera Shake & UI SFX** | Local / Cosmetic-only | Driven by synced gameplay events (never raw particle coords) | Trigger locally based on event + distance to local player | Never send per-particle network traffic; keep hitstop/shake localized so one player doesn't disorient teammates |

### Quick Disconnect & Recovery Defaults
- **Non-host drops**: Host immediately runs `ForceDropHeldItems(playerId)` -> removes player entity -> adjusts scaling/alive-count check so extraction or last-player-standing triggers normally.
- **Late-joiner enters mid-round**: Host sends current Lobby + Match snapshot and places joiner in **Spectator mode** (watching living teammates' hilarious chaos) until the next round starts.
- **Host leaves**: Clients receive `HostDisconnected` (or timeout after ~5–8 s), show a clear toast ("Host left the session"), clean up `Playing` state, and return cleanly to `Menu`. Skip host migration in v1.
