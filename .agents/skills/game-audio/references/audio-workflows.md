# Solo & Friend-Slop Audio Workflows Reference

Practical recipes for getting great-sounding, non-fatiguing, voice-chat-friendly audio in place without a sound team.

---

## 1. Zero-Silence Solo Sourcing Ladder (Fastest to Most Custom)

Use the lightest tier that matches your game's vibe and current milestone:

| Tier | Best For | Practical Methods | Turnaround |
| --- | --- | --- | --- |
| **1. Synth / Procedural** | P0 prototypes, arcade/retro actions, UI clicks, alarms, laser/jump/hit pops | Browser/desktop retro synths (JSFXR, sfxr, Chiptone, Bfxr) or code-generated oscillators + filtered noise bursts | 15–30 min for full P0 set |
| **2. Curated CC0 Packs** | Footsteps, impacts, explosions, ambient loops, quick music loops | Verified CC0 packs (e.g., Kenney audio packs, OpenGameArt CC0, Freesound filtered strictly to `CC0`) | 30–60 min |
| **3. DIY Phone Foley** | Quirky friend-slop physics comedy (clanks, slams, grunts, squeaks, footsteps) | Record kitchenware/cardboard/cloth on a phone, trim tight to `0 ms`, normalize, pitch-shift `±15%`, light high-pass at `80 Hz` | 30–60 min |
| **4. Lightweight Music Loops** | Menu/Lobby vibe, exploration loop, extraction panic | 2–3 short 16–32 bar CC0 loops, simple DAW/tracker loops, or 2-stem loops (base + tension percussion) | 1–2 hours |

### License Hygiene Rule
Record `source_url` and `license` (`Original`, `CC0`, `CC-BY` with exact credit line, or `Commercial Purchased`) in `docs/game/audio-matrix.csv` the moment you drop a file into the repo. Avoid untagged random downloads or `NC` (Non-Commercial) tracks that block future sharing/releases.

---

## 2. Starting Mix Targets & Voice-Chat Headroom

Set a **hard limiter / soft clipper at `-1 dB` on `Master`** before balancing individual buses.

| Bus | Single-Player Default | Friend-Slop Multiplayer Default | Mix & EQ Notes |
| --- | --- | --- | --- |
| **Critical Telegraphs / Alarms** | `-3` to `-1 dB` | `-4` to `-2 dB` | Highest priority; may duck Music by `-4` to `-6 dB` |
| **SFX (Verbs & Impacts)** | `-6` to `-3 dB` | `-7` to `-4 dB` | Punchy transients; cap voices so pileups never clip |
| **UI Clicks / Pings** | `-9` to `-6 dB` | `-9` to `-6 dB` | Soft, brief (<120 ms), strictly local unless a world ping |
| **Ambience** | `-20` to `-16 dB` | `-24` to `-18 dB` | Subtle spatial bed; high-pass low rumble; zero fatiguing buzz |
| **Music** | `-12` to `-8 dB` | `-18` to `-12 dB` | **Keep low in MP**; gently dip `500 Hz–2.5 kHz` so friends' voices cut through cleanly |
| **Proximity / In-Game Voice** | N/A | `-3` to `0 dB` | Never drowned out by SFX; apply light noise gate + distance falloff |

### Fast Mix Sanity Check
Playtest with **real voice chat (or a podcast/YouTube talk video running at normal speaking volume)** in the background. If you have to raise your voice over the game's music or ambient loop, drop `Music` and `Ambience` by `3–6 dB`.

---

## 3. Preventing Physics-Collision Audio Storms (Essential for Friend-Slop)

Physics props resting on floors, vibrating in corners, or tumbling in piles are the #1 cause of ear-bleeding prototype audio. Gate every physics impact sound with four guards:

1. **Minimum relative velocity threshold (`v_min`)**: Ignore gentle settling contacts (`relative_speed < v_min`).
2. **Velocity-to-volume mapping**: Map `[v_min .. v_max]` smoothly to `[-18 dB .. 0 dB]` (or linear `0.15 .. 1.0`) so light taps sound light and huge throws slam hard.
3. **Per-body cooldown (`60–120 ms`)**: Track `last_impact_time` on each physics prop; ignore triggers inside the cooldown window.
4. **Global category voice cap (`3–5` simultaneous voices)**: When a cart of 20 items explodes, steal the quietest/oldest voice instead of summing 20 identical clangs into digital clipping.

Optional comedy upgrade: map **prop mass** inversely to **pitch** (heavy objects pitch down `0.75–0.90`, tiny objects pitch up `1.10–1.35`) so one metallic clank asset covers five prop sizes.

---

## 4. Spatial Attenuation Quick Rules

- **Rolloff range**: Match maximum audible distance to level scale from `docs/game/levels.md`—e.g., footsteps `10–14m`, prop drops `16–20m`, loud alarms/explosions `25–35m`.
- **Through-wall comedy**: If an engine supports simple occlusion or distance low-pass filtering, muffle sounds behind walls rather than muting them completely—hearing a muffled explosion and alarm behind a closed door is peak friend-slop comedy.
- **Avoid 3D panning nausea on self-actions**: Play the local player's own footsteps, grab clicks, and UI cues centered/local (or very subtly panned), while spatializing teammates and world hazards fully.

---

## 5. Solo-Friendly Dynamic Music Patterns

Choose **one** simple transition technique for v1:

- **Crossfade States (easiest)**: 2–4 standalone loops (`Lobby`, `Explore`, `Panic`). On state change event, fade outgoing track out and incoming track in over `0.8–1.5s`.
- **2-Stem Vertical Layering (punchiest for co-op)**: Play `Base_Loop` and `Tension_Drums` synchronized from `t = 0`. Keep `Tension_Drums` muted (`-80 dB`) during calm play and fade it up to `0 dB` in `0.5s` when hazards trigger or the timer drops below 60 seconds.
- **Filter Modulation (zero extra tracks)**: Apply a `600–900 Hz` low-pass filter to the `Music` bus during single-player Pause, downed/spectator states, or underwater/enclosed moments for instant atmosphere with zero additional audio files.

---

## 6. 30-Minute "Silent to Playable" Checklist

- [ ] Trim all SFX files so sound energy starts at `0 ms` (zero dead-air latency).
- [ ] Normalize SFX peaks around `-1` to `-3 dB` and use mix buses (not inconsistent raw file gain) to balance loudness.
- [ ] Add `±5–10%` pitch jitter on every action repeated more than once every 5 seconds.
- [ ] Put a `-1 dB` limiter on `Master` and verify no clipping during a worst-case 4-player physics pileup.
- [ ] Verify audio formats fit target platform (short SFX uncompressed/WAV or fast-decoding OGG; long music/ambience streamed OGG/MP3).
