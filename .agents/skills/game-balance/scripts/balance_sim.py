#!/usr/bin/env python3
"""Game Balance Simulator CLI (Python 3 standard library only).

Verifies progression/difficulty/player-count curves, Monte Carlo combat TTK &
win rates, multi-round economy faucet/sink loops, and RNG pity/PRD fairness.
"""

import argparse
import json
import math
import random
import statistics
import sys


def percentile(sorted_values, pct):
    """Return linear-interpolated percentile (0-100) from a non-empty sorted list."""
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return float(sorted_values[0])
    pos = (len(sorted_values) - 1) * (pct / 100.0)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return float(sorted_values[lo])
    frac = pos - lo
    return sorted_values[lo] + (sorted_values[hi] - sorted_values[lo]) * frac


def format_table(headers, rows):
    """Render a clean, aligned Markdown table."""
    widths = [len(h) for h in headers]
    str_rows = []
    for row in rows:
        srow = [str(cell) for cell in row]
        str_rows.append(srow)
        for i, cell in enumerate(srow):
            widths[i] = max(widths[i], len(cell))
    lines = [
        "| " + " | ".join(headers[i].ljust(widths[i]) for i in range(len(headers))) + " |",
        "| " + " | ".join("-" * widths[i] for i in range(len(headers))) + " |",
    ]
    for srow in str_rows:
        lines.append(
            "| " + " | ".join(srow[i].rjust(widths[i]) if i > 0 else srow[i].ljust(widths[i]) for i in range(len(headers))) + " |"
        )
    return "\n".join(lines)


def eval_curve(curve_type, x, base, rate, power, k, scale, cap):
    """Evaluate a balance curve at point x (1-indexed)."""
    n = x - 1
    if curve_type == "linear":
        val = base + rate * n
    elif curve_type == "poly":
        val = base + rate * (max(0.0, float(n)) ** power)
    elif curve_type == "exp":
        val = base * (rate ** n)
    elif curve_type == "log":
        val = base + rate * math.log(1.0 + scale * max(0.0, float(x)))
    elif curve_type == "hyperbolic":
        val = base * (float(x) / (float(x) + k)) if (x + k) > 0 else 0.0
    elif curve_type == "players":
        val = base * (1.0 + rate * (max(0.0, float(n)) ** power))
    else:
        raise ValueError(f"Unsupported curve type: {curve_type}")

    if cap is not None:
        val = min(val, cap)
    return val


def cmd_curve(args):
    if args.start < 1 or args.end < args.start or args.step < 1:
        sys.exit("Error: require --start >= 1, --end >= --start, and --step >= 1.")

    # Type-aware defaults for rate when omitted
    default_rates = {
        "linear": 25.0,
        "poly": 25.0,
        "exp": 1.15,
        "log": 50.0,
        "hyperbolic": 1.0,
        "players": 0.65,
    }
    rate = default_rates[args.type] if args.rate is None else args.rate
    power = args.power
    if args.type == "players" and power is None:
        power = 0.9
    elif power is None:
        power = 1.5

    if args.type == "exp" and rate <= 0:
        sys.exit("Error: --rate must be > 0 for exponential curves.")
    if args.type == "hyperbolic" and args.k <= 0:
        sys.exit("Error: --k must be > 0 for hyperbolic curves.")

    formula_desc = {
        "linear": f"base({args.base}) + rate({rate}) * (x - 1)",
        "poly": f"base({args.base}) + rate({rate}) * (x - 1)^{power}",
        "exp": f"base({args.base}) * rate({rate})^(x - 1)",
        "log": f"base({args.base}) + rate({rate}) * ln(1 + {args.scale} * x)",
        "hyperbolic": f"base({args.base}) * x / (x + {args.k})",
        "players": f"base({args.base}) * (1 + alpha({rate}) * (N - 1)^{power})",
    }[args.type]
    if args.cap is not None:
        formula_desc += f" [cap={args.cap}]"

    points = []
    prev = None
    cumul = 0.0
    for x in range(args.start, args.end + 1, args.step):
        val = eval_curve(args.type, x, args.base, rate, power, args.k, args.scale, args.cap)
        delta = 0.0 if prev is None else val - prev
        pct_delta = 0.0 if (prev is None or prev == 0) else (delta / prev) * 100.0
        cumul += val
        per_unit = val / float(x)
        points.append(
            {
                "x": x,
                "value": round(val, args.round),
                "delta": round(delta, args.round),
                "pct_delta": round(pct_delta, 1),
                "cumulative": round(cumul, args.round),
                "per_unit": round(per_unit, args.round),
            }
        )
        prev = val

    if args.json:
        print(json.dumps({"type": args.type, "formula": formula_desc, "points": points}, indent=2))
        return 0

    print(f"Curve: {args.type} | Formula: {formula_desc}")
    if args.type == "players":
        headers = ["Players (N)", "Scaled Value", "Mult vs 1P", "Delta", "% Delta", "Per-Player"]
        rows = [
            [
                p["x"],
                f"{p['value']:.{args.round}f}",
                f"{(p['value'] / args.base if args.base else 0.0):.2f}x",
                "-" if idx == 0 else f"{p['delta']:+.{args.round}f}",
                "-" if idx == 0 else f"{p['pct_delta']:+.1f}%",
                f"{p['per_unit']:.{args.round}f}",
            ]
            for idx, p in enumerate(points)
        ]
    else:
        headers = ["Step (x)", "Value", "Delta", "% Delta", "Cumulative"]
        rows = [
            [
                p["x"],
                f"{p['value']:.{args.round}f}",
                "-" if idx == 0 else f"{p['delta']:+.{args.round}f}",
                "-" if idx == 0 else f"{p['pct_delta']:+.1f}%",
                f"{p['cumulative']:.{args.round}f}",
            ]
            for idx, p in enumerate(points)
        ]
    print(format_table(headers, rows))
    return 0


def mitigate(raw_dmg, armor, mode, armor_k, min_damage):
    if mode == "hyperbolic":
        dmg = raw_dmg * (armor_k / (armor_k + max(0.0, armor)))
        return max(min_damage, dmg)
    return max(min_damage, raw_dmg - armor)


def roll_hit(rng, base_dmg, spread, hit_chance, crit_chance, crit_mult, armor, armor_mode, armor_k, min_damage):
    if rng.random() > hit_chance:
        return 0.0, False
    dmg = base_dmg
    if spread > 0.0:
        dmg *= rng.uniform(1.0 - spread, 1.0 + spread)
    is_crit = rng.random() < crit_chance
    if is_crit:
        dmg *= crit_mult
    return mitigate(dmg, armor, armor_mode, armor_k, min_damage), is_crit


def cmd_combat(args):
    if args.hp <= 0 or args.damage <= 0 or args.interval <= 0 or args.trials < 1:
        sys.exit("Error: --hp, --damage, --interval must be > 0 and --trials >= 1.")
    if not (0.0 < args.hit_chance <= 1.0):
        sys.exit("Error: --hit-chance must be in (0, 1].")
    if not (0.0 <= args.crit_chance <= 1.0) or args.crit_mult < 1.0:
        sys.exit("Error: --crit-chance must be in [0, 1] and --crit-mult >= 1.0.")
    if args.spread < 0.0 or args.spread >= 1.0:
        sys.exit("Error: --spread must be in [0, 1).")
    if args.armor_mode == "hyperbolic" and args.armor_k <= 0:
        sys.exit("Error: --armor-k must be > 0.")

    rng = random.Random(args.seed)
    hits_list = []
    ttk_list = []
    crit_hits = 0
    total_swings = 0

    max_hits_guard = 100000
    for _ in range(args.trials):
        hp = args.hp
        hits = 0
        while hp > 0 and hits < max_hits_guard:
            dmg, is_crit = roll_hit(
                rng,
                args.damage,
                args.spread,
                args.hit_chance,
                args.crit_chance,
                args.crit_mult,
                args.armor,
                args.armor_mode,
                args.armor_k,
                args.min_damage,
            )
            hp -= dmg
            hits += 1
            total_swings += 1
            if is_crit:
                crit_hits += 1
        hits_list.append(hits)
        # First hit lands at t=0 or after 1 swing? Standard TTK counts time from attack start:
        # hits * interval gives sustained TTK (use (hits - 1) * interval for instant first-strike).
        ttk = (hits - 1) * args.interval if args.instant_first_hit else hits * args.interval
        ttk_list.append(ttk)

    hits_sorted = sorted(hits_list)
    ttk_sorted = sorted(ttk_list)

    mitigated_base = mitigate(args.damage, args.armor, args.armor_mode, args.armor_k, args.min_damage)
    mitigated_crit = mitigate(args.damage * args.crit_mult, args.armor, args.armor_mode, args.armor_k, args.min_damage)
    expected_hit = args.hit_chance * ((1.0 - args.crit_chance) * mitigated_base + args.crit_chance * mitigated_crit)
    if args.armor_mode == "hyperbolic":
        mitigation_pct = (1.0 - (args.armor_k / (args.armor_k + max(0.0, args.armor)))) * 100.0
        ehp = args.hp * (1.0 + max(0.0, args.armor) / args.armor_k)
    else:
        mitigation_pct = (1.0 - (mitigated_base / args.damage)) * 100.0
        ehp = args.hp * (args.damage / mitigated_base) if mitigated_base > 0 else float("inf")

    mean_ttk = statistics.mean(ttk_list)
    std_ttk = statistics.pstdev(ttk_list) if len(ttk_list) > 1 else 0.0
    cv_ttk = (std_ttk / mean_ttk) if mean_ttk > 0 else 0.0

    result = {
        "analytical": {
            "mitigated_base_hit": round(mitigated_base, 2),
            "mitigation_pct": round(mitigation_pct, 1),
            "expected_dmg_per_swing": round(expected_hit, 2),
            "theoretical_dps": round(expected_hit / args.interval, 2),
            "effective_hp": round(ehp, 2),
        },
        "hits_to_kill": {
            "mean": round(statistics.mean(hits_list), 2),
            "median": round(statistics.median(hits_list), 2),
            "min": hits_sorted[0],
            "p90": round(percentile(hits_sorted, 90), 2),
            "p95": round(percentile(hits_sorted, 95), 2),
            "max": hits_sorted[-1],
        },
        "ttk_seconds": {
            "mean": round(mean_ttk, 3),
            "median": round(statistics.median(ttk_list), 3),
            "min": round(ttk_sorted[0], 3),
            "p90": round(percentile(ttk_sorted, 90), 3),
            "p95": round(percentile(ttk_sorted, 95), 3),
            "max": round(ttk_sorted[-1], 3),
            "cv": round(cv_ttk, 3),
        },
        "observed_crit_rate": round(crit_hits / max(1, total_swings), 4),
    }

    # Optional two-sided duel simulation
    duel_summary = None
    if args.player_hp > 0 and args.enemy_damage > 0:
        if args.enemy_interval <= 0:
            sys.exit("Error: --enemy-interval must be > 0 for duel mode.")
        wins = 0
        rem_hp_on_win = []
        enemy_oneshots = 0
        for _ in range(args.trials):
            p_hp = args.player_hp
            e_hp = args.hp
            t_p = 0.0 if args.instant_first_hit else args.interval
            t_e = args.enemy_interval
            first_enemy_hit = True
            steps = 0
            while p_hp > 0 and e_hp > 0 and steps < max_hits_guard:
                steps += 1
                if t_p <= t_e:
                    dmg, _ = roll_hit(
                        rng,
                        args.damage,
                        args.spread,
                        args.hit_chance,
                        args.crit_chance,
                        args.crit_mult,
                        args.armor,
                        args.armor_mode,
                        args.armor_k,
                        args.min_damage,
                    )
                    e_hp -= dmg
                    t_p += args.interval
                else:
                    edmg, _ = roll_hit(
                        rng,
                        args.enemy_damage,
                        args.spread,
                        1.0,
                        args.enemy_crit_chance,
                        args.enemy_crit_mult,
                        args.player_armor,
                        args.armor_mode,
                        args.armor_k,
                        args.min_damage,
                    )
                    if first_enemy_hit and edmg >= args.player_hp:
                        enemy_oneshots += 1
                    first_enemy_hit = False
                    p_hp -= edmg
                    t_e += args.enemy_interval
            if e_hp <= 0 and p_hp > 0:
                wins += 1
                rem_hp_on_win.append(p_hp)
        duel_summary = {
            "player_win_rate_pct": round((wins / args.trials) * 100.0, 2),
            "mean_remaining_hp_on_win": round(statistics.mean(rem_hp_on_win), 2) if rem_hp_on_win else 0.0,
            "enemy_oneshot_rate_pct": round((enemy_oneshots / args.trials) * 100.0, 2),
        }
        result["duel"] = duel_summary

    if args.json:
        print(json.dumps(result, indent=2))
        return 0

    print(
        f"Combat Sim ({args.trials} trials, seed={args.seed}) | "
        f"Target HP={args.hp}, Armor={args.armor} ({args.armor_mode}) | "
        f"Dmg={args.damage} @ {args.interval}s, Crit={args.crit_chance*100:.0f}% x{args.crit_mult}"
    )
    a = result["analytical"]
    print(
        f"Analytical: Mitigated Hit={a['mitigated_base_hit']} (-{a['mitigation_pct']}%), "
        f"E[Hit]={a['expected_dmg_per_swing']}, DPS={a['theoretical_dps']}, EHP={a['effective_hp']}"
    )
    h = result["hits_to_kill"]
    t = result["ttk_seconds"]
    print(
        format_table(
            ["Metric", "Mean", "Median", "Min", "p90", "p95", "Max"],
            [
                ["Hits-to-Kill", f"{h['mean']:.2f}", f"{h['median']:.2f}", h["min"], f"{h['p90']:.2f}", f"{h['p95']:.2f}", h["max"]],
                ["TTK (sec)", f"{t['mean']:.3f}", f"{t['median']:.3f}", f"{t['min']:.3f}", f"{t['p90']:.3f}", f"{t['p95']:.3f}", f"{t['max']:.3f}"],
            ],
        )
    )
    variance_flag = "HIGH VARIANCE (check crit/miss swinginess)" if cv_ttk > 0.25 else "Tight/Consistent"
    print(f"TTK Variance: CV={t['cv']:.3f} ({variance_flag}) | Observed Crit Rate={result['observed_crit_rate']*100:.1f}%")
    if duel_summary:
        print(
            f"Duel Mode (Player HP={args.player_hp} vs Enemy Dmg={args.enemy_damage} @ {args.enemy_interval}s): "
            f"Win Rate={duel_summary['player_win_rate_pct']:.1f}%, "
            f"Avg Remaining HP on Win={duel_summary['mean_remaining_hp_on_win']:.1f}, "
            f"Enemy One-Shot Rate={duel_summary['enemy_oneshot_rate_pct']:.2f}%"
        )
    return 0


def run_single_economy_trace(args, rng):
    balance = args.start_balance
    rows = []
    bankrupt_round = None
    optional_afforded = 0
    wipes = 0

    for r in range(1, args.rounds + 1):
        n = r - 1
        faucet = (args.faucet + args.faucet_add * n) * (args.faucet_growth ** n)
        sink = (args.sink + args.sink_add * n) * (args.sink_growth ** n)

        if args.players > 1 and args.player_alpha > 0:
            p_mult = 1.0 + args.player_alpha * ((args.players - 1) ** 0.9)
            faucet *= p_mult
            sink *= p_mult

        failed = args.fail_rate > 0 and (rng.random() < args.fail_rate)
        if failed:
            wipes += 1
            actual_faucet = faucet * args.fail_payout_mult
            wipe_penalty = max(0.0, balance) * args.wipe_loss_frac
        else:
            actual_faucet = faucet
            wipe_penalty = 0.0

        balance = balance + actual_faucet - sink - wipe_penalty

        # Discretionary optional sink spent only when affordable above floor
        opt_spent = 0.0
        if args.optional_sink > 0 and (balance - args.optional_sink) >= args.floor:
            opt_spent = args.optional_sink
            balance -= opt_spent
            optional_afforded += 1

        floor_triggered = False
        if balance < args.floor:
            if args.floor > 0:
                balance = args.floor
                floor_triggered = True
            elif bankrupt_round is None:
                bankrupt_round = r

        rows.append(
            {
                "round": r,
                "faucet": round(actual_faucet, 2),
                "sink": round(sink, 2),
                "opt_spent": round(opt_spent, 2),
                "net": round(actual_faucet - sink - wipe_penalty - opt_spent, 2),
                "balance": round(balance, 2),
                "status": "WIPE" if failed else ("FLOOR" if floor_triggered else ("BANKRUPT" if balance < 0 else "OK")),
            }
        )

    return rows, bankrupt_round, optional_afforded, wipes


def cmd_economy(args):
    if args.rounds < 1 or args.trials < 1:
        sys.exit("Error: --rounds and --trials must be >= 1.")
    if not (0.0 <= args.fail_rate <= 1.0) or not (0.0 <= args.wipe_loss_frac <= 1.0):
        sys.exit("Error: --fail-rate and --wipe-loss-frac must be in [0, 1].")
    if args.players < 1:
        sys.exit("Error: --players must be >= 1.")

    rng = random.Random(args.seed)

    if args.trials == 1:
        rows, bankrupt_round, optional_afforded, wipes = run_single_economy_trace(args, rng)
        final_bal = rows[-1]["balance"]
        final_sink = rows[-1]["sink"]

        diagnostics = []
        if bankrupt_round is not None:
            diagnostics.append(f"BANKRUPTCY / SOFT-LOCK at round {bankrupt_round}")
        if args.start_balance > 0 and final_bal > max(args.start_balance * 10.0, final_sink * 8.0):
            diagnostics.append("RUNAWAY INFLATION (final balance > 10x start and > 8x sink)")
        if args.optional_sink > 0 and optional_afforded < (args.rounds * 0.25):
            diagnostics.append(f"STARVATION (optional sink afforded only {optional_afforded}/{args.rounds} rounds)")
        if not diagnostics:
            diagnostics.append("HEALTHY (no bankruptcy, runaway inflation, or starvation detected)")

        if args.json:
            print(json.dumps({"rounds": rows, "diagnostics": diagnostics}, indent=2))
            return 0

        print(
            f"Economy Trace ({args.rounds} rounds, players={args.players}, start={args.start_balance}, "
            f"fail_rate={args.fail_rate*100:.0f}%, floor={args.floor})"
        )
        print(
            format_table(
                ["Round", "Faucet", "Mandatory Sink", "Opt Sink", "Net", "End Balance", "Status"],
                [
                    [
                        r["round"],
                        f"{r['faucet']:.1f}",
                        f"{r['sink']:.1f}",
                        f"{r['opt_spent']:.1f}",
                        f"{r['net']:+.1f}",
                        f"{r['balance']:.1f}",
                        r["status"],
                    ]
                    for r in rows
                ],
            )
        )
        print("Diagnostics: " + "; ".join(diagnostics))
        return 0

    # Multi-trial Monte Carlo economy verification
    bankruptcies = 0
    finals = []
    opt_counts = []
    for _ in range(args.trials):
        rows, bankrupt_round, opt_afforded, _ = run_single_economy_trace(args, rng)
        if bankrupt_round is not None:
            bankruptcies += 1
        finals.append(rows[-1]["balance"])
        opt_counts.append(opt_afforded)

    finals_sorted = sorted(finals)
    bankrupt_pct = (bankruptcies / args.trials) * 100.0
    summary = {
        "trials": args.trials,
        "rounds": args.rounds,
        "bankruptcy_rate_pct": round(bankrupt_pct, 2),
        "final_balance": {
            "mean": round(statistics.mean(finals), 2),
            "median": round(statistics.median(finals), 2),
            "p10": round(percentile(finals_sorted, 10), 2),
            "p90": round(percentile(finals_sorted, 90), 2),
            "min": round(finals_sorted[0], 2),
            "max": round(finals_sorted[-1], 2),
        },
        "avg_optional_sinks_afforded": round(statistics.mean(opt_counts), 2),
    }

    if args.json:
        print(json.dumps(summary, indent=2))
        return 0

    print(
        f"Economy Monte Carlo ({args.trials} trials x {args.rounds} rounds, fail_rate={args.fail_rate*100:.0f}%, "
        f"wipe_loss={args.wipe_loss_frac*100:.0f}%, floor={args.floor})"
    )
    fb = summary["final_balance"]
    print(
        format_table(
            ["Bankruptcy %", "Mean Final", "Median Final", "p10 Final", "p90 Final", "Avg Opt Sinks"],
            [
                [
                    f"{summary['bankruptcy_rate_pct']:.2f}%",
                    f"{fb['mean']:.1f}",
                    f"{fb['median']:.1f}",
                    f"{fb['p10']:.1f}",
                    f"{fb['p90']:.1f}",
                    f"{summary['avg_optional_sinks_afforded']:.2f}/{args.rounds}",
                ]
            ],
        )
    )
    if bankrupt_pct > 5.0:
        print("Warning: Bankruptcy / soft-lock risk exceeds 5% — lower sink growth or add a recovery floor.")
    return 0


def solve_prd_constant(target_prob):
    """Binary-search the PRD increment C so long-run hit rate matches target_prob."""
    if target_prob >= 1.0:
        return 1.0
    lo, hi = 0.0, target_prob
    for _ in range(50):
        mid = (lo + hi) * 0.5
        if mid <= 0.0:
            lo = mid
            continue
        max_k = int(math.ceil(1.0 / mid))
        expected_tries = 0.0
        survive = 1.0
        for k in range(1, max_k + 1):
            pk = min(1.0, k * mid)
            expected_tries += k * survive * pk
            survive *= 1.0 - pk
        eff_p = 1.0 / expected_tries if expected_tries > 0 else 1.0
        if eff_p < target_prob:
            lo = mid
        else:
            hi = mid
    return (lo + hi) * 0.5


def cmd_rng(args):
    if args.weights:
        try:
            weights = [float(w.strip()) for w in args.weights.split(",") if w.strip()]
        except ValueError:
            sys.exit("Error: --weights must be comma-separated positive numbers (e.g., 50,30,15,5).")
        if not weights or any(w <= 0 for w in weights):
            sys.exit("Error: all weights must be > 0.")
        total = sum(weights)
        probs = [w / total for w in weights]
        if args.json:
            print(json.dumps({"weights": weights, "probabilities": [round(p, 5) for p in probs]}, indent=2))
            return 0
        print(f"Weighted Table Normalization (total weight={total:.2f}):")
        print(
            format_table(
                ["Entry", "Weight", "Probability", "Avg Tries (1/p)"],
                [
                    [f"Item {i + 1}", f"{w:.2f}", f"{p * 100:.2f}%", f"{1.0 / p:.2f}"]
                    for i, (w, p) in enumerate(zip(weights, probs))
                ],
            )
        )
        return 0

    if not (0.0 < args.prob <= 1.0) or args.trials < 1:
        sys.exit("Error: --prob must be in (0, 1] and --trials >= 1.")
    if args.pity is not None and args.pity < 1:
        sys.exit("Error: --pity must be >= 1.")

    rng = random.Random(args.seed)
    prd_c = solve_prd_constant(args.prob) if args.prd else None
    hits = 0
    streak = 0
    max_drought = 0
    droughts = []

    for _ in range(args.trials):
        if args.prd:
            eff_p = min(1.0, prd_c * (streak + 1))
        else:
            eff_p = args.prob

        guaranteed = args.pity is not None and (streak + 1) >= args.pity
        if guaranteed or rng.random() < eff_p:
            hits += 1
            droughts.append(streak + 1)
            if streak > max_drought:
                max_drought = streak
            streak = 0
        else:
            streak += 1
            if streak > max_drought:
                max_drought = streak

    eff_rate = hits / args.trials
    droughts_sorted = sorted(droughts) if droughts else [args.trials]
    summary = {
        "base_prob": args.prob,
        "pity_cap": args.pity,
        "prd": args.prd,
        "prd_c": round(prd_c, 5) if prd_c is not None else None,
        "trials": args.trials,
        "hits": hits,
        "effective_rate": round(eff_rate, 5),
        "avg_tries_per_hit": round(statistics.mean(droughts_sorted), 2),
        "p95_tries_per_hit": round(percentile(droughts_sorted, 95), 2),
        "max_consecutive_misses": max_drought,
    }

    if args.json:
        print(json.dumps(summary, indent=2))
        return 0

    mode_str = f"PRD (C={prd_c:.4f})" if args.prd else "Uniform"
    if args.pity:
        mode_str += f" + Hard Pity@{args.pity}"
    print(f"RNG Fairness Sim ({mode_str}, base_prob={args.prob*100:.2f}%, trials={args.trials}, seed={args.seed})")
    print(
        format_table(
            ["Base Rate", "Effective Rate", "Avg Tries/Hit", "p95 Tries/Hit", "Max Miss Streak"],
            [
                [
                    f"{args.prob * 100:.2f}%",
                    f"{eff_rate * 100:.2f}%",
                    f"{summary['avg_tries_per_hit']:.2f}",
                    f"{summary['p95_tries_per_hit']:.1f}",
                    summary["max_consecutive_misses"],
                ]
            ],
        )
    )
    return 0


def build_parser():
    parser = argparse.ArgumentParser(
        prog="balance_sim.py",
        description="Game balance verifier for progression/player curves, combat TTK, economy loops, and RNG fairness.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    # curve
    p_curve = sub.add_parser("curve", help="Generate progression, difficulty, diminishing-returns, or player-count scaling tables.")
    p_curve.add_argument("--type", choices=["linear", "poly", "exp", "log", "hyperbolic", "players"], required=True)
    p_curve.add_argument("--base", type=float, default=100.0, help="Base value at step 1 (or max cap for hyperbolic).")
    p_curve.add_argument("--rate", type=float, default=None, help="Slope (linear/poly/log), growth mult (exp), or alpha (players).")
    p_curve.add_argument("--power", type=float, default=None, help="Exponent for poly (default 1.5) or players (default 0.9).")
    p_curve.add_argument("--scale", type=float, default=1.0, help="Input scale multiplier for log curve.")
    p_curve.add_argument("--k", type=float, default=100.0, help="Half-value constant k for hyperbolic curve.")
    p_curve.add_argument("--cap", type=float, default=None, help="Optional hard ceiling.")
    p_curve.add_argument("--start", type=int, default=1, help="Starting step/player count (default 1).")
    p_curve.add_argument("--end", type=int, default=10, help="Ending step/player count (default 10).")
    p_curve.add_argument("--step", type=int, default=1, help="Step increment (default 1).")
    p_curve.add_argument("--round", type=int, default=2, help="Decimal places (default 2).")
    p_curve.add_argument("--json", action="store_true", help="Output JSON.")
    p_curve.set_defaults(func=cmd_curve)

    # combat
    p_combat = sub.add_parser("combat", help="Monte Carlo combat TTK, hits-to-kill, crit variance, and optional duel simulator.")
    p_combat.add_argument("--hp", type=float, default=100.0, help="Target HP (default 100).")
    p_combat.add_argument("--damage", type=float, default=20.0, help="Attacker base damage per hit (default 20).")
    p_combat.add_argument("--interval", type=float, default=0.5, help="Attack interval in seconds (default 0.5).")
    p_combat.add_argument("--spread", type=float, default=0.0, help="Fractional damage variance, e.g. 0.1 for +/-10%%.")
    p_combat.add_argument("--hit-chance", type=float, default=1.0, help="Hit probability in (0, 1] (default 1.0).")
    p_combat.add_argument("--crit-chance", type=float, default=0.0, help="Crit probability in [0, 1] (default 0.0).")
    p_combat.add_argument("--crit-mult", type=float, default=2.0, help="Crit damage multiplier (default 2.0).")
    p_combat.add_argument("--armor", type=float, default=0.0, help="Target armor value (default 0).")
    p_combat.add_argument("--armor-mode", choices=["hyperbolic", "flat"], default="hyperbolic", help="Armor formula (default hyperbolic).")
    p_combat.add_argument("--armor-k", type=float, default=100.0, help="Armor constant k for hyperbolic mitigation (default 100).")
    p_combat.add_argument("--min-damage", type=float, default=1.0, help="Minimum damage after mitigation (default 1.0).")
    p_combat.add_argument("--instant-first-hit", action="store_true", help="Count first hit at t=0s (TTK = (hits-1)*interval).")
    p_combat.add_argument("--player-hp", type=float, default=0.0, help="Enable duel mode with player HP > 0.")
    p_combat.add_argument("--player-armor", type=float, default=0.0, help="Player armor in duel mode.")
    p_combat.add_argument("--enemy-damage", type=float, default=0.0, help="Enemy base damage in duel mode.")
    p_combat.add_argument("--enemy-interval", type=float, default=1.0, help="Enemy attack interval in seconds.")
    p_combat.add_argument("--enemy-crit-chance", type=float, default=0.0, help="Enemy crit chance in duel mode.")
    p_combat.add_argument("--enemy-crit-mult", type=float, default=1.5, help="Enemy crit multiplier in duel mode.")
    p_combat.add_argument("--trials", type=int, default=2000, help="Monte Carlo trials (default 2000).")
    p_combat.add_argument("--seed", type=int, default=42, help="RNG seed (default 42).")
    p_combat.add_argument("--json", action="store_true", help="Output JSON.")
    p_combat.set_defaults(func=cmd_combat)

    # economy
    p_econ = sub.add_parser("economy", help="Simulate faucet vs. sink loops to detect inflation or bankruptcy/soft-lock.")
    p_econ.add_argument("--rounds", type=int, default=15, help="Number of rounds or minutes (default 15).")
    p_econ.add_argument("--start-balance", type=float, default=100.0, help="Starting balance (default 100).")
    p_econ.add_argument("--faucet", type=float, default=100.0, help="Base faucet inflow per round (default 100).")
    p_econ.add_argument("--faucet-growth", type=float, default=1.0, help="Multiplicative faucet growth per round (default 1.0).")
    p_econ.add_argument("--faucet-add", type=float, default=0.0, help="Additive faucet increase per round (default 0.0).")
    p_econ.add_argument("--sink", type=float, default=80.0, help="Base mandatory sink/quota per round (default 80).")
    p_econ.add_argument("--sink-growth", type=float, default=1.0, help="Multiplicative sink growth per round (default 1.0).")
    p_econ.add_argument("--sink-add", type=float, default=0.0, help="Additive sink increase per round (default 0.0).")
    p_econ.add_argument("--optional-sink", type=float, default=0.0, help="Discretionary upgrade spend when affordable (default 0).")
    p_econ.add_argument("--players", type=int, default=1, help="Player count (default 1).")
    p_econ.add_argument("--player-alpha", type=float, default=0.0, help="Optional sub-linear scaling alpha across players (default 0).")
    p_econ.add_argument("--fail-rate", type=float, default=0.0, help="Per-round wipe/failure probability in [0, 1] (default 0).")
    p_econ.add_argument("--fail-payout-mult", type=float, default=0.25, help="Faucet fraction kept on failed round (default 0.25).")
    p_econ.add_argument("--wipe-loss-frac", type=float, default=0.0, help="Fraction of balance lost on wipe (default 0.0).")
    p_econ.add_argument("--floor", type=float, default=0.0, help="Recovery floor balance (>0 prevents negative balance; 0 detects bankruptcy).")
    p_econ.add_argument("--trials", type=int, default=1, help="1 prints round trace; >1 runs Monte Carlo summary.")
    p_econ.add_argument("--seed", type=int, default=42, help="RNG seed (default 42).")
    p_econ.add_argument("--json", action="store_true", help="Output JSON.")
    p_econ.set_defaults(func=cmd_economy)

    # rng
    p_rng = sub.add_parser("rng", help="Normalize weighted drop tables or test pity/PRD bad-luck protection.")
    p_rng.add_argument("--prob", type=float, default=0.1, help="Base success probability in (0, 1] (default 0.1).")
    p_rng.add_argument("--pity", type=int, default=None, help="Guaranteed hit on attempt N after N-1 misses.")
    p_rng.add_argument("--prd", action="store_true", help="Use simple pseudo-random distribution ramp.")
    p_rng.add_argument("--weights", type=str, default=None, help="Comma-separated weights to normalize (e.g. 50,30,15,5).")
    p_rng.add_argument("--trials", type=int, default=5000, help="Number of rolls to simulate (default 5000).")
    p_rng.add_argument("--seed", type=int, default=42, help="RNG seed (default 42).")
    p_rng.add_argument("--json", action="store_true", help="Output JSON.")
    p_rng.set_defaults(func=cmd_rng)

    return parser


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
