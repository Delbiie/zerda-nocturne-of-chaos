# Zerda: Nocturne of Chaos

A gothic 16-bit pixel-art Castlevania-inspired action platformer starring **Zerda**, built with zero-dependency vanilla ES Modules and HTML5 Canvas (`480×270` internal resolution, 60 FPS fixed timestep, procedural pixel art, and Web Audio API baroque chiptune soundtrack).

**Play Live:** https://delbiie.github.io/zerda-nocturne-of-chaos/

---

## Features

- **25 Animated Zerda Stances & Live Stance Dojo:** Cycle through every stance at 2× zoom and 1× actual game scale, toggle outfits (**Ronin** hakama & geta sandals vs. **Hoodie** white zip-up with teal cuffs), flip facing, toggle Chaos Flame aura, and step frame-by-frame.
- **Symphony of the Night–Inspired Combat & Mobility:** 3-hit dual-katana combo (`Katana Slash I` → `Dual Cross II` → `Chaos Cleave III`), aerial slash & bouncing plunge dive, crouch & low slide, backdash with cyan afterimages, white **Angel Wing** double-jump & glide, **Water Form** invulnerable hydro-vortex surge, **Chaos Burst** twin shockwaves, timed **Guard / Parry Counter**, diagonal stair climbing, and secret **Wall Ramen** healing.
- **5 Gothic Stages & 5 Telegraphed Bosses:**
  1. **Stage 1 — Moonlit Courtyard** (*Outer Gates of Castle Nocturne*) — Boss: **Bone Colossus**
  2. **Stage 2 — Grand Cathedral** (*Sanctum of Stained Glass & Bell Tower*) — Boss: **Arch-Gargoyle Malakor**
  3. **Stage 3 — Flooded Catacombs** (*Sunken Aqueduct of the Abyss*) — Boss: **Abyssal Leviathan**
  4. **Stage 4 — Clockwork Spire** (*Gears of Endless Midnight*) — Boss: **Chronos Reaper**
  5. **Final Stage — Crimson Eclipse Throne** (*Apex of the Blood Moon*) — 2-Phase Boss: **Lord Vladmir / Eclipse Demon Vladmir**
- **4 Classic Subweapons:** Chaos Wave, Spirit Cross (boomerang), Aqua Vial (creeping blue holy fire), and Spirit Axe.
- **12 Classic Castlevania-Style Enemies:** Zombie, Skeleton, Bat, Medusa Head, Axe Knight, Bone Pillar, Flea Man, Ghost, Merman, Gargoyle (stone statue disguise), Clockwork Knight, and Crimson Cultist.
- **Pure Web Audio API Soundtrack & SFX:** 11 gothic chiptune music tracks and 34 synthesized retro sound effects with zero external asset downloads.
- **Display & Input Support:** Keyboard, Gamepad, and responsive on-screen Touch Controls, plus live Outfit swap (`O`), CRT scanlines toggle, Audio mute, and Fullscreen mode.

---

## Controls

| Action | Keyboard |
| --- | --- |
| **Move / Aim / Stairs** | `Arrow Keys` or `W A S D` |
| **Jump / Double-Jump (Angel Wings) / Wing Glide** | `Space` or `M` (hold in air to glide) |
| **Low Slide** | `Down` + `Space` |
| **3-Hit Katana Combo / Air Slash** | `Z` or `J` |
| **Plunge Dive (Mid-Air)** | `Down` + `Z` / `J` |
| **Subweapon Cast** | `X` or `K` |
| **Water Form Surge** | `C` or `L` |
| **Chaos Burst (60+ MP)** | `V` or `U` |
| **Guard / Parry Counter** | `G` or `E` |
| **Backdash** | `Shift` or `Q` |
| **Taunt (Thumbs-Up)** | `T` |
| **Toggle Outfit (Ronin / Hoodie)** | `O` |
| **Pause / Controls Menu** | `Esc` or `P` |

---

## All 25 Zerda Stances

1. `IDLE` — Combat-ready breathing stance
2. `TAUNT` — Thumbs-up grin celebration
3. `RUN` — Forward sprint with fluttering crimson bandana
4. `CROUCH` — Low defensive duck
5. `SLIDE` — Low SotN-style slide kick
6. `JUMP` — Upward leap
7. `DOUBLE_JUMP_WING` — White feathered Angel Wing mid-air boost
8. `WING_GLIDE` — Slow aerial glide with wings spread
9. `FALL` — Airborne descent
10. `BACKDASH` — Evasive phase dash with afterimages
11. `ATTACK_1` — Katana Slash I
12. `ATTACK_2` — Dual-blade Wakizashi + Katana Cross II
13. `ATTACK_3` — Chaos-flame overhead heavy finisher III
14. `ATTACK_CROUCH` — Low sweeping katana strike
15. `ATTACK_AIR` — Aerial crescent slash
16. `ATTACK_PLUNGE` — Bouncing downward katana dive
17. `SUBWEAPON` — Subweapon casting pose
18. `WATER_FORM` — Swirling translucent cyan water vortex
19. `CHAOS_BURST` — Red-eyed Chaos flame eruption
20. `GUARD` — Crossed katanas defensive stance
21. `PARRY_COUNTER` — Perfect-timed sparkling counter flash
22. `CLIMB_STAIRS` — Classic diagonal stair climb
23. `HURT` — Knockback recoil
24. `RAMEN_HEAL` — Devouring secret steaming Wall Ramen
25. `DEAD` — Dramatic collapse

---

## Running Locally

No build step or package installation is needed. Serve the project folder with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in any modern browser.

---

## Credits

Built with vanilla HTML5 Canvas, ES Modules, procedural pixel-art rendering, and Web Audio API synthesis for **Zerda: Nocturne of Chaos**.
