# 🧠 Brain Matrix – Premium AI Math Puzzle Game

A production-quality PWA brain-training game with glassmorphism UI, dynamic AI-generated puzzles, and offline support.

---

## 🚀 Quick Start (Local)

### Option 1 — Python (simplest)
```bash
cd brain-matrix
python3 -m http.server 8080
# Open: http://localhost:8080
```

### Option 2 — Node.js
```bash
cd brain-matrix
npx serve .
# Open the URL shown in terminal
```

### Option 3 — VS Code
Install the **Live Server** extension → right-click `index.html` → **Open with Live Server**

> ⚠️ Must be served via HTTP (not opened as a file://) for PWA / Service Worker to work.

---

## 📁 File Structure

```
brain-matrix/
├── index.html          ← Main app shell (all screens in one file)
├── style.css           ← Premium UI: glassmorphism, animations, themes
├── puzzleGenerator.js  ← AI puzzle engine (8 pattern types)
├── ui.js               ← UI controller: screens, sounds, particles, modals
├── game.js             ← Core game loop: timer, scoring, state machine
├── manifest.json       ← PWA manifest
├── sw.js               ← Service Worker (offline cache)
├── generate_icons.py   ← Icon generator script
└── icons/
    ├── icon-192.svg    ← Vector icon (auto-generated)
    ├── icon-512.svg    ← Vector icon (auto-generated)
    └── generate.html   ← Open in browser → download PNG icons
```

---

## 🎮 Game Modes

| Mode    | Description                          | Timer      |
|---------|--------------------------------------|------------|
| Classic | Progressive difficulty, save progress| 20–90 secs |
| Blitz   | 30-second sprint, max score pressure | 30 secs    |
| Zen     | No timer, pure pattern focus         | None       |

---

## 🧠 Pattern Types

| Icon | Pattern      | Unlocks at Level |
|------|-------------|-----------------|
| ⚡   | Arithmetic   | 1               |
| 🔷   | Geometric    | 2               |
| ✖️    | Multiply Grid| 2               |
| 🌀   | Fibonacci    | 3               |
| ⬜   | Squares      | 3               |
| 🧩   | Magic Square | 4               |
| 🎲   | AI Mixed     | 5               |
| ♾️    | Prime Seq    | 6               |

---

## 📱 PWA Installation

After opening in Chrome/Edge/Safari:
- **Android**: Tap "Add to Home Screen" in browser menu
- **iOS**: Tap Share → "Add to Home Screen"  
- **Desktop**: Click the install icon in the address bar

### Generating Real PNG Icons
```bash
python3 generate_icons.py
# Then open icons/generate.html in a browser
# Click download links for icon-192.png and icon-512.png
# Place them in the icons/ folder
```

---

## 💰 Monetization Integration

Hooks are pre-wired in `ui.js`:
```javascript
// Called automatically on level complete / game over:
showInterstitialAd()   // → plug in AdMob interstitial

// Called on game screen load:
showBannerAd()         // → plug in banner ad unit

// Global window hooks:
window.showBannerAd      = () => { /* your ad SDK call */ }
window.showInterstitialAd = () => { /* your ad SDK call */ }
```

---

## ⚙️ Scaling to 20-Game Platform

The architecture is modular by design:
1. `puzzleGenerator.js` → swap/add new puzzle types
2. `game.js` → replace with a different game loop
3. `ui.js` → shared across all games (screens, sounds, modals)
4. `style.css` → design tokens via CSS variables, easy rebranding

---

## 🎨 Theme Customization

Edit CSS variables in `style.css` `:root` block:
```css
--cyan:   #00f5ff;   /* primary accent */
--purple: #7c3aed;   /* secondary accent */
--pink:   #ec4899;   /* tertiary */
--gold:   #fbbf24;   /* rewards */
```

---

## 📊 LocalStorage Keys

| Key                      | Value               |
|--------------------------|---------------------|
| `brainmatrix_level`      | Current level (int) |
| `brainmatrix_best`       | High score (int)    |
| `brainmatrix_streak`     | Best combo (int)    |
| `brainmatrix_leaderboard`| JSON array of scores|
| `brainmatrix_theme`      | `light` or `dark`   |
| `brainmatrix_sound`      | `1` or `0`          |

---

## 🛠️ Tech Stack

- **Vanilla JS** — no frameworks, no build step
- **HTML5 Canvas** — animated neural particle background
- **Web Audio API** — synthesized sound effects (no audio files needed)
- **CSS Custom Properties** — instant theme switching
- **Service Worker** — full offline support
- **LocalStorage** — score persistence, settings

---

## 📄 License

MIT — free to use for commercial projects.
