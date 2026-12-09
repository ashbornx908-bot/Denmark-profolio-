import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useScrollContainer } from '../context/ScrollContainerContext';

/**
 * Scroll-reactive Spider-Sense Effect overlay.
 * Monitors live scroll velocity inside the main scroll-snap container and flashes
 * sharp crimson Spider-Sense tingle arcs + a subtle peripheral crimson halo along
 * the viewport edges whenever the visitor scrolls briskly between scenes.
 */
export function ScrollSpiderSense() {
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const { scrollY } = useScroll({
    container: scrollContainerRef,
  });
  const scrollVelocity = useVelocity(scrollY);

  // Normalized Spider-Sense intensity driven strictly on compositor (zero React re-renders)
  const rawSense = useMotionValue(0);
  const smoothSense = useSpring(rawSense, {
    stiffness: 165,
    damping: 22,
    mass: 0.45,
    restDelta: 0.002,
  });

  useMotionValueEvent(scrollVelocity, 'change', (vel) => {
    if (prefersReducedMotion) return;
    const absVel = Math.abs(vel);
    // Activate Spider-Sense tingle above gentle scroll threshold (340 px/s)
    const normalized = absVel < 340 ? 0 : Math.min(1, (absVel - 340) / 1650);
    rawSense.set(normalized);
  });

  const haloOpacity = useTransform(smoothSense, [0, 1], [0, 0.72]);
  const arcOpacity = useTransform(smoothSense, [0, 0.15, 1], [0, 0.4, 0.95]);
  const arcScale = useTransform(smoothSense, [0, 1], [0.88, 1.12]);
  const leftX = useTransform(smoothSense, [0, 1], [-14, 0]);
  const rightX = useTransform(smoothSense, [0, 1], [14, 0]);

  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[25] overflow-hidden"
    >
      {/* Peripheral Crimson Spider-Sense Edge Halo */}
      <motion.div
        style={{ opacity: haloOpacity }}
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_62%,rgba(225,29,56,0.22)_88%,rgba(255,46,76,0.34)_100%)] will-change-transform"
      />

      {/* Left Margin Comic Spider-Sense Tingle Arcs */}
      <motion.svg
        viewBox="0 0 110 260"
        fill="none"
        style={{
          opacity: arcOpacity,
          scale: arcScale,
          x: leftX,
        }}
        className="absolute left-2 top-1/2 h-60 w-24 -translate-y-1/2 sm:left-4 sm:h-72 sm:w-28 will-change-transform"
      >
        <path
          d="M 8 56 L 34 42 L 24 66 L 56 50 L 42 78"
          stroke="#FF2E4C"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 4 128 L 40 114 L 26 142 L 68 126 L 48 156"
          stroke="#F2EFEA"
          strokeWidth="1.9"
          strokeOpacity="0.88"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 10 202 L 38 188 L 28 214 L 58 200 L 44 226"
          stroke="#FF2E4C"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>

      {/* Right Margin Comic Spider-Sense Tingle Arcs */}
      <motion.svg
        viewBox="0 0 110 260"
        fill="none"
        style={{
          opacity: arcOpacity,
          scale: arcScale,
          x: rightX,
        }}
        className="absolute right-2 top-1/2 h-60 w-24 -translate-y-1/2 sm:right-4 sm:h-72 sm:w-28 will-change-transform"
      >
        <path
          d="M 102 56 L 76 42 L 86 66 L 54 50 L 68 78"
          stroke="#FF2E4C"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 106 128 L 70 114 L 84 142 L 42 126 L 62 156"
          stroke="#F2EFEA"
          strokeWidth="1.9"
          strokeOpacity="0.88"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 100 202 L 72 188 L 82 214 L 52 200 L 66 226"
          stroke="#FF2E4C"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
    </div>
  );
}
