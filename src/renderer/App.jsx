/* ============================================================
   CloudSheep — App.jsx (Step 2)
   Orchestrates: click-through, drag + star trail, right-click
   context menu, cloud bubble, settings panel, mini-game stub.
============================================================ */
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Sheep from './components/Sheep.jsx';
import CloudBubble from './components/CloudBubble.jsx';
import ContextMenu from './components/ContextMenu.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import MiniGame from './components/MiniGame.jsx';
import StarTrail, { useStarTrail } from './components/StarTrail.jsx';
import { useSheepStore } from './store.js';

const SHEEP_BOX = { w: 200, h: 170 }; // base (unscaled) interactive area of the sheep
const SHEEP_BOTTOM = 24;              // px from window bottom edge — matches `bottom-6` in JSX

export default function App() {
  const { t, i18n } = useTranslation();

  /* ---------- BUG-4 / Feature-1: settings runs in its own window ----------
     If this renderer was loaded with ?settings=1 it is the standalone
     settings BrowserWindow — render ONLY the panel. This early return is
     placed before all hooks so the sheep hooks never mount there. */
  if (new URLSearchParams(window.location.search).get('settings') === '1') {
    return <SettingsPanel standalone />;
  }

  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const [menuPos, setMenuPos] = useState({ x: 110, y: 90 });

  const scale = useSheepStore((s) => s.scale);
  const opacity = useSheepStore((s) => s.opacity);
  const fontFamily = useSheepStore((s) => s.fontFamily);
  const fontSize = useSheepStore((s) => s.fontSize);
  const language = useSheepStore((s) => s.language);
  const showBubble = useSheepStore((s) => s.showBubble);
  const setUI = useSheepStore((s) => s.setUI);
  const setInteraction = useSheepStore((s) => s.setInteraction);

  const trail = useStarTrail();

  /* ---------- boot: sync settings with main process ---------- */
  useEffect(() => {
    window.api?.getSettings().then((mainS) => {
      if (!mainS) return;
      // renderer localStorage wins for cosmetic fields; keep endpoint in sync
      const local = useSheepStore.getState();
      local.setSetting({ aiEndpoint: local.aiEndpoint || mainS.aiEndpoint });
    });
    window.api?.onSettingsChanged?.((mainS) => {
      // tray-driven changes (language toggle etc.)
      if (mainS.language && mainS.language !== useSheepStore.getState().language) {
        useSheepStore.getState().setSetting({ language: mainS.language });
        i18n.changeLanguage(mainS.language);
      }
    });
  }, []);

  /* language <-> i18n */
  useEffect(() => { i18n.changeLanguage(language); }, [language]);

  /* ---------- hotkey / tray -> AI pipeline (Step 3: real) ---------- */
  useEffect(() => {
    // Main process drives the request; renderer only reflects state.
    window.api?.onAIState?.(({ phase, emotion, message, ok }) => {
      const st = useSheepStore.getState();
      if (phase === 'thinking') {
        st.setEmotion('thinking');
        st.showBubble(`🤔 ${t('ai.thinking')}`, 0); // sticky until answer arrives
        return;
      }
      if (phase === 'answer') {
        if (emotion) st.setEmotion(emotion);
        st.showBubble(message, ok === false ? 9000 : 12000);
        // gentle return to happy after a while (unless sleepy/scared persist is fun too)
        setTimeout(() => {
          const cur = useSheepStore.getState().emotion;
          if (cur === 'thinking') useSheepStore.getState().setEmotion('happy');
        }, 8000);
      }
    });
    window.api?.onGameOpen?.(() => setUI({ gameOpen: true }));
    // Feature-1: settings now open as a separate BrowserWindow (main.js);
    // the legacy 'settings:open' IPC just focuses/creates that window.
    window.api?.onQuitFade?.(() => {
      const el = document.getElementById('sheep-wrap');
      if (el) {
        el.style.transition = 'opacity 0.5s';
        el.style.opacity = '0';
      }
      document.documentElement.style.transition = 'opacity 0.5s';
      document.body.style.transition = 'opacity 0.5s';
      document.body.style.opacity = '0';
    });
  }, [i18n.language]);

  /* ---------- hit-testing & click-through ---------- */
  const overInteractive = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;   // pointer in window-local coords
    const y = e.clientY - r.top;

    // BUG-1 FIX: the sheep box must scale with `scale` and be measured
    // from the BOTTOM edge (the sheep is anchored at bottom-6), not from
    // a magic 0.62 * height fraction — otherwise the grab zone drifts
    // while dragging / resizing.
    const sc = useSheepStore.getState().scale;
    const boxW = SHEEP_BOX.w * sc;
    const boxH = SHEEP_BOX.h * sc;

    const cx = r.width / 2;
    const cy = r.height - SHEEP_BOTTOM - boxH / 2;

    const overSheep =
      Math.abs(x - cx) < boxW / 2 && Math.abs(y - cy) < boxH / 2;

    const overBubble =
      useSheepStore.getState().bubbleText && y < 150 && Math.abs(x - cx) < 175;

    const ui = useSheepStore.getState();
    const anyPanel = ui.menuOpen || ui.gameOpen; // settings live in their own window now
    return overSheep || overBubble || anyPanel;
  }, []);

  const onMouseMove = (e) => {
    if (dragging.current) {
      const dx = e.clientX - last.current.x;
      const dy = e.clientY - last.current.y;
      last.current = { x: e.clientX, y: e.clientY };
      window.api?.moveBy(dx, dy);
      trail.spawn(e.clientX, e.clientY); // ⭐ star trail while dragged
      return;
    }
    window.api?.setClickThrough(!overInteractive(e));
  };

  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    const ui = useSheepStore.getState();
    if (ui.settingsOpen || ui.gameOpen || ui.menuOpen) return; // let panels handle their own clicks
    if (!overInteractive(e)) return;
    dragging.current = true;
    setInteraction(true);
    last.current = { x: e.clientX, y: e.clientY };
    window.api?.setClickThrough(false);
  };

  const endDrag = () => {
    dragging.current = false;
    setInteraction(false);
  };

  const onContextMenu = (e) => {
    if (!overInteractive(e)) return;
    e.preventDefault();
    setMenuPos({ x: e.clientX, y: e.clientY });
    setUI({ menuOpen: true });
    window.api?.setClickThrough(false);
  };

  /* CSS variables driven by settings */
  const cssVars = {
    ['--sheep-scale']: scale,
    ['--bubble-font-family']: `'${fontFamily}', sans-serif`,
    ['--bubble-font-size']: `${fontSize}px`,
  };

  return (
    <div
      id="sheep-root"
      className="w-full h-full relative"
      style={cssVars}
      onMouseMove={onMouseMove}
      onMouseDown={onMouseDown}
      onMouseUp={endDrag}
      onMouseLeave={() => { endDrag(); window.api?.setClickThrough(true); }}
      onContextMenu={onContextMenu}
    >
      {/* star trail layer (never intercepts clicks) */}
      <StarTrail stars={trail.stars} onDone={trail.remove} />

      {/* Sheep anchored bottom-center (Feature-6: opacity applies to the
          sheep only — never to panels/windows; Feature-4 fades this wrap) */}
      <div id="sheep-wrap" className="transition-opacity duration-500">
        <div
          className="absolute left-1/2 bottom-6 cursor-grab active:cursor-grabbing"
          style={{ transform: `translateX(-50%) scale(${scale})`, opacity }}
        >
          <Sheep />
        </div>
      </div>

      {/* Cloud speech bubble */}
      <CloudBubble />

      {/* Right-click menu */}
      <ContextMenu pos={menuPos} />

      {/* Mini-game overlay (settings live in a separate window now) */}
      <MiniGame />
    </div>
  );
}
