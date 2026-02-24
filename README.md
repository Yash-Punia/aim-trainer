# Aim Trainer

A browser-based first-person aim trainer built with [Three.js](https://threejs.org/) and [Vite](https://vitejs.dev/).

**Live demo:** https://aim-trainer-yash-punia.netlify.app

---

## Features

- **First-person 3D environment** — pointer-lock mouse look inside a fully lit room with fog
- **Bouncing spherical targets** — targets move and bounce off walls in real time
- **Three difficulty levels**
  | Difficulty | Targets | Radius | Speed |
  |------------|---------|--------|-------|
  | Easy       | 5       | 0.5 m  | 2 u/s |
  | Medium     | 8       | 0.35 m | 3.5 u/s |
  | Hard       | 12      | 0.22 m | 5.5 u/s |
- **60-second rounds** — timer turns red in the final 10 seconds
- **Score & accuracy tracking** — hits, misses, accuracy %, and a bonus score displayed at round end
- **Synthesized sound effects** — hit, miss, and game-end tones via the Web Audio API (no audio files)
- **Mesh pooling** — target meshes are reused across rounds for smooth performance

---

## Controls

| Action | Input |
|--------|-------|
| Lock pointer / aim | Click "Start Game" |
| Shoot | Left mouse button |
| Release pointer | `Escape` |

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+

### Install & run

```bash
git clone https://github.com/Yash-Punia/aim-trainer.git
cd aim-trainer
npm install
npm run dev
```

Opens at `http://localhost:5173` automatically.

### Build for production

```bash
npm run build   # outputs to dist/
npm run preview # preview the production build locally
```

---

## Project Structure

```
aim-trainer/
├── index.html          # Menu, HUD overlay, results screen
├── vite.config.js
└── src/
    ├── main.js         # Entry point
    ├── game.js         # Scene, camera, renderer, state machine, game loop
    ├── targets.js      # TargetManager — spawn, movement, bouncing, pooling
    ├── audio.js        # AudioManager — Web Audio API sound synthesis
    └── hud.js          # HUD — DOM-only timer, hit counter, accuracy display
```

---

## Tech Stack

- [Three.js](https://threejs.org/) `^0.172` — 3D rendering
- [Vite](https://vitejs.dev/) `^6.1` — dev server & bundler
- Web Audio API — synthesized sound effects
- Pointer Lock API — first-person mouse look

---

## License

MIT
