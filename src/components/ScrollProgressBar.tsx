import type { RefObject } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

interface ScrollProgressBarProps {
  containerRef?: RefObject<HTMLElement | null>;
}

export function ScrollProgressBar({ containerRef }: ScrollProgressBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll(
    containerRef ? { container: containerRef } : undefined
  );

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const scaleX = prefersReducedMotion ? scrollYProgress : smoothProgress;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[3px] bg-white/[0.06]"
    >
      {/* Subtle crimson bloom under-glow synchronized via compositor-only scaleX */}
      <motion.div
        style={{ scaleX }}
        className="absolute inset-x-0 top-0 h-[6px] origin-left bg-gradient-to-r from-[#5E0918]/0 via-[#E11D38]/55 to-[#FF4D67]/90 blur-[3px] will-change-transform"
      />

      {/* Crisp crimson gradient progress track */}
      <motion.div
        style={{ scaleX }}
        className="relative h-full w-full origin-left bg-gradient-to-r from-[#6B0B1B] via-[#E11D38] to-[#FF4D67] will-change-transform"
      />
    </div>
  );
}
