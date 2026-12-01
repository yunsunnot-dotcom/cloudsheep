/* ============================================================
   CloudSheep — CloudBubble.jsx (Step 2)
   Cloud-shaped speech bubble for AI answers. Interactive
   (blocks click-through) while visible, springy entrance.
============================================================ */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSheepStore } from '../store.js';

export default function CloudBubble() {
  const text = useSheepStore((s) => s.bubbleText);

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          className="absolute top-2 left-1/2 z-20"
          initial={{ opacity: 0, y: 14, scale: 0.75 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          style={{ transform: 'translateX(-50%)', maxWidth: 340 }}
        >
          {/* puffy cloud body: layered rounded blobs + tail */}
          <div className="relative">
            <div
              className="cloud-body px-5 py-3 text-candy-ink whitespace-pre-wrap break-words"
              style={{
                fontFamily: `var(--bubble-font-family)`,
                fontSize: 'var(--bubble-font-size)',
                lineHeight: 1.45,
                maxHeight: 210,
                overflowY: 'auto',
              }}
            >
              {text}
            </div>
            {/* cloud bumps */}
            <div className="cloud-bump w-9 h-9 -left-3 -top-3" />
            <div className="cloud-bump w-12 h-12 left-10 -top-5" />
            <div className="cloud-bump w-10 h-10 right-8 -top-4" />
            <div className="cloud-bump w-8 h-8 -right-2 -top-2" />
            {/* tail pointing down to the sheep */}
            <div className="cloud-tail" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
