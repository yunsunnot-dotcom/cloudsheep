# ☁️🐑 CloudSheep — Сахарная Овечка
Copyright (c) 2026 Elena Fomina. All rights reserved.

A minimalist, floating cotton-candy desktop pet & AI companion for Windows.
Built with **Electron + React + Vite + Tailwind + Framer Motion + Zustand + react-i18next**.

## Roadmap (iterative build)

| Step | Scope | Status |
|------|-------|--------|
| **1** | Project init, transparent/frameless/click-through Electron window, system tray, IPC bridge, hotkey scaffold, basic React shell | ✅ Done |
| **2** | Full sheep UI: Framer Motion float + star trails, emotion-reactive SVG faces, cloud speech bubbles, in-window context menu, Settings panel (scale/opacity/fonts/i18n), react-i18next RU/EN | ⏳ Next |
| **3** | AI backend (`src/main/ai.js`): Ollama `/api/generate`, Groq/HF fallback, sentiment → Emotions Engine, clipboard Q&A pipeline | ⏳ Planned |
| **4** | Mini-game overlay ("Catch the Star"), polish, electron-builder NSIS packaging | ⏳ Planned |

## Quick start

```bash
npm install
npm run dev      # Vite dev server + Electron (hot reload)
npm run build    # bundle renderer to /dist
npm start        # production-style launch
npm run dist     # package Windows installer (electron-builder)
```

> Tip: `npm run dev` requires Node ≥ 18. On Linux CI you need GTK libs
> (`libgtk-3-0`) to actually open the window; on Windows it just works.

## Architecture

```
cloudsheep/
├── package.json              # scripts + electron-builder config
├── vite.config.js            # root=src/renderer, outDir=dist, relative base for loadFile
├── tailwind.config.mjs       # pastel "candy" palette
├── postcss.config.mjs
└── src/
    ├── main/                 # ── Electron MAIN process (Node) ──
    │   ├── main.js           # transparent frameless click-through window, tray, IPC, hotkey
    │   ├── preload.js        # secure contextBridge → window.api
    │   ├── trayIcon.js       # runtime-generated pastel sheep tray icon (no binary assets)
    │   └── ai.js             # (Step 3) Ollama / Groq / HuggingFace client
    └── renderer/             # ── React app ──
        ├── index.html        # CSP allows localhost:11434 + groq/hf
        ├── main.jsx
        ├── App.jsx           # click-through toggling, drag-to-move, bubble slot
        ├── store.js          # Zustand: settings, emotion, bubble, game state
        ├── styles.css        # transparency rules, @keyframes cloud-float
        ├── i18n.js           # (Step 2) react-i18next RU/EN
        └── components/
            ├── SheepPlaceholder.jsx  # (replaced by animated Sheep.jsx in Step 2)
            ├── Sheep.jsx, StarTrail.jsx, SpeechBubble.jsx, ContextMenu.jsx,
            │   SettingsPanel.jsx, GameOverlay.jsx   # ← Step 2+
```

## Key implementation notes (Step 1)

- **Click-through**: window starts with `setIgnoreMouseEvents(true, { forward: true })`.
  The renderer's forwarded `mousemove` computes whether the pointer is over the sheep
  hitbox and flips interactivity via `window.api.setClickThrough()`. Speech bubbles keep
  the window interactive while visible.
- **Dragging**: instead of CSS `-webkit-app-region: drag` (which swallows hover/right-click),
  the renderer sends pointer deltas over IPC and main calls `win.setPosition()` — reliable
  even under click-through mode, and it gives us exact coordinates for the star trail.
- **Settings flow**: single source of truth mirrored between main (native opacity, tray menu)
  and renderer (CSS variables `--sheep-scale`, `--bubble-font-*`) via `settings:set` /
  `settings:changed` IPC events.
- **Hotkey**: `Ctrl+Shift+Space` reads the clipboard in main and pushes it to the renderer
  (`ai:clipboard-request`). Step 3 replaces the stub bubble with a real AI answer.
- **Tray**: Show/Hide, Ask AI, mini-game launcher (stub event), RU/EN language toggle, Quit.
  Sliders for scale/transparency/font will be added as a proper Settings window/panel in Step 2
  (native tray menus can't host sliders).

Copyright (c) 2026 Elena Fomina. All rights reserved.