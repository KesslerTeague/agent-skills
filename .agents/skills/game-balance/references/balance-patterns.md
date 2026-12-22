# Game Balance Patterns Reference

Concise mathematical building blocks for solo and multiplayer "friend-slop" game balance. Always test candidate parameters with `../scripts/balance_sim.py` before locking values into `docs/game/balance.md`.

---

## 1. Curve Shapes & When to Use Them

Let `x` be the level, round, or upgrade rank (`x >= 1`, `n = x - 1`).

| Curve | Formula | Feel & Best Use | Common Trap & Fix |
| --- | --- | --- | --- |
| **Linear** | `base + rate * n` | Predictable, readable steps; good for slot unlocks, small flat bonuses, simple round timers. | Feels flat late-game if player power grows multiplicatively. Pair with linear player power or switch to polynomial. |
| **Polynomial** | `base + rate * (n ^ power)` | Classic RPG/roguelite XP, upgrade costs, and quota ramps (`power` between `1.3` and `2.0`). | `power > 2.2` creates sudden grind walls. Check `Δ` and `%Δ` across the target max level. |
| **Exponential** | `base * (rate ^ n)` | Endless modes, idle/incremental games, escalating survival waves (`rate` `1.08–1.25`). | Outpaces linear player damage quickly, creating unkillable sponges. Pair with matching exponential faucets or add a hard cap. |
| **Logarithmic** | `base + rate * ln(1 + scale * x)` | Strong early gains that naturally taper off (crit bonus, movement bonuses, loot luck). | Can feel unrewarding at high ranks; combine with milestone unlocks at fixed ranks. |
| **Hyperbolic (Diminishing Returns)** | `cap * x / (x + k)` | Armor mitigation, cooldown reduction, dodge/resist caps; never hits 100% immunity (`x = k` reaches `50%` of `cap`). | Players misread raw stat points if UI hides effective value; surface final percentage clearly. |

---

## 2. Combat Formulas & TTK Breakpoints

Always design **backwards from hits-to-kill and target TTK** rather than picking arbitrary HP numbers.

### Target Breakpoint Ranges (Starting Defaults)

| Enemy / Target Tier | Target Hits-to-Kill | Target TTK (Action) | Design Role |
| --- | --- | --- | --- |
| **Swarm / Fodder** | 1–3 hits | 0.4–1.5 s | Power fantasy, crowd pressure, fast resource drops |
| **Standard** | 3–5 hits | 1.5–3.5 s | Core combat rhythm; lets mechanics/telegraphs breathe |
| **Elite / Bruiser** | 6–12 hits | 4.0–9.0 s | Forces positioning, cooldown use, or teammate coordination |
| **Boss / Setpiece** | 25–60+ hits | 45–150 s | Phase-paced; split into 2–3 readable health thresholds |

### Armor & Damage Mitigation

- **Hyperbolic (recommended default)**:
  - `damage_taken = raw_damage * k / (k + armor)`
  - Effective HP: `EHP = HP * (1 + armor / k)` — **strictly linear** in armor! Every `+k` armor adds `+100%` of base HP as EHP, preventing invincible stacking while keeping each point equally valuable.
- **Flat reduction (use sparingly)**:
  - `damage_taken = max(min_damage, raw_damage - armor)`
  - Good for deliberate "heavy vs. light weapon" checks, but breaks rapid low-damage weapons (turning them into `min_damage` chip hits) while barely scratching heavy burst hits.

### Crit & Variance Discipline

- Expected hit damage: `E[dmg] = base_dmg * hit_chance * (1 + crit_chance * (crit_mult - 1))`
- Keep **TTK coefficient of variation (`CV = std / mean`)** under `~0.25` for standard encounters unless extreme swinginess is a core comedy pillar.
- **One-shot protection**: Avoid enemy crits that delete a player from 100% HP unexpectedly. Either disable enemy crits, cap burst damage per hit, or leave a brief survival threshold (e.g., survive lethal spike at `1 HP` if above `70%` HP).

---

## 3. Economy Sinks & Faucets

Track every currency/resource loop as `Net_Round = Faucets - Mandatory_Sinks - Optional_Sinks`.

| Component | Examples | Balancing Rule |
| --- | --- | --- |
| **Faucets (Inflows)** | Round completion payout, sold loot, bounties, base stipend | Scale slightly slower than late-game luxury costs so choices stay meaningful. |
| **Mandatory Sinks** | Quotas, rent/upkeep, ammo/fuel taxes, mandatory repairs | Must stay **strictly below** average faucet (`60–80%`) on a normal win, with a recovery floor on failure. |
| **Optional Sinks** | Permanent upgrades, gadgets, cosmetics, rerolls, risky revives | Absorb surplus cash to prevent inflation; price key toys at `1–3 rounds` of net surplus. |

### Failure Modes & Fixes

- **Runaway Inflation**: Balance grows unchecked and prices stop mattering.
  - *Fix*: Add repeatable high-value sinks (consumable gadgets, shop rerolls, risky gamble modifiers, or scaling upkeep).
- **Bankruptcy / Soft-Lock Spiral**: One bad round drains currency so the player cannot afford basic tools to earn currency back.
  - *Fix*: Enforce a **recovery floor**—free basic starter kit every round, a guaranteed minimum base payout, or automatic debt wipe after a failed quota.
- **Starvation / Grind Wall**: Mandatory sinks eat `>95%` of income, leaving zero room for fun upgrades.
  - *Fix*: Cap mandatory upkeep growth below faucet growth or award flat bonus payouts on milestones.

---

## 4. RNG & Loot Fairness Patterns

Pure uniform RNG produces long cold streaks that *feel* rigged even when mathematically unbiased (at `p = 0.10`, ~12% of players go 20+ tries without a single hit).

| Pattern | Mechanism | Best Use |
| --- | --- | --- |
| **Weighted Table** | Assign integer weights (`w_i`); probability = `w_i / sum(w)`. | Loot tables, enemy spawn pools, shop rolls—easy to edit without re-normalizing manually. |
| **Hard Pity Cap** | Guarantee success on attempt `N` after `N - 1` consecutive misses; reset counter on hit. | Rare drops, gacha/chest rewards, critical objectives. Verify effective rate via `balance_sim.py rng`. |
| **Pseudo-Random Distribution (PRD)** | Start at `c`; each miss increases hit chance to `min(1, k * c)`; reset `k = 1` on hit. | Crit procs, dodge/block, status triggers—smooths clusters and droughts smoothly. |
| **Shuffle Bag (Deck)** | Put `k` hits and `M - k` misses in a list, shuffle, draw without replacement, reshuffle when empty. | Hazard/modifier selection, boss attack variety, party minigame rotation—eliminates frustrating back-to-back repeats. |

---

## 5. Friend-Slop Multiplayer Scaling (1–4+ Players)

Naive linear scaling (`value * N`) breaks multiplayer pacing:
- **1–2 players** have high vulnerability (1 downed player = 50–100% of team power lost) and fixed map traversal time.
- **4+ players** bring higher peak throughput *and* higher chaos, friendly-fire collisions, and voice-chat distractions.

### Sub-Linear Scaling Formula

```text
scaled_value(N) = base_1p * (1 + alpha * (N - 1)^beta)
```

Recommended starting multipliers (normalize around `1P` or `2P` baseline, then test with `balance_sim.py curve --type players`):

| System | Suggested `alpha` (`beta = 0.85–1.0`) | 1P | 2P | 3P | 4P | Why |
| --- | --- | --- | --- | --- | --- | --- |
| **Quota / Score Target** | `0.60–0.75` (`beta = 0.90`) | 1.00x | 1.65x | 2.21x | 2.75x | Rewards teamwork without punishing 2P squads for travel time. |
| **Enemy / Boss HP** | `0.45–0.65` (`beta = 0.90`) | 1.00x | 1.50x | 1.93x | 2.34x | Prevents bullet-sponge drag if 1–2 friends are downed. |
| **Spawn Pressure / Count** | `0.35–0.55` (`beta = 0.85`) | 1.00x | 1.45x | 1.81x | 2.15x | Keeps arenas visually readable instead of turning into unreadable mobs. |
| **Revive / Hazard Timers** | Fixed or slight grace for 1–2P | +15% grace | 1.00x | 1.00x | 0.95x | Small squads need enough travel time to rescue a downed teammate. |

*(For solo test/fallback mode inside a co-op-first game, set solo multiplier to `0.65x–0.75x` of the 2P baseline and disable mandatory 2-button switches.)*

### Anti-Snowball, Anti-Debt-Spiral & Anti-Grief Guardrails

1. **Anti-Debt-Spiral Floor**: Never let a catastrophic team wipe leave the squad broke and gearless. Always respawn free baseline tools, grant a minimum recovery stipend, or reset debt cleanly on campaign/quota restart.
2. **Anti-Snowball Comeback Valve**:
   - *Co-op*: After a narrow fail or wipe, slightly boost bonus-loot spawns or reduce early hazard aggression on the next round so the lobby rallies instead of quitting.
   - *Competitive / Party*: Use bounded catch-up items or trailing-player bonuses that create hilarious photo-finishes without making the first 80% of the round meaningless.
3. **Anti-Grief Boundaries**:
   - **Shared Wallet Protection**: Split payouts into a personal pocket + shared ship/team fund, or require quick ready/confirm on expensive shared purchases so one impulsive friend doesn't bankrupt the squad accidentally.
   - **Friendly-Fire & Physics Cap**: Scale friendly-fire damage down (`15–35%` of normal) while keeping full comedic knockback; add `1.0–2.0s` post-recovery knockdown immunity so repeated shoves cannot permanently stun-lock a teammate.
   - **Critical Item Safety**: If a key objective item falls into a pit or gets destroyed by chaos, respawn it at a nearby anchor with a comedic penalty rather than soft-locking the round.
