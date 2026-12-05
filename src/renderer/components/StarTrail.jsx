/* ============================================================
   CloudSheep — StarTrail.jsx (Step 2)
   Glowing fading stars spawned at pointer position while the
   sheep is being dragged. Pure Framer Motion, self-pruning.
============================================================ */
import React, { useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSheepStore } from '../store.js';

const COLORS = ['#FFE28A', '#FFB7CF', '#E6D7FF', '#D9F7EC', '#FFFFFF'];
const MAX_STARS = 26;

let starId = 0;

export function useStarTrail() {
  const starsRef = useRef([]);
  const [, force] = React.useReducer((n) => n + 1, 0);
  const lastSpawn = useRef(0);

  const spawn = useCallback((x, y, origin) => {
  const now = performance.now();
  if (now - lastSpawn.current < 45) return;
  lastSpawn.current = now;
  const star = {
    id: ++starId,
    x, y,
    ox: origin ? origin.x : 0,   // ⭐ где было окно в момент рождения
    oy: origin ? origin.y : 0,
    size: 8 + Math.random() * 12,
    rot: Math.random() * 360,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  };
  starsRef.current = [...starsRef.current.slice(-(MAX_STARS - 1)), star];
  force();
}, []);

  const remove = useCallback((id) => {
    starsRef.current = starsRef.current.filter((s) => s.id !== id);
    force();
  }, []);

  return { stars: starsRef.current, spawn, remove };
}

/* five-point star path generator */
function starPath(r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

export default function StarTrail({ stars, onDone, moved = { x: 0, y: 0 } }) {
  const dragging = useSheepStore((s) => s.isDragging);
  const mx = moved.x;
  const my = moved.y;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      <AnimatePresence>
        {stars.map((s) => (
          <motion.svg
            key={s.id}
            width={s.size * 2}
            height={s.size * 2}
            viewBox={`${-s.size} ${-s.size} ${s.size * 2} ${s.size * 2}`}
            className="absolute"
            style={{
              left: s.x - (mx - s.ox) - s.size,
              top: s.y - (my - s.oy) - s.size,
              filter: `drop-shadow(0 0 6px ${s.color})`,
            }}
            initial={{ opacity: 0.95, scale: 0.4, rotate: s.rot, y: 0 }}
            animate={{
              opacity: 0,
              scale: [0.4, 1.15, 0.7],
              rotate: s.rot + 80,
              y: dragging ? 14 : 26,
            }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            onAnimationComplete={() => onDone(s.id)}
          >
            <path d={starPath(s.size)} fill={s.color} />
          </motion.svg>
        ))}
      </AnimatePresence>
    </div>
  );
}
