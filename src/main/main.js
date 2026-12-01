/* ============================================================
   CloudSheep — Main Electron Process
   Responsibilities (Step 1):
   - Transparent, frameless, always-on-top, click-through window
   - System tray with settings menu scaffolding
   - IPC bridge (preload) for renderer <-> main communication
   - Global hotkey scaffold (Ctrl+Shift+Space -> clipboard to AI)
   ============================================================ */

const { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, clipboard, screen, shell } = require('electron');
const path = require('path');
const { getTrayIcon } = require('./trayIcon'); // generates a pastel sheep PNG at runtime (no binary assets needed)
const { askAI } = require('./ai');              // Step 3: Ollama / Groq / HuggingFace backend

const isDev = process.env.NODE_ENV === 'development';
const DEV_URL = 'http://localhost:5173';
const PROD_FILE = path.join(__dirname, '../../dist/index.html');

// BUG-4: never show the default Electron menu (File/Edit/View/Window/Help)
Menu.setApplicationMenu(null);

// Window is larger than the sheep so bubbles / star trails have room to render.
const WIN_W = 520;
const WIN_H = 500;

let settingsWindow = null;
const SETTINGS_W = 400;
const SETTINGS_H = 520;

let mainWindow = null;
let tray = null;

/* ------------------------------------------------------------
   Settings store (persisted via localStorage on the renderer;
   main keeps an in-memory copy for the tray menu & window opts)
------------------------------------------------------------- */
const settings = {
  scale: 1.0,          // sheep size multiplier
  opacity: 0.95,       // 0.1 .. 1.0
  fontFamily: 'Segoe UI',
  fontSize: 14,        // px
  language: 'ru',      // 'ru' | 'en'
  aiEndpoint: 'http://localhost:11434', // Ollama default
  aiModel: 'llama3.2',
  apiKey: '',                 // Groq / HuggingFace free-tier key (optional)
};

function createWindow() {
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    // Start floating in the center of the desktop
    x: Math.round((sw - WIN_W) / 2),
    y: Math.round((sh - WIN_H) / 2),
    frame: false,                 // frameless
    transparent: true,            // no background — only the sheep is visible
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: true,                // we drag via renderer + setPosition for click-through reliability
    skipTaskbar: true,            // pet apps don't clutter the taskbar
    alwaysOnTop: true,
    focusable: true,              // needed for context menu / typing later
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,     // security: renderer cannot touch Node directly
      nodeIntegration: false,
      sandbox: false,             // preload uses fs-free APIs only; keep flexible for later steps
    },
  });

  // Float above fullscreen-ish apps too.
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // IMPORTANT: start fully click-through. The renderer toggles this OFF
  // only when the pointer is over the sheep or a speech bubble.
  setClickThrough(true);

  if (isDev) {
    mainWindow.loadURL(DEV_URL);
    // DevTools opens detached so it doesn't steal the transparent window area.
    // mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(PROD_FILE);
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.on('closed', () => { mainWindow = null; });
}

function createSettingsWindow() {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  settingsWindow = new BrowserWindow({
    width: SETTINGS_W,
    height: SETTINGS_H,
    x: Math.round((sw - SETTINGS_W) / 2),
    y: Math.round((sh - SETTINGS_H) / 2),
    frame: true,
    transparent: false,
    backgroundColor: '#ffffff',
    hasShadow: true,
    resizable: false,
    movable: true,
    skipTaskbar: false,
    alwaysOnTop: true,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  // BUG-4: hide native menu bar in the settings window
  settingsWindow.setMenuBarVisibility(false);
  settingsWindow.autoHideMenuBar = true;
  Menu.setApplicationMenu(null);

  if (isDev) {
    settingsWindow.loadURL(DEV_URL + '?settings=1');
  } else {
    // loadFile supports a query object — dist/index.html?settings=1
    settingsWindow.loadFile(PROD_FILE, { search: 'settings=1' });
  }
  settingsWindow.once('ready-to-show', () => settingsWindow.show());
  settingsWindow.on('closed', () => { settingsWindow = null; });
}

/* ------------------------------------------------------------
   Click-through handling
   Windows WS_EX_TRANSPARENT | WS_EX_LAYERED via setIgnoreMouseEvents.
   When ignoring, we must forward mousemove so the renderer can
   detect hover-over-sheep and re-enable interactivity.
------------------------------------------------------------- */
function setClickThrough(ignore) {
  if (!mainWindow) return;
  if (ignore) {
    // forward:true => renderer still receives mousemove events
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
}

ipcMain.on('window:set-click-through', (_e, ignore) => setClickThrough(!!ignore));

/* ------------------------------------------------------------
   Dragging: renderer tracks pointer deltas and asks main to move
   the actual OS window (works even while mostly click-through).
------------------------------------------------------------- */
ipcMain.on('window:move-by', (_e, dx, dy) => {
  if (!mainWindow) return;
  const [x, y] = mainWindow.getPosition();
  mainWindow.setPosition(Math.round(x + dx), Math.round(y + dy));
});

ipcMain.handle('window:get-bounds', () => {
  if (!mainWindow) return null;
  const [x, y] = mainWindow.getPosition();
  return { x, y, width: WIN_W, height: WIN_H };
});

/* ------------------------------------------------------------
   Settings sync (tray sliders <-> renderer Zustand store)
------------------------------------------------------------- */
ipcMain.handle('settings:get', () => settings);

ipcMain.on('settings:set', (_e, patch) => {
  Object.assign(settings, patch);
  applySettingsToWindow();
  if (mainWindow) mainWindow.webContents.send('settings:changed', settings);
  rebuildTrayMenu();
});

/* ------------------------------------------------------------
Settings open: Feature-1 / BUG-2 / BUG-3 — settings now live in a
dedicated, screen-centered BrowserWindow instead of an in-window
overlay that clipped the sheep (glow + legs) and followed its pos.
------------------------------------------------------------- */
ipcMain.on('settings:open', () => {
  createSettingsWindow();
});

function applySettingsToWindow() {
  if (!mainWindow) return;
  // прозрачность теперь только через CSS в renderer (App.jsx)
}

/* ------------------------------------------------------------
   AI request pipeline (Step 3: REAL).
   Flow: hotkey / context menu -> read clipboard -> renderer shows
   "thinking" emotion + loading bubble -> main calls src/main/ai.js
   (Ollama / Groq / HuggingFace) -> result pushed into cloud bubble.
------------------------------------------------------------- */
let aiBusy = false;

async function triggerAskAI() {
  const text = clipboard.readText();
  if (!mainWindow) return;
  mainWindow.show();
  setClickThrough(false); // let user interact with the bubble

  if (aiBusy) return; // debounce — one thought at a time
  aiBusy = true;

  // Renderer switches to 'thinking' + shows "…" bubble immediately
  mainWindow.webContents.send('ai:state', { phase: 'thinking' });

  try {
    const result = await askAI(text, settings);
    mainWindow.webContents.send('ai:state', {
      phase: 'answer',
      emotion: result.emotion,
      message: result.message,
      ok: result.ok,
      source: result.source,
    });
  } catch (err) {
    console.error('[CloudSheep][ai] unexpected:', err);
    mainWindow.webContents.send('ai:state', {
      phase: 'answer', emotion: 'scared', ok: false,
      message: settings.language === 'en'
        ? '🥺 Something went wrong inside my fluffy brain.'
        : '🥺 Что-то пошло не так в моей пушистой голове.',
    });
  } finally {
    aiBusy = false;
  }
}

// Renderer can request an explicit "Ask AI" (from the context menu)
ipcMain.on('ai:ask', triggerAskAI);

// Direct prompt from the renderer (e.g. "Test AI" button in settings panel).
// Accepts either a plain string or { ping: true } for a lightweight probe.
ipcMain.handle('ai:ask-backend', async (_e, payload) => {
  const isPing = payload && typeof payload === 'object' && payload.ping;
  const prompt = isPing ? 'ping' : String(payload || '');
  return askAI(prompt, settings);
});

/* ------------------------------------------------------------
   System Tray
------------------------------------------------------------- */
function createTray() {
  tray = new Tray(getTrayIcon());
  tray.setToolTip('CloudSheep — Сахарная Овечка');
  rebuildTrayMenu();
}

function rebuildTrayMenu() {
  if (!tray) return;
  const lang = settings.language;
  const t = {
    show:   lang === 'ru' ? 'Показать овечку' : 'Show sheep',
    hide:   lang === 'ru' ? 'Спрятать овечку' : 'Hide sheep',
    ask:    lang === 'ru' ? 'Спросить ИИ (Ctrl+Shift+Space)' : 'Ask AI (Ctrl+Shift+Space)',
    game:   lang === 'ru' ? 'Мини-игра: Поймай звезду' : 'Mini-game: Catch the Star',
    settings: lang === 'ru' ? 'Настройки…' : 'Settings…',
    ru: '🇷🇺 Русский',
    en: '🇬🇧 English',
    quit:   lang === 'ru' ? 'Выход' : 'Quit',
  };

  const menu = Menu.buildFromTemplate([
    {
      label: t.show,
      click: () => { if (mainWindow) { mainWindow.show(); setClickThrough(false); } },
    },
    {
      label: t.hide,
      click: () => { if (mainWindow) mainWindow.hide(); },
    },
    { label: t.ask, click: triggerAskAI },
    {
      label: t.settings,
      click: () => createSettingsWindow(),
    },
    {
      label: t.game,
      click: () => mainWindow && mainWindow.webContents.send('game:open'),
    },
    { type: 'separator' },
    {
      label: `Language / Язык: ${lang.toUpperCase()}`,
      submenu: [
        { label: t.ru, click: () => ipcMain.emit('settings:set', {}, { language: 'ru' }) },
        { label: t.en, click: () => ipcMain.emit('settings:set', {}, { language: 'en' }) },
      ],
    },
    { type: 'separator' },
    {
      label: t.quit,
      click: () => appQuit(),
    },
  ]);
  tray.setContextMenu(menu);
}

/* ------------------------------------------------------------
   Feature-4: graceful fade-out before quitting from the tray
------------------------------------------------------------- */
let quitting = false;
function appQuit() {
  if (quitting) return;
  quitting = true;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('quit:fade');
    setTimeout(() => app.quit(), 500); // let the CSS fade finish
  } else {
    app.quit();
  }
}

/* ------------------------------------------------------------
   App lifecycle
------------------------------------------------------------- */
// Single instance — the pet should never multiply 🙂
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => mainWindow && mainWindow.show());

  app.whenReady().then(() => {
    createWindow();
    createTray();
    globalShortcut.register('CommandOrControl+Shift+Space', triggerAskAI);
  });

  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => app.quit()); // pet lives only while running (Windows target)
}
