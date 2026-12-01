/* ============================================================
   CloudSheep — SettingsPanel.jsx
   Two render modes:
   • standalone (Feature-1 / BUG-2/3/4): rendered inside a dedicated,
     screen-centered BrowserWindow loaded with ?settings=1. No overlay,
     no AnimatePresence, never clips the sheep's glow or legs.
   • legacy overlay mode: kept for fallback in-window rendering.
   BUG-5 fixed: `testing` / `testConnection` are now real.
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

export default function SettingsPanel({ standalone = false }) {
  const { t, i18n } = useTranslation();
  const open = useSheepStore((s) => s.settingsOpen);
  const setUI = useSheepStore((s) => s.setUI);
  const s = useSheepStore();
  const [savedFlash, setSavedFlash] = useState(false);

  /* BUG-5 FIX: "Test AI" button state + handler (were undefined before) */
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { ok, text }
  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // lightweight connectivity probe (no full generation)
      const res = await window.api?.askBackend?.({ ping: true });
      if (res && res.ok !== false) {
        setTestResult({ ok: true, text: t('ai.testOk', { source: res.source || 'AI' }) });
      } else {
        setTestResult({ ok: false, text: t('ai.testFail', { error: res?.message || '—' }) });
      }
    } catch (err) {
      setTestResult({ ok: false, text: t('ai.testFail', { error: String(err?.message || err) }) });
    } finally {
      setTesting(false);
    }
  };

  /* debounce the "Saved ✓" flash */
  useEffect(() => {
    if (!savedFlash) return;
    const id = setTimeout(() => setSavedFlash(false), 1200);
    return () => clearTimeout(id);
  }, [savedFlash]);

  const patch = (p) => { s.setSetting(p); setSavedFlash(true); };

  if (!open && !standalone) return null;

  /* ---------- shared form body ---------- */
  const body = (
    <>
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

      {/* BUG-5 FIXED: working "Test AI" connection button */}
      <button
        className="candy-chip w-full mb-2 disabled:opacity-50"
        disabled={testing}
        onClick={testConnection}
      >
        {testing ? t('settings.testing') : `📡 ${t('settings.testAi')}`}
      </button>
      {testResult && (
        <div className={`text-[11px] mb-2 ${testResult.ok ? 'text-emerald-600' : 'text-rose-500'}`}>
          {testResult.text}
        </div>
      )}

      <div className="text-right text-xs h-4 text-emerald-500">
        {savedFlash ? t('settings.save') : ''}
      </div>
    </>
  );

  /* ---------- Feature-1: standalone window rendering ---------- */
  if (standalone) {
    return (
      <div
        className="w-full h-full overflow-y-auto bg-white text-candy-ink p-4"
        style={{ fontFamily: `'${s.fontFamily}', sans-serif`, fontSize: `${s.fontSize}px` }}
      >
        <h2 className="text-lg font-bold mb-3 text-candy-pink-dark">☁️ {t('settings.title')}</h2>
        {body}
      </div>
    );
  }

  /* ---------- legacy in-window overlay (fallback) ---------- */
  return (
    <AnimatePresence>
      {open && (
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
            {body}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
