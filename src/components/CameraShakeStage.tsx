import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useVelocity,
} from 'motion/react';
import { useScrollContainer } from '../context/ScrollContainerContext';

interface ShakeOptions {
  direction?: number;
  boost?: number;
  verticalBias?: number;
}

interface CameraShakeContextValue {
  triggerShake: (options?: ShakeOptions) => void;
}

const CameraShakeContext = createContext<CameraShakeContextValue>({
  triggerShake: () => {},
});

export function useCameraShake() {
  return useContext(CameraShakeContext);
}

interface CameraShakeStageProps {
  children: ReactNode;
}

/**
 * Framer Motion cinematic camera-shake rig driven by dynamic scroll velocity.
 * Wraps the visual world (video, dynamic web, particles, and scroll-snap scenes)
 * while keeping fixed HUD elements (TopNav, progress bar, cursor, audio control) steady.
 */
export function CameraShakeStage({ children }: CameraShakeStageProps) {
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const shakeX = useMotionValue(0);
  const shakeY = useMotionValue(0);
  const shakeRotate = useMotionValue(0);
  const shakeScale = useMotionValue(1);

  const { scrollY, scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });
  const scrollVelocity = useVelocity(scrollY);

  const lastShakeAtRef = useRef(0);
  const peakVelocityRef = useRef(0);
  const lastDirectionRef = useRef(1);
  const hitTopBoundRef = useRef(true);
  const hitBottomBoundRef = useRef(false);

  const triggerShake = useCallback(
    (options?: ShakeOptions) => {
      if (prefersReducedMotion) return;

      const now = performance.now();
      // Cooldown prevents jitter stacking across rapid consecutive events
      if (now - lastShakeAtRef.current < 340) return;
      lastShakeAtRef.current = now;

      const rawVel = scrollVelocity.get();
      const absVel = Math.max(Math.abs(rawVel), peakVelocityRef.current * 0.72);
      peakVelocityRef.current = 0;

      // Dynamic velocity scaling: tactile floor (0.34) for gentle scroll, up to 1.0 on fast flicks
      const velocityFactor = Math.min(1, Math.max(0.34, absVel / 2200));
      const boost = options?.boost ?? 1;
      const intensity = Math.min(1, velocityFactor * boost);

      const dir =
        options?.direction !== undefined && options.direction !== 0
          ? Math.sign(options.direction)
          : rawVel !== 0
            ? Math.sign(rawVel)
            : lastDirectionRef.current;

      const verticalBias = options?.verticalBias ?? 1;
      const ampX = (2.1 + intensity * 4.4) * (2 - Math.min(1.5, verticalBias));
      const ampY = (2.5 + intensity * 5.2) * verticalBias;
      const ampRot = 0.12 + intensity * 0.28;
      const punchScale = 1 + 0.008 + intensity * 0.01;
      const duration = 0.27 + intensity * 0.11;

      animate(
        shakeX,
        [0, dir * ampX, -dir * ampX * 0.68, dir * ampX * 0.36, -dir * ampX * 0.14, 0],
        { duration, ease: 'easeOut' }
      );
      animate(
        shakeY,
        [0, -dir * ampY, dir * ampY * 0.64, -dir * ampY * 0.32, dir * ampY * 0.12, 0],
        { duration, ease: 'easeOut' }
      );
      animate(
        shakeRotate,
        [0, dir * ampRot, -dir * ampRot * 0.6, dir * ampRot * 0.28, 0],
        { duration, ease: 'easeOut' }
      );
      animate(shakeScale, [1, punchScale, 1.003, 1], {
        duration,
        ease: [0.16, 1, 0.3, 1],
      });
    },
    [prefersReducedMotion, scrollVelocity, shakeRotate, shakeScale, shakeX, shakeY]
  );

  // Track dynamic scroll velocity peaks & detect hard top/bottom boundary hits
  useMotionValueEvent(scrollVelocity, 'change', (vel) => {
    if (prefersReducedMotion) return;
    const abs = Math.abs(vel);
    if (abs > peakVelocityRef.current) {
      peakVelocityRef.current = abs;
    }
    if (vel !== 0) {
      lastDirectionRef.current = Math.sign(vel);
    }
  });

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (prefersReducedMotion) return;
    const vel = scrollVelocity.get();

    // Top boundary recoil when slamming back into Scene 01
    if (progress <= 0.004) {
      if (!hitTopBoundRef.current && Math.abs(vel) > 360) {
        triggerShake({ direction: -1, boost: 0.72, verticalBias: 1.25 });
      }
      hitTopBoundRef.current = true;
    } else if (progress > 0.03) {
      hitTopBoundRef.current = false;
    }

    // Bottom boundary recoil when slamming into Final Scene
    if (progress >= 0.994) {
      if (!hitBottomBoundRef.current && Math.abs(vel) > 360) {
        triggerShake({ direction: 1, boost: 0.76, verticalBias: 1.25 });
      }
      hitBottomBoundRef.current = true;
    } else if (progress < 0.96) {
      hitBottomBoundRef.current = false;
    }
  });

  // Subtle velocity-scaled landing thud when scroll-snap locks a scene after a fast flick
  useEffect(() => {
    if (prefersReducedMotion) return;
    const scrollEl = scrollContainerRef?.current;
    if (!scrollEl) return;

    let settleTimer = 0;

    const handleScroll = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (peakVelocityRef.current > 880) {
          triggerShake({
            direction: lastDirectionRef.current,
            boost: 0.58,
            verticalBias: 1.2,
          });
        }
        peakVelocityRef.current = 0;
      }, 135);
    };

    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.clearTimeout(settleTimer);
      scrollEl.removeEventListener('scroll', handleScroll);
    };
  }, [prefersReducedMotion, scrollContainerRef, triggerShake]);

  const contextValue = useMemo(() => ({ triggerShake }), [triggerShake]);

  return (
    <CameraShakeContext.Provider value={contextValue}>
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                x: shakeX,
                y: shakeY,
                rotate: shakeRotate,
                scale: shakeScale,
              }
        }
        className="relative h-screen w-full origin-center will-change-transform"
      >
        {children}
      </motion.div>
    </CameraShakeContext.Provider>
  );
}
