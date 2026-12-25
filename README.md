# Fresco Interferometer

**Game ID:** G1107  
**Genre:** Action-Puzzle / Strategy / Physics Puzzle  
**Platform:** Windows, macOS, Linux, Android, iOS (responsive browser game)  
**Technology:** HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API (zero external game engines)

Control plaster-mosaic interferometer networks within Renaissance dome scaffolds to cancel destructive ripples in narrow water channels as tide currents reverse direction between ebb and flood intervals — timing every adjustment around drying lime plaster.

---

## Quick Start & Launch

No build step or backend server is required.

1. **Direct launch:** Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).
2. **Optional local server:**
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

---

## Controls

### Desktop
- **Click:** Select mosaic component (click an already-selected rotatable component to rotate it one step).
- **Drag:** Slide brass-rail mosaic carriages (`slider` type).
- **Left / Right Arrow (`A` / `D`):** Rotate selected component counter-clockwise / clockwise.
- **Tab / Shift+Tab:** Cycle through mosaic components.
- **Spacebar:** Pause / resume gameplay.
- **R:** Restart current level.
- **H:** Display hint and ghost alignment guides.
- **Esc:** Open/close pause menu.
- **Enter:** Confirm victory / retry action.

### Mobile & Touch
- **Tap:** Select mosaic component (tap again to rotate).
- **Drag:** Move sliding rail mosaics.
- **On-screen buttons:** Rotate (`↺` / `↻`), Hint (`?`), Restart (`↻`), and Pause (`❚❚`).

---

## Core Gameplay Mechanics

### Wave Generation & Destructive Interference
Water channels continuously generate travelling sinusoidal waves:

```text
y(x, t) = A sin(kx − ωt + φ)
y_total = y₁ + y₂
```

Each interference basin evaluates the real-time **RMS superposition** across two full wave periods so cancellation accuracy reflects exact phase alignment, amplitude balance, and frequency matching (including beat interference when frequencies differ).

### Interactive Mosaic Components
- **Mirror Reflector (`reflector`):** Rotates in 45° steps to redirect waves and align phase/efficiency.
- **Phase Plate (`phase`):** Steps wave phase in 90° (`π/2`) increments to oppose incoming waves by `180°`.
- **Wave Splitter (`splitter`):** Distributes wave energy across two connected branch channels simultaneously.
- **Harmonic Crystal (`tuner`):** Cycles frequency multipliers (`0.75×`, `1.0×`, `1.25×`, `1.5×`) to eliminate beat patterns.
- **Rail Slider (`slider`):** Slides along a brass rail to shift physical wave path phase smoothly.

### Ebb & Flood Tide Reversal
From Level 2 onward, channels alternate between **Ebb Tide** (`→`) and **Flood Tide** (`←`) currents. When the tide reverses, wave direction flips and tide-sensitive channels shift phase, requiring quick re-alignment before resonance builds.

### Lime Plaster Drying System
Wet lime plaster mosaics display a shrinking drying collar and countdown badge once adjusted (or passively). Hairline cracks form as they dry. When dry, they **temporarily lock** until they re-dampen, rewarding deliberate planning.

### Resonance & Structural Integrity
Uncancelled waves pump energy into the dome ribs. Keeping cancellation above each basin's threshold calms resonance; sustained overload above the danger threshold drains dome integrity and causes a **Resonance Breach**.

---

## The Six Chambers

| # | Level Name | Difficulty | Channels | Key Mechanics |
|---|-----------|------------|----------|---------------|
| 1 | The First Resonance | Easy | 2 | Travelling waves, Mirror Reflector, Phase Plate, gentle resonance |
| 2 | The Turning Tide | Easy-Medium | 3 | Ebb & flood tide reversals across 2 required cycles |
| 3 | The Wet Plaster | Medium | 4 | Wet lime plaster drying timers & temporary component locking |
| 4 | The Resonance Maze | Medium-Hard | 4 | Coupled wave splitting, 1.25× harmonic tuning, wet phase plate |
| 5 | The Double Current | Hard | 5 | Faster tide reversals, dual drying speeds, brass slider, moving basin, limited moves (26), surge pulses |
| 6 | The Grand Interferometer | Very Hard | 6 | Combined tide sequence, multi-stage finale, splitter + slider + 1.5× harmonic + wet mirrors, limited moves (34) |

---

## Scoring & Progression

### Scoring Table
| Action / Mistake | Points |
|------------------|--------|
| Sustained wave cancellation | +100 / sec |
| Perfect phase alignment (≥ 95%) | +150 |
| Surviving a tide reversal cleanly | +200 |
| Completing an objective / stage | +250 |
| Finishing without resonance damage | +300 |
| Fast completion | Time bonus (up to +400) |
| Remaining adjustments (Levels 5–6) | +20 each |
| Failed adjustment (locked / out of moves) | −25 |
| Damage pulse during overload | −50 |
| Entering resonance overload | −100 |
| Excessive overloads (≥ 3) | −150 |

Scores are clamped so they never become negative.

### Stars & Save System
- Completing each chamber awards **1–3 stars** based on cancellation accuracy, stability, time vs par, and resource efficiency.
- Levels unlock sequentially (Level 1 → Level 6); completed levels remain replayable while preserving best scores and star ratings.
- All progress and settings (audio, music, volumes, quality, screen shake, compact HUD) persist in `localStorage` with an automatic in-memory fallback.

---

## Project Structure

```text
fresco-interferometer/
├── index.html
├── README.md
├── assets/images/dome-emblem.svg
├── css/
│   ├── style.css
│   ├── menu.css
│   ├── gameplay.css
│   └── responsive.css
├── js/
│   ├── storage.js
│   ├── physics.js
│   ├── engine.js
│   ├── waves.js
│   ├── interference.js
│   ├── mosaic.js
│   ├── tides.js
│   ├── plaster.js
│   ├── resonance.js
│   ├── levels.js
│   ├── progression.js
│   ├── scoring.js
│   ├── audio.js
│   ├── controls.js
│   ├── ui.js
│   ├── game.js
│   └── main.js
└── tests/
    ├── test-runner.html
    ├── wave-tests.js
    ├── level-tests.js
    └── scoring-tests.js
```

---

## Automated Testing

Open `tests/test-runner.html` in any browser to execute all **93 automated checks** covering:
- Wave equation math, exact destructive (100%) and constructive (0%) interference, beat mismatch, tides, plaster drying/locking, and resonance overload.
- Structural validity and mathematical solvability of all 6 levels across **both Ebb and Flood tide states**.
- Scoring clamping, time bonus, 3-star evaluation, and sequential progression persistence.

Latest verification result: **`ALL 93 TESTS PASSED (0 failures)`**.

---

## Known Limitations

- Audio synthesis uses the Web Audio API and activates after the player's first click/tap per browser autoplay policy.
- Save progress is stored locally per browser origin via `localStorage`.

---

## Repository

Configured remote: `https://github.com/cbala7murugan-byte/fresco-interferometer1.git`
