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

const SHEEP_BOX = { w: 200, h: 170 }; // interactive area inside the 420x360 window

export default function App() {
  const { t, i18n } = useTranslation();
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
    window.api?.onSettingsOpen?.(() => { setUI({ settingsOpen: true }); window.api?.setClickThrough(false); });
  }, [i18n.language]);

  /* ---------- hit-testing & click-through ---------- */
  const overInteractive = useCallback((e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const x = e.clientX, y = e.clientY;
  const sc = useSheepStore.getState().scale;
  
  const boxW = SHEEP_BOX.w * sc;
  const boxH = SHEEP_BOX.h * sc;
  
  const BOTTOM = 24;  // = bottom-6 из JSX (6 * 4px)
  const cx = r.width / 2;
  const cy = r.height - BOTTOM - boxH / 2;
  
  const overSheep =
    Math.abs(x - cx) < boxW / 2 && Math.abs(y - cy) < boxH / 2;
  
  const overBubble =
    useSheepStore.getState().bubbleText && y < 150 && Math.abs(x - cx) < 175;
  
  const ui = useSheepStore.getState();
  const anyPanel = ui.menuOpen || ui.settingsOpen || ui.gameOpen;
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

      {/* Sheep anchored bottom-center */}
      <div
        className="absolute left-1/2 bottom-6 cursor-grab active:cursor-grabbing"
        style={{ transform: `translateX(-50%) scale(${scale})`, opacity }}
      >
        <Sheep />
      </div>

      {/* Cloud speech bubble */}
      <CloudBubble />

      {/* Right-click menu */}
      <ContextMenu pos={menuPos} />

      {/* Settings & mini-game overlays */}
      <SettingsPanel />
      <MiniGame />
    </div>
  );
}
