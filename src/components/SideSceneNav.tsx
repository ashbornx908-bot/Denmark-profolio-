import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { cinemaAudio } from '../audio/cinemaAudioEngine';

interface SceneNavItem {
  id: 'hero' | 'about' | 'skills' | 'contact';
  label: string;
  timecode: string;
}

interface WebZipState {
  key: number;
  top: number;
  height: number;
  direction: 'down' | 'up';
  targetId: SceneNavItem['id'];
}

const SCENE_ITEMS: SceneNavItem[] = [
  { id: 'hero', label: 'Hero', timecode: '[00:00]' },
  { id: 'about', label: 'About', timecode: '[01:12]' },
  { id: 'skills', label: 'Skills', timecode: '[02:14]' },
  { id: 'contact', label: 'Contact', timecode: '[03:48]' },
];

/**
 * Fixed minimalist side-navigation dot-menu pinned to the right edge.
 * Tracks the active scene inside the main scroll-snap-container and fires a
 * taut crimson 'web-zip' silk line stretching from the current dot to the target
 * dot before smoothly snapping into the destination scene.
 */
export function SideSceneNav() {
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();
  const stackRef = useRef<HTMLDivElement | null>(null);
  const dotRefs = useRef<Record<SceneNavItem['id'], HTMLSpanElement | null>>({
    hero: null,
    about: null,
    skills: null,
    contact: null,
  });
  const jumpTimerRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);

  const [activeId, setActiveId] = useState<SceneNavItem['id']>('hero');
  const [hoveredId, setHoveredId] = useState<SceneNavItem['id'] | null>(null);
  const [webZip, setWebZip] = useState<WebZipState | null>(null);

  useEffect(() => {
    const scrollEl = scrollContainerRef?.current ?? null;
    const scrollTarget: EventTarget = scrollEl ?? window;
    let rafId = 0;

    const updateActiveScene = () => {
      rafId = 0;
      const viewportMid = scrollEl
        ? scrollEl.getBoundingClientRect().top + scrollEl.clientHeight * 0.5
        : window.innerHeight * 0.5;

      let matchedId: SceneNavItem['id'] | null = null;
      let closestId: SceneNavItem['id'] = 'hero';
      let closestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < SCENE_ITEMS.length; i++) {
        const item = SCENE_ITEMS[i];
        const el = document.getElementById(item.id);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        if (rect.top <= viewportMid && rect.bottom >= viewportMid) {
          matchedId = item.id;
          break;
        }

        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - viewportMid);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = item.id;
        }
      }

      const nextId = matchedId ?? closestId;
      setActiveId((prev) => (prev === nextId ? prev : nextId));
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(updateActiveScene);
    };

    updateActiveScene();
    scrollTarget.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      scrollTarget.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [scrollContainerRef]);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) window.clearTimeout(jumpTimerRef.current);
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    };
  }, []);

  const scrollToScene = (id: SceneNavItem['id']) => {
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    const scrollEl = scrollContainerRef?.current;

    if (id === 'hero') {
      if (scrollEl) {
        scrollEl.scrollTo({ top: 0, behavior });
      } else {
        window.scrollTo({ top: 0, behavior });
      }
      setActiveId('hero');
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;

    if (scrollEl) {
      const targetRect = target.getBoundingClientRect();
      const containerRect = scrollEl.getBoundingClientRect();
      const centeredTop =
        scrollEl.scrollTop +
        (targetRect.top - containerRect.top) -
        Math.max(0, (scrollEl.clientHeight - targetRect.height) * 0.5);

      scrollEl.scrollTo({ top: Math.max(0, centeredTop), behavior });
    } else {
      target.scrollIntoView({ behavior, block: 'center' });
    }

    setActiveId(id);
  };

  const handleJump = (targetId: SceneNavItem['id']) => {
    if (jumpTimerRef.current !== null) window.clearTimeout(jumpTimerRef.current);
    if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);

    if (prefersReducedMotion || targetId === activeId) {
      scrollToScene(targetId);
      return;
    }

    const stackRect = stackRef.current?.getBoundingClientRect();
    const fromRect = dotRefs.current[activeId]?.getBoundingClientRect();
    const toRect = dotRefs.current[targetId]?.getBoundingClientRect();

    if (stackRect && fromRect && toRect) {
      const fromY = fromRect.top + fromRect.height * 0.5 - stackRect.top;
      const toY = toRect.top + toRect.height * 0.5 - stackRect.top;
      const top = Math.min(fromY, toY);
      const height = Math.max(8, Math.abs(toY - fromY));
      const direction: 'down' | 'up' = toY >= fromY ? 'down' : 'up';

      // Play subtle web-swing cue if audio engine is active
      cinemaAudio.triggerWebSwing();

      setWebZip({
        key: Date.now(),
        top,
        height,
        direction,
        targetId,
      });

      // Let the thin red web line stretch taut to the destination dot before snapping the view
      jumpTimerRef.current = window.setTimeout(() => {
        scrollToScene(targetId);
      }, 155);

      cleanupTimerRef.current = window.setTimeout(() => {
        setWebZip(null);
      }, 420);
    } else {
      scrollToScene(targetId);
    }
  };

  return (
    <>
      {/* Subtle Full-Viewport Edge Web-Zip Silk Filament accompanying side-nav jumps */}
      <AnimatePresence>
        {webZip && !prefersReducedMotion && (
          <motion.div
            key={`edge-zip-${webZip.key}`}
            aria-hidden="true"
            initial={{
              scaleY: 0,
              opacity: 0.95,
              transformOrigin: webZip.direction === 'down' ? 'top' : 'bottom',
            }}
            animate={{
              scaleY: [0, 1, 1, 0],
              opacity: [0.95, 1, 0.85, 0],
              transformOrigin:
                webZip.direction === 'down'
                  ? ['top', 'top', 'bottom', 'bottom']
                  : ['bottom', 'bottom', 'top', 'top'],
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.38,
              times: [0, 0.42, 0.62, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none fixed top-16 right-[39px] bottom-5 z-30 hidden w-[1.5px] bg-gradient-to-b from-[#FF2E4C]/0 via-[#FF2E4C] to-[#FF2E4C]/0 shadow-[0_0_12px_rgba(255,46,76,0.9)] sm:block will-change-transform"
          />
        )}
      </AnimatePresence>

      <nav
        aria-label="Scene navigation"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 sm:flex flex-col items-end"
      >
        <div ref={stackRef} className="relative flex flex-col items-end gap-1">
          {/* Delicate vertical silk guide line connecting the 4 scene dots */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[19.5px] top-5 bottom-5 w-px bg-white/[0.12]"
          />

          {/* Taut Crimson 'Web-Zip' Silk Line Stretching Between Current & Target Dots */}
          <AnimatePresence>
            {webZip && !prefersReducedMotion && (
              <motion.span
                key={`rail-zip-${webZip.key}`}
                aria-hidden="true"
                style={{
                  top: webZip.top,
                  height: webZip.height,
                }}
                initial={{
                  scaleY: 0,
                  opacity: 1,
                  transformOrigin: webZip.direction === 'down' ? 'top' : 'bottom',
                }}
                animate={{
                  scaleY: [0, 1, 1, 0],
                  opacity: [1, 1, 0.9, 0],
                  transformOrigin:
                    webZip.direction === 'down'
                      ? ['top', 'top', 'bottom', 'bottom']
                      : ['bottom', 'bottom', 'top', 'top'],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.38,
                  times: [0, 0.4, 0.6, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute right-[19px] z-20 w-[2px] rounded-full bg-gradient-to-b from-[#FF4D67] via-[#E11D38] to-[#FF4D67] shadow-[0_0_14px_rgba(255,46,76,0.95)] will-change-transform"
              />
            )}
          </AnimatePresence>

          {SCENE_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            const isHovered = hoveredId === item.id;
            const isZipTarget = webZip?.targetId === item.id;
            const showTimecode = isHovered || isZipTarget;

            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => {
                  setHoveredId(item.id);
                  cinemaAudio.triggerFilmTick();
                }}
                onMouseLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
                onFocus={() => {
                  setHoveredId(item.id);
                  cinemaAudio.triggerFilmTick();
                }}
                onBlur={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
                onClick={() => handleJump(item.id)}
                aria-label={`Jump to ${item.label} scene ${item.timecode}`}
                aria-current={isActive ? 'location' : undefined}
                className="group relative flex min-h-[40px] items-center gap-2.5 pl-2 pr-0 focus-visible:outline-none"
              >
                {/* Movie-Timeline Chapter Marker: subtle [MM:SS] time-code revealed on hover + scene title */}
                <span className="flex items-center gap-2 select-none whitespace-nowrap">
                  <span
                    className={`font-mono text-[10px] tabular-nums tracking-[0.14em] transition-all duration-150 ${
                      showTimecode
                        ? 'translate-x-0 text-[#FF2E4C] opacity-100'
                        : 'translate-x-2 text-[#E11D38]/75 opacity-0'
                    }`}
                  >
                    {item.timecode}
                  </span>

                  <span
                    className={`font-mono text-[11px] tracking-[0.18em] uppercase transition-all duration-150 ${
                      isActive || showTimecode
                        ? 'translate-x-0 text-[#F2EFEA] opacity-95'
                        : 'translate-x-1.5 text-[#9B9AA3] opacity-0 group-hover:translate-x-0 group-hover:text-[#F2EFEA] group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:text-[#F2EFEA] group-focus-visible:opacity-100'
                    }`}
                  >
                    {item.label}
                  </span>
                </span>

                {/* 40px hit target centering the minimalist dot indicator */}
                <span
                  ref={(el) => {
                    dotRefs.current[item.id] = el;
                  }}
                  className="relative flex h-10 w-10 items-center justify-center"
                >
                  {/* Crisp crimson anchor flash on the destination dot as the web-zip lands */}
                  <AnimatePresence>
                    {isZipTarget && !prefersReducedMotion && (
                      <motion.span
                        key={`anchor-${webZip.key}`}
                        aria-hidden="true"
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: [0.4, 1.9, 2.3], opacity: [0, 0.95, 0] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.32, delay: 0.12, ease: 'easeOut' }}
                        className="pointer-events-none absolute h-4 w-4 rounded-full border border-[#FF2E4C] shadow-[0_0_16px_rgba(255,46,76,0.95)]"
                      />
                    )}
                  </AnimatePresence>

                  {isActive && (
                    <motion.span
                      layoutId="side-scene-active-ring"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute h-5 w-5 rounded-full border border-[#E11D38]/75 bg-[#E11D38]/14 shadow-[0_0_14px_rgba(225,29,56,0.55)]"
                    />
                  )}

                  <span
                    className={`relative block rounded-full transition-all duration-150 ${
                      isActive || isZipTarget
                        ? 'h-2.5 w-2.5 bg-[#E11D38] shadow-[0_0_10px_rgba(255,46,76,0.9)]'
                        : 'h-1.5 w-1.5 bg-[#F2EFEA]/40 group-hover:scale-125 group-hover:bg-[#F2EFEA] group-focus-visible:scale-125 group-focus-visible:bg-[#E11D38]'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
