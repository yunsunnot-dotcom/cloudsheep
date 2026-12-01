/* ============================================================
   CloudSheep — Preload (secure IPC bridge)
   Exposes a minimal, whitelisted `window.api` to the React renderer.
   ============================================================ */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // --- Window control ---
  setClickThrough: (ignore) => ipcRenderer.send('window:set-click-through', ignore),
  moveBy: (dx, dy) => ipcRenderer.send('window:move-by', dx, dy),
  getBounds: () => ipcRenderer.invoke('window:get-bounds'),

  // --- Settings ---
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.send('settings:set', patch),
  onSettingsChanged: (cb) =>
    ipcRenderer.on('settings:changed', (_e, s) => cb(s)),

  // --- AI pipeline (Step 3: real backend in main process) ---
  askAI: () => ipcRenderer.send('ai:ask'),
  askBackend: (prompt) => ipcRenderer.invoke('ai:ask-backend', prompt),
  onAIState: (cb) =>
    ipcRenderer.on('ai:state', (_e, state) => cb(state)),

  // --- Mini-games ---
  onGameOpen: (cb) => ipcRenderer.on('game:open', () => cb()),
  onSettingsOpen: (cb) => ipcRenderer.on('settings:open', () => cb()),
  // Feature-1: ask main to open/focus the standalone settings window
  openSettingsWindow: () => ipcRenderer.send('settings:open'),

  // --- Feature-4: graceful quit fade-out ---
  onQuitFade: (cb) => ipcRenderer.on('quit:fade', () => cb()),
});
