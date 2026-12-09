import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cinemaAudio } from '../audio/cinemaAudioEngine';

const KONAMI_SEQUENCE = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
];

const DIMENSION_LABELS = ['EARTH-1610', 'EARTH-42', 'EARTH-616', 'EARTH-1610'];

const GLITCH_SLICES = [
  { top: '9%', height: '3.2%', color: 'rgba(255, 46, 76, 0.55)', x: [-60, 48, -28, 18, 0] },
  { top: '21%', height: '1.6%', color: 'rgba(0, 240, 255, 0.45)', x: [54, -64, 34, -12, 0] },
  { top: '36%', height: '4.8%', color: 'rgba(225, 29, 56, 0.4)', x: [-44, 72, -48, 22, 0] },
  { top: '52%', height: '2.1%', color: 'rgba(242, 239, 234, 0.42)', x: [66, -42, 52, -16, 0] },
  { top: '67%', height: '4.2%', color: 'rgba(0, 240, 255, 0.38)', x: [-70, 38, -56, 14, 0] },
  { top: '81%', height: '2.4%', color: 'rgba(255, 46, 76, 0.52)', x: [48, -58, 26, -10, 0] },
  { top: '91%', height: '1.8%', color: 'rgba(242, 239, 234, 0.35)', x: [-36, 44, -22, 8, 0] },
];

interface MultiverseGlitchEggProps {
  stageRef: RefObject<HTMLElement | null>;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Hidden Spider-Verse Multiverse Glitch Easter Egg.
 * Triggers a full-screen dimensional distortion effect across the portfolio via:
 * - Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
 * - Rapid triple-click anywhere outside form inputs
 */
export function MultiverseGlitchEgg({ stageRef }: MultiverseGlitchEggProps) {
  const prefersReducedMotion = useReducedMotion();
  const halftoneId = useId();
  const [active, setActive] = useState(false);
  const [dimensionIdx, setDimensionIdx] = useState(0);
  const [triggerSource, setTriggerSource] = useState<'konami' | 'triple-click'>('konami');

  const konamiIndexRef = useRef(0);
  const clickLogRef = useRef<{ time: number; x: number; y: number }[]>([]);
  const cooldownUntilRef = useRef(0);
  const endTimerRef = useRef<number | null>(null);
  const labelIntervalRef = useRef<number | null>(null);

  const triggerGlitch = useCallback(
    (source: 'konami' | 'triple-click') => {
      const now = performance.now();
      if (now < cooldownUntilRef.current) return;
      cooldownUntilRef.current = now + 2900;

      setTriggerSource(source);
      setDimensionIdx(0);
      setActive(true);

      // Unlock & fire procedural Spider-Verse multiverse glitch SFX
      cinemaAudio.unlock();
      cinemaAudio.triggerMultiverseGlitch();

      // Apply full-stage distortion class on root layout wrapper
      const stageEl = stageRef.current;
      if (stageEl) {
        stageEl.removeAttribute('data-multiverse-glitch');
        // Force reflow so rapid repeat activations restart the keyframe cleanly
        void stageEl.offsetWidth;
        stageEl.setAttribute('data-multiverse-glitch', 'active');
      }

      if (labelIntervalRef.current !== null) window.clearInterval(labelIntervalRef.current);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);

      if (!prefersReducedMotion) {
        let step = 0;
        labelIntervalRef.current = window.setInterval(() => {
          step++;
          setDimensionIdx(step % DIMENSION_LABELS.length);
        }, 380);
      }

      const durationMs = prefersReducedMotion ? 1850 : 2300;
      endTimerRef.current = window.setTimeout(() => {
        setActive(false);
        stageRef.current?.removeAttribute('data-multiverse-glitch');
        if (labelIntervalRef.current !== null) {
          window.clearInterval(labelIntervalRef.current);
          labelIntervalRef.current = null;
        }
      }, durationMs);
    },
    [prefersReducedMotion, stageRef]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return;
      const key = e.key.toLowerCase();

      if (key === KONAMI_SEQUENCE[konamiIndexRef.current]) {
        konamiIndexRef.current += 1;
        if (konamiIndexRef.current === KONAMI_SEQUENCE.length) {
          konamiIndexRef.current = 0;
          triggerGlitch('konami');
        }
      } else {
        konamiIndexRef.current = key === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      // Ignore clicks inside open modals or audio/debug buttons
      if (e.target instanceof Element && e.target.closest('[role="dialog"]')) return;

      const now = performance.now();
      const log = clickLogRef.current;

      // Keep recent clicks within 560ms and 52px radius
      const recent = log.filter(
        (entry) =>
          now - entry.time <= 560 && Math.hypot(entry.x - e.clientX, entry.y - e.clientY) <= 52
      );
      recent.push({ time: now, x: e.clientX, y: e.clientY });
      clickLogRef.current = recent;

      if (recent.length >= 3) {
        clickLogRef.current = [];
        triggerGlitch('triple-click');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClick);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
      if (labelIntervalRef.current !== null) window.clearInterval(labelIntervalRef.current);
      stageRef.current?.removeAttribute('data-multiverse-glitch');
    };
  }, [stageRef, triggerGlitch]);

  const currentDimension = DIMENSION_LABELS[dimensionIdx];

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Multiverse glitch easter egg activated"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="pointer-events-none fixed inset-0 z-[75] overflow-hidden select-none"
        >
          {prefersReducedMotion ? (
            /* Accessible calm alternate feedback for reduced-motion users */
            <div className="flex h-full w-full items-center justify-center bg-[#E11D38]/10">
              <div className="rounded-xl border border-[#E11D38]/65 bg-[#09090E]/95 px-6 py-4 text-center shadow-2xl">
                <p className="font-mono text-xs tracking-[0.24em] text-[#FF2E4C] uppercase">
                  Earth-1610 · Multiverse Rift
                </p>
                <p className="mt-1 font-display text-2xl font-bold tracking-wider text-[#F2EFEA] uppercase">
                  Dimensional Sync Restored
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Chromatic RGB / Cyan-Crimson Edge Split Veil */}
              <motion.div
                animate={{
                  opacity: [0.32, 0.72, 0.18, 0.65, 0.2, 0.52, 0],
                }}
                transition={{ duration: 2.25, ease: 'linear' }}
                className="absolute inset-0 mix-blend-screen bg-[radial-gradient(circle_at_24%_32%,rgba(0,240,255,0.34),transparent_48%),radial-gradient(circle_at_76%_68%,rgba(255,46,76,0.44),transparent_50%)]"
              />

              {/* Comic Halftone Ben-Day Flash Frame */}
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 1440 900"
                preserveAspectRatio="none"
                animate={{
                  opacity: [0, 0.42, 0.1, 0.48, 0.08, 0.32, 0],
                  scale: [1, 1.04, 0.99, 1.05, 1],
                }}
                transition={{ duration: 2.2, ease: 'linear' }}
                className="absolute inset-0 h-full w-full mix-blend-screen"
              >
                <defs>
                  <pattern
                    id={halftoneId}
                    width="14"
                    height="14"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(28)"
                  >
                    <circle cx="4" cy="4" r="2.2" fill="#FF2E4C" />
                    <circle cx="11" cy="11" r="1.4" fill="#00F0FF" />
                  </pattern>
                </defs>
                <rect width="1440" height="900" fill={`url(#${halftoneId})`} />
              </motion.svg>

              {/* Horizontal Spider-Verse Chromatic Shear Slices */}
              {GLITCH_SLICES.map((slice, idx) => (
                <motion.div
                  key={`slice-${idx}`}
                  style={{ top: slice.top, height: slice.height, backgroundColor: slice.color }}
                  animate={{
                    x: slice.x,
                    opacity: [0, 0.95, 0.25, 0.9, 0.15, 0.75, 0],
                    scaleX: [1, 1.15, 0.92, 1.12, 1],
                  }}
                  transition={{
                    duration: 2.15,
                    delay: idx * 0.03,
                    ease: 'linear',
                  }}
                  className="absolute inset-x-0 mix-blend-screen will-change-transform"
                />
              ))}

              {/* Subtle CRT / Film Scanline Texture */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-25 [background-image:repeating-linear-gradient(0deg,rgba(255,255,255,0.14)_0px,rgba(255,255,255,0.14)_1px,transparent_1px,transparent_4px)]"
              />

              {/* Centered Chromatic-Split Dimension Callout */}
              <div className="relative flex h-full w-full items-center justify-center px-6">
                <motion.div
                  initial={{ scale: 0.86, opacity: 0 }}
                  animate={{
                    scale: [0.92, 1.06, 0.98, 1.04, 1],
                    opacity: [0, 1, 0.82, 1, 0.9, 0],
                    x: [0, -8, 10, -5, 6, 0],
                  }}
                  transition={{ duration: 2.2, ease: 'easeOut' }}
                  className="relative text-center will-change-transform"
                >
                  {/* Cyan Offset Print Plate */}
                  <p
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 translate-x-[5px] -translate-y-[3px] font-display text-[clamp(2.8rem,8.5vw,6.8rem)] font-bold leading-none tracking-tight text-[#00F0FF]/80 uppercase mix-blend-screen"
                  >
                    {currentDimension}
                  </p>

                  {/* Crimson Offset Print Plate */}
                  <p
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-[5px] translate-y-[3px] font-display text-[clamp(2.8rem,8.5vw,6.8rem)] font-bold leading-none tracking-tight text-[#FF2E4C]/90 uppercase mix-blend-screen"
                  >
                    {currentDimension}
                  </p>

                  {/* Primary High-Contrast Display Stamp */}
                  <p className="relative font-display text-[clamp(2.8rem,8.5vw,6.8rem)] font-bold leading-none tracking-tight text-[#F2EFEA] uppercase drop-shadow-[0_0_26px_rgba(225,29,56,0.85)]">
                    {currentDimension}
                  </p>

                  <p className="mt-3 font-mono text-xs tracking-[0.28em] text-[#F2EFEA]/90 uppercase">
                    Multiverse Rift · {triggerSource === 'konami' ? 'Konami Sequence' : 'Triple-Click Breach'}
                  </p>
                </motion.div>
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
