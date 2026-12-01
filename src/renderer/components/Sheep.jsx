/* ============================================================
   CloudSheep — Sheep.jsx (Step 2)
   Cotton-candy SVG sheep with 4 emotion faces, animated with
   Framer Motion: gentle breathing/float idle, wobble on drag,
   blink cycles, Zzz particles when sleepy.
============================================================ */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSheepStore } from '../store.js';

/* ---------- emotion face variants ---------- */
function Face({ emotion }) {
  const ink = '#5A465A';
  switch (emotion) {
    case 'thinking':
      return (
        <g>
          {/* looking up-left, small o-mouth */}
          <circle cx="83" cy="49" r="3" fill={ink} />
          <circle cx="97" cy="49" r="3" fill={ink} />
          <circle cx="84" cy="48" r="1" fill="#fff" />
          <circle cx="98" cy="48" r="1" fill="#fff" />
          <ellipse cx="90" cy="61" rx="3" ry="4" fill={ink} />
          {/* floating thought dot */}
          <circle cx="118" cy="30" r="2.5" fill="#E6D7FF" />
          <circle cx="125" cy="22" r="4" fill="#E6D7FF" />
        </g>
      );
    case 'sleepy':
      return (
        <g>
          {/* closed happy arcs */}
          <path d="M79 52 Q83 56 87 52" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M93 52 Q97 56 101 52" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M86 61 Q90 63 94 61" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'scared':
      return (
        <g>
          {/* wide eyes + wavy mouth */}
          <circle cx="83" cy="51" r="4.5" fill="#fff" stroke={ink} strokeWidth="1.6" />
          <circle cx="97" cy="51" r="4.5" fill="#fff" stroke={ink} strokeWidth="1.6" />
          <circle cx="83" cy="52" r="1.8" fill={ink} />
          <circle cx="97" cy="52" r="1.8" fill={ink} />
          <path d="M84 62 q3 -3 6 0 q3 3 6 0" stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* sweat drop */}
          <path d="M112 40 q3 5 0 7 q-3 -2 0 -7" fill="#BDE7FF" />
        </g>
      );
    default: // happy
      return (
        <g>
          <circle cx="83" cy="52" r="2.6" fill={ink} />
          <circle cx="97" cy="52" r="2.6" fill={ink} />
          <path d="M85 60 Q90 64 95 60" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

/* ---------- main component ---------- */
export default function Sheep() {
  const emotion = useSheepStore((s) => s.emotion);
  const isDragging = useSheepStore((s) => s.isDragging);

  const idle = isDragging
    ? { rotate: [0, -3, 3, 0], transition: { duration: 0.4 } }
    : { y: [0, -9, 0], rotate: [-1.2, 1.2, -1.2], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } };

  return (
    <motion.div
      className="candy-glow relative"
      animate={idle}
      initial={{ scale: 0.9, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      style={{ width: 180, height: 140 }}
    >
      <svg width="180" height="140" viewBox="0 0 180 140" aria-label="CloudSheep">
        {/* legs */}
        <rect x="60" y="105" width="9" height="22" rx="4" fill="#C9B6D9" />
        <rect x="108" y="105" width="9" height="22" rx="4" fill="#C9B6D9" />

        {/* fluffy cotton-candy body: overlapping pastel circles */}
        <g fill="#FFF8FA" stroke="#FFD9E8" strokeWidth="2">
          <circle cx="60" cy="75" r="30" />
          <circle cx="90" cy="60" r="34" />
          <circle cx="120" cy="75" r="30" />
          <circle cx="75" cy="90" r="26" />
          <circle cx="105" cy="90" r="26" />
        </g>
        {/* candy swirl accents */}
        <g stroke="#FFD9E8" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8">
          <path d="M70 68 q6 -6 12 0" />
          <path d="M96 82 q6 -6 12 0" />
          <path d="M82 95 q5 -5 10 0" />
        </g>

        {/* head */}
        <ellipse cx="90" cy="52" rx="20" ry="17" fill="#F6E3FF" stroke="#E6D7FF" strokeWidth="2" />
        {/* ears */}
        <ellipse cx="70" cy="48" rx="7" ry="4" fill="#FFB7CF" transform="rotate(-25 70 48)" />
        <ellipse cx="110" cy="48" rx="7" ry="4" fill="#FFB7CF" transform="rotate(25 110 48)" />

        {/* blush */}
        <circle cx="78" cy="58" r="3.5" fill="#FFB7CF" opacity="0.7" />
        <circle cx="102" cy="58" r="3.5" fill="#FFB7CF" opacity="0.7" />

        {/* emotion-reactive face (cross-fade) */}
        <AnimatePresence mode="wait">
          <motion.g
            key={emotion}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Face emotion={emotion} />
          </motion.g>
        </AnimatePresence>
      </svg>

      {/* sleepy Zzz particles */}
      <AnimatePresence>
        {emotion === 'sleepy' && !isDragging && (
          <motion.span
            className="absolute -top-2 right-2 text-candy-lilac font-bold select-none"
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 0], y: -26, scale: 1.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
          >
            z<span className="text-xs">z</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
