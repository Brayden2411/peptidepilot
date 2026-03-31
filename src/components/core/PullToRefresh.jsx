import { useRef, useState, useCallback } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';

const THRESHOLD = 72;

export default function PullToRefresh({ onRefresh, children }) {
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const pullY = useMotionValue(0);
  const opacity = useTransform(pullY, [0, THRESHOLD], [0, 1]);
  const spinnerScale = useTransform(pullY, [0, THRESHOLD], [0.5, 1]);
  const rotate = useTransform(pullY, [0, THRESHOLD], [0, 270]);

  const onTouchStart = useCallback((e) => {
    // Only trigger if scrolled to top
    const el = e.currentTarget;
    if (el.scrollTop > 2) return;
    startY.current = e.touches[0].clientY;
  }, []);

  const onTouchMove = useCallback((e) => {
    if (startY.current == null || refreshing) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta > 0) {
      pullY.set(Math.min(delta * 0.45, THRESHOLD + 20));
    }
  }, [refreshing, pullY]);

  const onTouchEnd = useCallback(async () => {
    if (startY.current == null) return;
    startY.current = null;
    if (pullY.get() >= THRESHOLD - 4 && !refreshing) {
      setRefreshing(true);
      pullY.set(THRESHOLD * 0.6);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        pullY.set(0);
      }
    } else {
      pullY.set(0);
    }
  }, [pullY, refreshing, onRefresh]);

  return (
    <div
      className="relative overflow-auto h-full"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Indicator */}
      <motion.div
        className="absolute top-0 left-0 right-0 flex items-center justify-center z-20 pointer-events-none"
        style={{ height: pullY }}
      >
        <motion.div
          className="w-8 h-8 rounded-full border-2 border-teal-500 border-t-transparent flex items-center justify-center"
          style={{ opacity, scale: spinnerScale, rotate }}
          animate={refreshing ? { rotate: 360, transition: { repeat: Infinity, duration: 0.7, ease: 'linear' } } : {}}
        />
      </motion.div>

      {/* Content pushed down by pull */}
      <motion.div style={{ y: pullY }}>
        {children}
      </motion.div>
    </div>
  );
}