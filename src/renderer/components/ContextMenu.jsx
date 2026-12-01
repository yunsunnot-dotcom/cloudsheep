/* ============================================================
   CloudSheep — ContextMenu.jsx (Step 2)
   Right-click on the sheep: Ask AI / Change Emotion / Settings / Quit
============================================================ */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSheepStore } from '../store.js';

export default function ContextMenu({ pos }) {
  const { t } = useTranslation();
  const open = useSheepStore((s) => s.menuOpen);
  const setUI = useSheepStore((s) => s.setUI);
  const cycleEmotion = useSheepStore((s) => s.cycleEmotion);
  const showBubble = useSheepStore((s) => s.showBubble);
  const emotion = useSheepStore((s) => s.emotion);

  const close = () => setUI({ menuOpen: false });

  const items = [
    { icon: '🧠', label: t('menu.ask'), closeAfter: false, action: () => { window.api?.askAI(); } },
    {
      icon: '🎭', label: t('menu.emotion'), closeAfter: false,
      hint: t(`emotions.${emotion}`),
      action: () => {
        cycleEmotion();
        const next = useSheepStore.getState().emotion;
        showBubble(`🎭 ${t(`emotions.${next}`)}`, 2500);
      },
    },
    // Feature-1: settings now open in a dedicated BrowserWindow (main.js)
    { icon: '⚙️', label: t('menu.settings'), closeAfter: true, action: () => window.api?.openSettingsWindow?.() },
    { icon: '⭐', label: t('menu.game'), closeAfter: true, action: () => setUI({ gameOpen: true }) },
    { icon: '👋', label: t('menu.quit'), closeAfter: true, danger: true, action: () => window.close() },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* invisible backdrop to catch outside clicks */}
          <div className="absolute inset-0 z-30" onClick={close} onContextMenu={(e) => { e.preventDefault(); close(); }} />
          <motion.ul
            className="absolute z-40 min-w-[210px] rounded-2xl bg-candy-white/97 border-2 border-candy-pink
                       shadow-xl py-2 px-1.5 text-candy-ink backdrop-blur-sm"
            style={{ left: Math.min(pos.x, 200), top: Math.min(pos.y, 220), fontSize: 'var(--bubble-font-size)' }}
            initial={{ opacity: 0, scale: 0.85, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          >
            {items.map((it) => (
              <li key={it.label}>
                <button
                  className={`w-full flex items-center gap-2 rounded-xl px-3 py-1.5 text-left
                              hover:bg-candy-lilac/50 transition-colors
                              ${it.danger ? 'text-rose-500 hover:bg-rose-100' : ''}`}
                  onClick={() => { it.action(); if (it.closeAfter) close(); else close(); }}
                >
                  <span>{it.icon}</span>
                  <span className="flex-1">{it.label}</span>
                  {it.hint && <span className="text-xs opacity-60">{it.hint}</span>}
                </button>
              </li>
            ))}
          </motion.ul>
        </>
      )}
    </AnimatePresence>
  );
}
