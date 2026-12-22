---
name: game-balance
description: >-
  Designs, tunes, and verifies numerical game systems—combat formulas, TTK
  breakpoints, progression and difficulty curves, economy sinks and faucets,
  RNG/loot fairness, and multiplayer player-count scaling (1–4+ players)—for
  solo and friend-slop games, recording verified specs in docs/game/balance.md.
  Use when balancing damage, HP, XP, drop rates, quotas, or scaling across
  party sizes, or fixing snowballing, inflation, or soft-lock spirals. Do not
  use for initial concepting (use game-design), code or network architecture
  (use game-architecture), tactile feel or juice (use game-feel), or spatial
  layout and encounter geometry (use game-level-design).
metadata:
  version: "1.0"
---

# Game Balance & Economy Math

Design and mathematically verify combat, progression, economy, RNG, and multiplayer player-count scaling so numbers feel fair, punchy, and exploit-free instead of eyeballed. Built for solo developers making both **single-player** games and chaotic **multiplayer "friend-slop"** co-op/party games.

## When to Use (and When Not to Use)

- **Use this skill** when setting or tuning HP, damage, TTK, armor, XP/difficulty curves, shop prices, resource faucets/sinks, loot/RNG odds, or 1–4+ player scaling—or when diagnosing runaway inflation, spongy enemies, snowballing, or debt soft-locks.
- **Do not use this skill** for initial concepting and v1 scope (`game-design`), software/netcode architecture (`game-architecture`), input feel and audiovisual juice (`game-feel`), or spatial geometry and encounter pacing (`game-level-design`).

## Inputs & Supporting Files

1. Read `docs/game/brief.md` if present to extract **Mode** (solo vs. multiplayer friend-slop), **Player Count**, **Target Round/Run Length**, **Player Verbs**, and **Design Pillars**.
2. Read `docs/game/architecture.md` if present to respect the project's **data-driven config format** and **multiplayer authority boundaries**.
3. Read `docs/game/balance.md` if present so you refine existing formulas rather than silently overriding prior decisions.
4. Consult [./references/balance-patterns.md](./references/balance-patterns.md) for curve formulas, mitigation math, RNG fairness patterns, and multiplayer scaling rules.
5. Run [./scripts/balance_sim.py](./scripts/balance_sim.py) with Python 3 to verify all curves, TTK distributions, economy loops, and RNG odds before finalizing `docs/game/balance.md`.

## Procedure

### 1. Anchor on Player-Facing Metrics First

Before choosing raw numbers, lock down 3–5 concrete experience targets derived from `docs/game/brief.md`:

- **Combat / Action pacing**: Target **hits-to-kill** and **TTK** (seconds) per enemy tier (e.g., fodder 2–3 hits / ~1.0s; elite 6–8 hits / ~4s).
- **Session / Progression pacing**: Expected rounds or minutes to earn key upgrades, hit max power, or clear a run.
- **Failure & Recovery budget**: How much a mistake or wipe costs without turning into an unrecoverable stall.
- **Player-count range** *(if multiplayer)*: Exact supported range (e.g., 1–4 players) and baseline squad size (usually 2 or 4).

### 2. Design Combat & Breakpoint Formulas

Work backwards from **hits-to-kill** and **target TTK** rather than inventing arbitrary HP pools:

- Set baseline weapon/ability DPS and derive enemy HP directly from `target_hits * avg_hit_damage` so breakpoints stay intentional across upgrades.
- Pick mitigation math from [./references/balance-patterns.md](./references/balance-patterns.md) (prefer hyperbolic `dmg * k / (k + armor)` over flat subtraction whenever fast, low-damage attacks exist).
- Bound RNG burst variance (crit multipliers, damage spread, enemy crits) so lucky spikes never unfairly one-shot players at full health.

### 3. Shape Progression, Difficulty & Economy Loops

- **Curves**: Choose the simplest curve that matches the desired feel—`linear` for predictable steps, `poly` for escalating XP/costs, `exp` only when paired with matching exponential faucets or hard caps, and `log`/hyperbolic for diminishing returns and soft caps.
- **Faucets vs. Sinks**: List every currency/resource **faucet** (round payouts, loot, stipends) and **sink** (quotas, upkeep, consumables, revives, upgrades). Verify net surplus per round matches intended upgrade cadence without runaway hoarding or forced bankruptcy.
- **Floor & Ceiling Guards**: Always pair mandatory costs with a recovery floor (free starter gear, base stipend, or quota reset on wipe) so players cannot soft-lock.

### 4. Make RNG & Loot Feel Fair

- Express drop tables with explicit integer weights and verify normalized percentages.
- For rare drops, crits, or hazard rolls that noticeably affect run quality, add **pity caps**, **pseudo-random distribution (PRD)**, or **shuffle-bag** draws (see [./references/balance-patterns.md](./references/balance-patterns.md)) so cold streaks never brick a session and repeated hazards never spam back-to-back.

### 5. Scale for Multiplayer "Friend-Slop" (1–4+ Players)

Skip this step for strictly single-player games. For co-op, party, and physics-comedy games, treat player count as a first-class balance variable:

- **Avoid naive linear `N * base` scaling**: Small squads (1–2P) suffer harsher downtime when one player falls, while larger squads (4P+) introduce coordination chaos and comedic distractions. Scale **quotas**, **enemy HP**, and **spawn pressure** sub-linearly or piecewise across `1..N` players (see [./references/balance-patterns.md](./references/balance-patterns.md)).
- **Protect 2-player vs. 4-player feel**: Check both extremes—ensure 2P is never an exhausting slog and 4P is never a zero-tension stomp.
- **Install anti-snowball & anti-grief guardrails**:
  - **No debt-spiral soft-locks**: Guarantee baseline tools or emergency stipends after a disastrous wipe so friends can jump straight back into the next round.
  - **Comeback / rubber-band valves**: Mild catch-up loot or tension relief after tough losses without invalidating skilled play.
  - **Anti-grief boundaries**: Protect shared wallets from accidental drain (personal stipends or confirmation on big purchases), cap friendly-fire damage/stun with brief knockdown immunity, and auto-return or respawn mission-critical items dropped into voids.

### 6. Verify Math with `./scripts/balance_sim.py`

Never finalize numbers by gut feel. Run [./scripts/balance_sim.py](./scripts/balance_sim.py) (from this skill's folder or by full path) with Python 3 to test every core system and adjust until simulated results match your anchor targets:

```bash
python ./scripts/balance_sim.py --help
python ./scripts/balance_sim.py curve --type poly --base 100 --rate 50 --power 1.5 --start 1 --end 10
python ./scripts/balance_sim.py curve --type players --base 200 --rate 0.65 --power 0.9 --start 1 --end 4
python ./scripts/balance_sim.py combat --hp 120 --damage 25 --interval 0.5 --crit-chance 0.15 --crit-mult 2.0 --armor 25 --trials 2000
python ./scripts/balance_sim.py economy --rounds 12 --start-balance 100 --faucet 120 --faucet-growth 1.1 --sink 90 --sink-growth 1.12 --optional-sink 40
python ./scripts/balance_sim.py rng --prob 0.1 --pity 15 --trials 5000
```

Record the key verified metrics (mean/p95 TTK, step deltas, multi-round net flow, bankruptcy rate, effective drop rate) in `docs/game/balance.md`.

### 7. Write `docs/game/balance.md` & Externalize Constants

Create or update `docs/game/balance.md` using the compact structure below, and mirror final constants in the project's data/config files rather than scattering magic numbers in code.

```markdown
# Game Balance Specification

- **Mode**: Solo | Multiplayer Friend-Slop (1–4 players)
- **Anchor Metrics**: Target TTK, run/round length, upgrades per run, wipe recovery budget
- **Config Source of Truth**: e.g., `data/balance.json`

## Combat & Breakpoints
| Tier | HP | Armor | Target Hits | Sim Mean TTK | Sim p95 TTK | Notes |
| --- | --- | --- | --- | --- | --- | --- |

## Progression & Difficulty Curves
- **Formulas**: Exact equations and caps
- **Verified Table**: Key checkpoints (`Lvl 1, 5, 10...` or `Round 1..N`) with deltas

## Economy (Faucets vs. Sinks)
- **Faucets**: Source, base rate, growth
- **Sinks**: Mandatory upkeep/quotas vs. optional upgrades
- **Simulation Check**: Net flow, bankruptcy rate (0% target), inflation status, recovery floor

## Loot & RNG Fairness
- **Drop / Event Weights**: Normalized odds + bad-luck protection (pity / PRD / shuffle bag)

## Multiplayer Scaling & Guardrails *(omit if solo)*
| Players | Quota Scale | Enemy HP Scale | Spawn Pressure | Per-Player Share |
| --- | --- | --- | --- | --- |
- **Anti-Snowball / Anti-Debt-Spiral**: Exact recovery floor and comeback rules
- **Anti-Grief Guards**: Shared-wallet, friendly-fire, and key-item safeguards
```

## Verification

Before replying to the user, verify every item:

- [ ] **Simulation-backed**: Every core curve, combat matchup, economy loop, and RNG pity rule was tested with `./scripts/balance_sim.py` (exit code 0) and results match anchor metrics.
- [ ] **Intentional breakpoints**: Combat HP/damage values map to clear hits-to-kill and bounded TTK variance (no accidental one-shots or spongy stalemates).
- [ ] **Economy safety**: Faucets vs. sinks show neither runaway inflation nor bankruptcy/soft-lock over the target session length.
- [ ] **RNG fairness**: High-impact random mechanics include explicit weights and bad-luck/streak protection.
- [ ] **Multiplayer scaling** *(if multiplayer)*: Scaling is explicitly verified across `1..N` players (checking both 2P slog and 4P stomp) with concrete anti-snowball, anti-debt-spiral, and anti-grief guardrails.
- [ ] **Single source of truth**: `docs/game/balance.md` is updated, concise, and aligned with `docs/game/brief.md` and `docs/game/architecture.md` (no hardcoded magic literals left behind if code/configs were edited).

## Edge Cases & Constraints

- **Avoid spreadsheet bloat**: Solo games rarely need 40-stat RPG formulas. Prefer 2–4 legible levers (`HP`, `Damage`, `Cooldown`, `Cost`) over sprawling matrices you cannot playtest.
- **No untested exponentials**: Exponential growth diverges fast—always inspect the final-round delta via `balance_sim.py curve` and cap or damp runaway terms.
- **Playtest beats theory**: Math eliminates broken baselines, but fun still depends on feel. Flag any high-leverage numbers that require live playtest tuning in `docs/game/balance.md`.
- **Stay engine- and tool-agnostic**: Keep formulas and tables portable; defer engine-specific config assets (e.g., Godot `Resource`, Unity `ScriptableObject`) to engine adapter skills.
