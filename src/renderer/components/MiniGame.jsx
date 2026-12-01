/* ============================================================
   CloudSheep — MiniGame.jsx (Step 2 stub → playable "Catch the Star")
   Opens from context menu or tray. Stars spawn randomly; click
   them before they fade. 20-second rounds, best score persisted.
============================================================ */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSheepStore } from '../store.js';

const ROUND_S = 20;
const FIELD = { w: 300, h: 240 };

let sid = 0;

export default function MiniGame() {
  const { t } = useTranslation();
  const open = useSheepStore((s) => s.gameOpen);
  const setUI = useSheepStore((s) => s.setUI);
  const setEmotion = (e) => useSheepStore.setState({ emotion: e });

  const [phase, setPhase] = useState('idle'); // idle | playing | over
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_S);
  const [stars, setStars] = useState([]);
  const [best, setBest] = useState(() => Number(localStorage.getItem('cs-best') || 0));
  const timers = useRef([]);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => clearTimers(), []);

  const spawnStar = useCallback(() => {
    const id = ++sid;
    const size = 30 + Math.random() * 26;
    setStars((prev) => [...prev.slice(-7), {
      id, size,
      x: 10 + Math.random() * (FIELD.w - size - 20),
      y: 10 + Math.random() * (FIELD.h - size - 20),
    }]);
    // star fades out on its own
    timers.current.push(setTimeout(() => setStars((p) => p.filter((s) => s.id !== id)), 1400));
  }, []);

  const start = () => {
    clearTimers();
    setScore(0); setTimeLeft(ROUND_S); setStars([]); setPhase('playing');
    setEmotion('happy');
    // spawner loop
    const loop = setInterval(spawnStar, 650);
    const clock = setInterval(() => {
      setTimeLeft((tl) => {
        if (tl <= 1) {
          clearInterval(loop); clearInterval(clock);
          setPhase('over');
          setScore((sc) => {
            if (sc > best) { setBest(sc); localStorage.setItem('cs-best', String(sc)); }
            return sc;
          });
          setEmotion(sc2emotion());
        }
        return tl - 1;
      });
    }, 1000);
    timers.current.push(loop, clock);
  };

  const sc2emotion = () => 'happy';

  const catchStar = (id) => {
    setStars((p) => p.filter((s) => s.id !== id));
    setScore((sc) => sc + 1);
  };

  const close = () => { clearTimers(); setPhase('idle'); setUI({ gameOpen: false }); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/15"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            className="rounded-3xl bg-candy-white/98 border-2 border-candy-pink shadow-2xl p-4 text-candy-ink"
            style={{ width: FIELD.w + 32, fontFamily: 'var(--bubble-font-family)', fontSize: 'var(--bubble-font-size)' }}
            initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-bold">{t('game.title')}</h3>
              <button className="w-7 h-7 rounded-full bg-candy-lilac/60 hover:bg-candy-pink" onClick={close}>✕</button>
            </div>

            {phase === 'idle' && (
              <div className="text-center py-8">
                <p className="opacity-70 mb-4">{t('game.hint')}</p>
                <button className="candy-btn" onClick={start}>{t('game.start')}</button>
              </div>
            )}

            {(phase === 'playing' || phase === 'over') && (
              <>
                <div className="flex justify-between text-sm mb-2">
                  <span>{t('game.score', { score })}</span>
                  <span>{t('game.time', { time: timeLeft })}</span>
                </div>
                <div
                  className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-candy-lilac/40 to-candy-mint/40 border border-candy-pink"
                  style={{ width: FIELD.w, height: FIELD.h }}
                >
                  <AnimatePresence>
                    {stars.map((s) => (
                      <motion.button
                        key={s.id}
                        className="absolute select-none"
                        style={{ left: s.x, top: s.y, width: s.size, height: s.size, filter: 'drop-shadow(0 0 6px #FFE28A)' }}
                        initial={{ scale: 0, rotate: -90, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        whileTap={{ scale: 1.35 }}
                        onClick={() => catchStar(s.id)}
                      >
                        ⭐
                      </motion.button>
                    ))}
                  </AnimatePresence>

                  {phase === 'over' && (
                    <motion.div
                      className="absolute inset-0 bg-candy-white/85 flex flex-col items-center justify-center gap-2"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    >
                      <span className="text-2xl">🏆</span>
                      <span className="font-bold">{t('game.score', { score })}</span>
                      <span className="text-xs opacity-60">{t('game.best', { best })}</span>
                      <button className="candy-btn mt-1" onClick={start}>{t('game.again')}</button>
                    </motion.div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
