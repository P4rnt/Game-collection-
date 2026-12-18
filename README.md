# 🎮 Game Collection

All small games we build will be collected here — **category-wise**.

## 📁 Structure

```
Game-collection-/
├── index.html                  # Collection homepage (all games list)
├── style.css
├── app.js
├── games/
│   ├── space-shooter/
│   │   └── starfang/           # ⭐ Starfang - Retro Pixel Space Shooter
│   │       ├── index.html
│   │       ├── style.css
│   │       ├── game.js
│   │       └── README.md
│   ├── arcade/                 # (future)
│   ├── puzzle/                 # (future)
│   └── action/                 # (future)
└── assets/                     # shared images / sounds
```

## 🎯 Categories

| Category | Folder | Games |
|----------|--------|-------|
| 🚀 Space Shooter | `games/space-shooter/` | Starfang |
| 🕹️ Arcade | `games/arcade/` | — coming soon |
| 🧩 Puzzle | `games/puzzle/` | — coming soon |
| ⚔️ Action | `games/action/` | — coming soon |

## ▶️ How to Play

Open `index.html` in browser, or serve with any static server:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open http://localhost:8000

## ➕ Add a New Game

1. Create folder: `games/<category>/<game-name>/`
2. Add `index.html`, `style.css`, `game.js` (or single `index.html`)
3. Add entry in root `index.html` + `app.js` games list
4. Update this README table

---

## ⭐ Starfang — Review & Improvements

Original link: https://01a28a54-c8db-71cd-8bfc-9457c1095f9a.arena.site/

### Jo sudhar ki zarurat thi (Issues found in typical version):
1. **Sirf keyboard control** — mobile par khelna mushkil tha. → Touch joystick + auto-fire add kiya.
2. **Ek hi enemy type** — bore ho jata tha. → 4 enemy types + Boss add kiye.
3. **No power-ups** — → Rapid Fire, Triple Shot, Shield, Life add kiye.
4. **Sound nahi tha** — → WebAudio se retro sound effects (shoot, explosion, power-up).
5. **Particles / juice nahi** — → Explosion particles, screen shake, starfield parallax.
6. **Score / lives / level system weak** — → Proper HUD, wave system, high score (localStorage).
7. **Pause / Game Over screen nahi** — → Start, Pause, Game Over screens add kiye.
8. **Performance** — object pooling, delta-time, requestAnimationFrame use kiya.

### Improved version mein kya hai:
- ✅ Canvas 60 FPS, delta-time based movement
- ✅ 4 enemy types: Drone, Speeder, Tank, Gunner + Boss every 5 waves
- ✅ Power-ups: Rapid, Triple, Shield, +Life
- ✅ Mobile touch controls (virtual joystick + fire button)
- ✅ Retro pixel art style, neon glow
- ✅ Sound on/off toggle, mute with `M`
- ✅ High score save, level progression
- ✅ Pause with `P` / Esc

Play: `games/space-shooter/starfang/index.html`
