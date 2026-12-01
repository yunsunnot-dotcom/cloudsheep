/* ============================================================
   CloudSheep — Zustand store (Step 2)
   Emotion state machine + settings + UI panels.
   Persisted to localStorage so the sheep remembers who she is.
============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const EMOTIONS = ['happy', 'thinking', 'sleepy', 'scared'];
export const FONTS = ['Segoe UI', 'Comfortaa', 'Nunito', 'Comic Sans MS', 'Georgia', 'monospace'];

let bubbleTimer = null;

export const useSheepStore = create(
  persist(
    (set, get) => ({
      /* ---- visual settings (mirrored with main process) ---- */
      scale: 1.0,
      opacity: 0.95,
      fontFamily: 'Segoe UI',
      fontSize: 14,
      language: 'ru',
      aiEndpoint: 'http://localhost:11434',
      aiModel: 'llama3.2',
      apiKey: '', // Groq / HuggingFace free-tier key (kept in main process too)

      /* ---- emotion engine ---- */
      emotion: 'happy', // happy | thinking | sleepy | scared
      setEmotion: (emotion) => set({ emotion }),
      cycleEmotion: () => {
        const cur = get().emotion;
        const next = EMOTIONS[(EMOTIONS.indexOf(cur) + 1) % EMOTIONS.length];
        set({ emotion: next });
      },

      /* ---- speech bubble ---- */
      bubbleText: null,
      showBubble: (text, ms = 6000) => {
        clearTimeout(bubbleTimer);
        set({ bubbleText: text });
        if (ms > 0) bubbleTimer = setTimeout(() => set({ bubbleText: null }), ms);
      },
      hideBubble: () => { clearTimeout(bubbleTimer); set({ bubbleText: null }); },

      /* ---- transient UI ---- */
      isDragging: false,
      menuOpen: false,
      settingsOpen: false,
      gameOpen: false,
      setUI: (patch) => set(patch),

      /* ---- settings mutation (syncs tray / native window opacity) ---- */
      setSetting: (patch) => {
        set(patch);
        window.api?.setSettings(patch);
      },
      setInteraction: (dragging) => set({ isDragging: dragging }),
    }),
    {
      name: 'cloudsheep-settings',
      partialize: (s) => ({
        scale: s.scale, opacity: s.opacity, fontFamily: s.fontFamily,
        fontSize: s.fontSize, language: s.language,
        aiEndpoint: s.aiEndpoint, aiModel: s.aiModel, apiKey: s.apiKey,
        emotion: s.emotion,
      }),
    }
  )
);
