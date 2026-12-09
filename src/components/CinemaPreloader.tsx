import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { HERO_ARTWORK_SRC, SPIDER_VIDEO_SRC } from '../data/spiderPortfolioData';

const WEB_SPOKES = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  const x2 = 160 + Math.cos(angle) * 142;
  const y2 = 160 + Math.sin(angle) * 142;
  return `M 160 160 L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
});

const WEB_RINGS = [42, 78, 114, 142];

/**
 * Cinematic Spider-Verse preloader.
 * Preloads core hero artwork, video metadata, and display fonts while drawing a
 * radial crimson spider-web and emblem, then splits open like a comic panel cut.
 */
export function CinemaPreloader() {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let hideTimer = 0;

    const minDuration = prefersReducedMotion ? 260 : 1250;
    const maxDuration = prefersReducedMotion ? 450 : 2100;
    const startTime = performance.now();

    let assetsReady = false;

    // Preload hero artwork, fonts, and check video readiness without blocking indefinitely
    const preloadAssets = async () => {
      const imageReady = new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = HERO_ARTWORK_SRC;
      });

      const videoReady = new Promise<void>((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        const done = () => {
          video.removeEventListener('loadedmetadata', done);
          video.removeEventListener('error', done);
          resolve();
        };
        video.addEventListener('loadedmetadata', done);
        video.addEventListener('error', done);
        video.src = SPIDER_VIDEO_SRC;
        // Never wait longer than 900ms for video metadata
        window.setTimeout(done, 900);
      });

      const fontsReady =
        typeof document !== 'undefined' && 'fonts' in document
          ? document.fonts.ready.then(() => undefined).catch(() => undefined)
          : Promise.resolve();

      await Promise.all([imageReady, videoReady, fontsReady]);
      assetsReady = true;
    };

    preloadAssets();

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const timeRatio = Math.min(1, elapsed / minDuration);
      const easedTime = 1 - Math.pow(1 - timeRatio, 3);

      // Hold smoothly around 92% until core assets report ready (or hard max timeout)
      const cap = assetsReady || elapsed >= maxDuration ? 100 : 92;
      const nextVal = Math.min(cap, Math.round(easedTime * cap));

      setProgress(nextVal);

      if (nextVal >= 100 && elapsed >= minDuration) {
        hideTimer = window.setTimeout(() => {
          if (!cancelled) setVisible(false);
        }, prefersReducedMotion ? 60 : 210);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(hideTimer);
    };
  }, [prefersReducedMotion]);

  const ratio = progress / 100;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label={`Loading portfolio ${progress}%`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.2 : 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-transparent"
        >
          {/* Upper Noir Curtain Panel — slides upward on exit like a comic frame cut */}
          <motion.div
            aria-hidden="true"
            initial={{ y: '0%' }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: '-102%' }}
            transition={{ duration: 0.56, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 top-0 h-1/2 border-b border-[#E11D38]/35 bg-[#050507] will-change-transform"
          />

          {/* Lower Noir Curtain Panel — slides downward on exit */}
          <motion.div
            aria-hidden="true"
            initial={{ y: '0%' }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: '102%' }}
            transition={{ duration: 0.56, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 h-1/2 border-t border-[#E11D38]/35 bg-[#050507] will-change-transform"
          />

          {/* Subtle Crimson Atmosphere Bloom */}
          <motion.div
            aria-hidden="true"
            exit={{ opacity: 0, scale: 1.18 }}
            transition={{ duration: 0.36, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(225,29,56,0.18),transparent_52%)]"
          />

          {/* Centered Emblem, Radial Web & Progress Counter */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.12, filter: 'blur(6px)' }
            }
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center px-6 text-center will-change-transform"
          >
            {/* Self-Drawing Radial Web + Glowing Spider Crest */}
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
              <svg
                aria-hidden="true"
                viewBox="0 0 320 320"
                fill="none"
                className="absolute inset-0 h-full w-full"
              >
                {WEB_SPOKES.map((d, i) => (
                  <path
                    key={`pre-spoke-${i}`}
                    d={d}
                    stroke={i % 2 === 0 ? '#E11D38' : '#F2EFEA'}
                    strokeWidth={i % 2 === 0 ? 1.15 : 0.75}
                    strokeOpacity={i % 2 === 0 ? 0.52 : 0.2}
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={1 - ratio}
                  />
                ))}
                {WEB_RINGS.map((r, i) => (
                  <circle
                    key={`pre-ring-${r}`}
                    cx="160"
                    cy="160"
                    r={r}
                    stroke={i === 1 ? '#E11D38' : '#F2EFEA'}
                    strokeWidth={i === 1 ? 1.1 : 0.75}
                    strokeOpacity={i === 1 ? 0.5 : 0.16}
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={1 - ratio}
                  />
                ))}
              </svg>

              {/* Sharp Spider-Verse Crest */}
              <div
                className="relative flex h-16 w-16 items-center justify-center transition-transform duration-150"
                style={{ transform: `scale(${0.88 + ratio * 0.16})` }}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#E11D38]/30 blur-lg"
                  style={{ opacity: 0.35 + ratio * 0.65 }}
                />
                <svg
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  className="relative h-12 w-12 text-[#F2EFEA] drop-shadow-[0_0_16px_rgba(225,29,56,0.85)]"
                >
                  <path
                    d="M32 18 L36 25 L32 30 L28 25 Z M32 31 L37 39 L32 50 L27 39 Z"
                    fill="currentColor"
                  />
                  <path
                    d="M28 26 L18 14 L12 22 M36 26 L46 14 L52 22 M27 30 L13 28 L8 42 M37 30 L51 28 L56 42 M27 34 L15 41 L12 55 M37 34 L49 41 L52 55 M28 38 L21 49 L21 59 M36 38 L43 49 L43 59"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Wordmark & Tabular Progress Readout */}
            <p className="mt-4 font-display text-2xl font-semibold tracking-[0.22em] text-[#F2EFEA] uppercase">
              DENMARK SCRIPTER
            </p>

            {/* Crimson Silk Progress Track */}
            <div className="mt-4 h-[2px] w-56 overflow-hidden rounded-full bg-white/[0.1]">
              <div
                style={{ transform: `scaleX(${ratio})` }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#6B0B1B] via-[#E11D38] to-[#FF4D67] will-change-transform"
              />
            </div>

            <div className="mt-3 flex items-center gap-2 font-mono text-xs tabular-nums tracking-[0.2em] text-[#9B9AA3]">
              <span className="text-[#E11D38]">{String(progress).padStart(2, '0')}%</span>
              <span aria-hidden="true">·</span>
              <span>Entering the Universe</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
