/* ============================================================
   CloudSheep — SettingsPanel.jsx (Step 2)
   In-window pastel panel: scale / opacity / font family+size /
   language / AI endpoint & model. Persists via Zustand + main.
============================================================ */
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSheepStore, FONTS } from '../store.js';

function Slider({ label, value, min, max, step, onChange, fmt }) {
  return (
    <label className="block mb-3">
      <div className="flex justify-between text-xs opacity-70 mb-1">
        <span>{label}</span>
        <span>{fmt ? fmt(value) : value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="candy-range w-full"
      />
    </label>
  );
}

export default function SettingsPanel() {
  const { t, i18n } = useTranslation();
  const open = useSheepStore((s) => s.settingsOpen);
  const setUI = useSheepStore((s) => s.setUI);
  const s = useSheepStore();
  const [savedFlash, setSavedFlash] = useState(false);

  /* debounce-sync to main (window opacity etc.) */
  useEffect(() => {
    if (!savedFlash) return;
    const id = setTimeout(() => setSavedFlash(false), 1200);
    return () => clearTimeout(id);
  }, [savedFlash]);

  const patch = (p) => { s.setSetting(p); setSavedFlash(true); };

  if (!open) {
    return null;
  }

  return (
    <AnimatePresence>
  <motion.div
    className="absolute inset-0 z-50 flex items-center justify-center bg-black/10 pointer-events-none"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    onClick={() => setUI({ settingsOpen: false })}
  >
    <motion.div
      className="w-[330px] max-h-[330px] overflow-y-auto rounded-3xl bg-candy-white/98 border-2 border-candy-pink shadow-2xl p-4 text-candy-ink pointer-events-auto"
      style={{ fontSize: 'var(--bubble-font-size)', fontFamily: 'var(--bubble-font-family)' }}
      initial={{ scale: 0.8, y: 20, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.85, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      onClick={(e) => e.stopPropagation()}
    >

          <Slider label={t('settings.scale')} value={s.scale} min={0.5} max={2} step={0.05}
                  onChange={(v) => patch({ scale: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label={t('settings.opacity')} value={s.opacity} min={0.1} max={1} step={0.05}
                  onChange={(v) => patch({ opacity: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label={t('settings.fontSize')} value={s.fontSize} min={10} max={24} step={1}
                  onChange={(v) => patch({ fontSize: v })} fmt={(v) => `${v}px`} />

          <label className="block mb-3">
            <div className="text-xs opacity-70 mb-1">{t('settings.fontFamily')}</div>
            <select
              className="candy-input w-full"
              value={s.fontFamily}
              onChange={(e) => patch({ fontFamily: e.target.value })}
            >
              {FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
            </select>
          </label>

          <label className="block mb-3">
            <div className="text-xs opacity-70 mb-1">{t('settings.language')}</div>
            <div className="flex gap-2">
              {['ru', 'en'].map((lng) => (
                <button
                  key={lng}
                  className={`candy-chip flex-1 ${s.language === lng ? 'active' : ''}`}
                  onClick={() => { patch({ language: lng }); i18n.changeLanguage(lng); }}
                >
                  {lng === 'ru' ? '🇷🇺 Русский' : '🇬🇧 English'}
                </button>
              ))}
            </div>
          </label>

          <label className="block mb-2">
            <div className="text-xs opacity-70 mb-1">{t('settings.aiEndpoint')}</div>
            <input
              className="candy-input w-full"
              value={s.aiEndpoint}
              onChange={(e) => patch({ aiEndpoint: e.target.value })}
              placeholder="http://localhost:11434"
            />
          </label>
          <label className="block mb-2">
            <div className="text-xs opacity-70 mb-1">{t('settings.aiModel')}</div>
            <input
              className="candy-input w-full"
              value={s.aiModel}
              onChange={(e) => patch({ aiModel: e.target.value })}
              placeholder="llama3.2 / llama-3.1-8b-instant"
            />
          </label>
          <label className="block mb-2">
            <div className="text-xs opacity-70 mb-1">{t('settings.apiKey')}</div>
            <input
              className="candy-input w-full"
              type="password"
              value={s.apiKey}
              onChange={(e) => patch({ apiKey: e.target.value })}
              placeholder="gsk_… / hf_…"
            />
            <div className="text-[10px] opacity-50 mt-1">{t('settings.apiKeyHint')}</div>
          </label>

          {/* TODO: тестирование ИИ — добавить позже
        <button
          className="candy-chip w-full mb-2 disabled:opacity-50"
          disabled={testing}
          onClick={testConnection}
        >
          {testing ? t('settings.testing') : `📡 ${t('settings.testAi')}`}
        </button>
        */}

          <div className="text-right text-xs h-4 text-emerald-500">
            {savedFlash ? t('settings.save') : ''}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
