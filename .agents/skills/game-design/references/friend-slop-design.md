# Friend-Slop Multiplayer Design Guide

"Friend-slop" games (*Lethal Company*, *R.E.P.O.*, *Content Warning*, *Overcooked*, *Peak*, *Gang Beasts*) succeed because they turn a small set of messy systems into a **comedy engine for friends**. As a solo developer, you do not need AAA content volume—you need friction, readable chaos, and a zero-friction session loop.

## 1. Comedy Comes from Friction, Not Jokes

Never rely on written dialogue or scripted gags to be funny. Build **mechanical friction** that forces friends to negotiate, panic, and blame each other:

- **Shared scarcity**: One flashlight, one narrow bridge, one shared quota, or one extraction timer.
- **Accidental sabotage**: Friendly-fire knockback, physics objects that whack teammates when swung, doors that can be slammed shut on a friend, or loud actions that draw danger to everyone.
- **Greed vs. safety**: Always give players a tempting reason to push their luck ("grab one more valuable item before the timer hits zero"). Greed reliably produces the best stories.

## 2. Asymmetric Information & Split Attention

Comedy explodes when friends have incomplete or mismatched knowledge:

- **Split roles (emergent, not rigid classes)**: One player reads a radar, map, camera feed, or recipe while others execute blindly in the danger zone.
- **Diegetic / imperfect communication**: Proximity voice, walkie-talkies with range/battery limits, muffled sound through walls, or simple world-space pings/emotes that can be hilariously misunderstood.
- **Blind spots**: Threats that stalk from behind, hazards only one tool can spot, or teammates vanishing around a corner mid-sentence.

## 3. Clumsy Tools, Responsive Controls

Physical comedy is the cheapest, highest-replayability content a solo dev can build—**if** you separate tool clumsiness from control frustration:

- **Keep player movement responsive**: Jumping, turning, grabbing, and canceling should feel snappy so players blame the *situation*, never input lag.
- **Make objects, gear, and physics unwieldy**: Heavy two-person lifts (*R.E.P.O.*), fragile cargo that breaks on impact, slippery momentum, springy ragdolls (*Gang Beasts*), or stamina limits while climbing (*Peak*).
- **Chain reactions**: Let systems collide—dropping a heavy object makes noise, noise triggers a hazard, hazard ragdolls a teammate into another teammate.

## 4. Witnessable Failures (The 2-Second Rule)

An instant silent death screen is boring. A failure that everyone **sees and hears unfolding over 1–3 seconds** creates clips people talk about all week:

- **Telegraph the doom**: A bridge creaking before snapping, a fuse hissing, a teammate screaming as they slowly slide off a ledge, or a monster staring for half a beat before lunging.
- **Big silhouettes & loud audio**: Exaggerated flailing, flying props, shattering glass, alarms, and proximity audio cutoffs let teammates across the room immediately realize *something just went terribly wrong*.
- **Leave funny aftermath**: A dropped hat, scattered loot, scorch marks, or a ragdoll body tells the story to the friend who walks in 5 seconds late.

## 5. Low-Friction Lobby-to-Gameplay Loop

Friend groups bounce off games that take 5 minutes of menus to start. Target **under 60 seconds** from launch to first laugh:

- **Room code / direct invite first**: Skip public matchmaking, accounts, and server browsers in v1.
- **Playable lobby hub**: Let players move, grab props, shove each other, and test their verbs *while waiting* for friends to join.
- **Fast rematch & scaling**: Put a single physical ready-button or instant retry flow after every round. Scale quotas, timers, or item counts automatically for 2 players up to full squad so small groups still have fun.

## 6. Eliminate Dead-Player Boredom

Leaving an eliminated friend staring at a static screen for 8 minutes kills the vibe. Pick at least one solo-dev-friendly solution:

- **Short rounds (3–8 minutes)** so nobody waits long.
- **Risky revives**: Teammates can drag a body/head back to a revive station or trade health/resources to bring them back (creating a fresh comedy loop).
- **Ghost mischief / spectator toys**: Let eliminated players watch live cameras with proximity audio, flicker lights, honk a horn, nudge tiny props, or place cheeky pings—low power, high comedy.

## 7. Solo-Dev Scope Traps to Avoid

| Trap | Why It Hurts Solo Devs | Better Friend-Slop Alternative |
| --- | --- | --- |
| **Esports balance** | Wastes weeks tuning fairness that friends don't care about | Favor hilarious swings, comeback chaos, and memorable moments |
| **10+ levels in v1** | Massive asset burden before mechanics are proven | Build 1–2 compact sandboxes with 4–6 systemic hazards that interact |
| **Deep progression / unlocks** | Splits friend groups by level or playtime | Keep everyone on equal footing; use session-only upgrades or shared shop |
| **Rigid 4-player requirement** | Groups of 2 or 3 can't play | Design loops that work at 2 players and get funnier at 3–6 |
| **Dedicated servers / anti-cheat** | Huge engineering & hosting cost | Host-authoritative sessions among trusted friends (see `game-architecture`) |
