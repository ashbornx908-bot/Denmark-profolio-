import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';

export type SubtitleSceneVariant = 'hero' | 'finale';

interface SubtitleLine {
  cue: string;
  text: string;
}

const SUBTITLE_SCRIPTS: Record<SubtitleSceneVariant, SubtitleLine[]> = {
  hero: [
    {
      cue: '00:04',
      text: 'Anyone can wear the mask — it is what you create behind it that defines the frame.',
    },
    {
      cue: '00:09',
      text: 'Great power is not force. It is turning raw ink, rhythm, and light into a living world.',
    },
    {
      cue: '00:14',
      text: 'Between one frame and the next, a single leap of imagination changes everything.',
    },
    {
      cue: '00:19',
      text: 'Every story begins in the dark, waiting for one bold stroke of crimson.',
    },
  ],
  finale: [
    {
      cue: '03:50',
      text: 'The credits never truly roll when the next chapter is waiting to be built.',
    },
    {
      cue: '03:55',
      text: 'Great power shapes the vision. Greater creativity makes the audience feel it.',
    },
    {
      cue: '04:01',
      text: 'Send the signal — your friendly neighbourhood creator is ready for the next scene.',
    },
    {
      cue: '04:06',
      text: 'Every iconic universe starts with a single conversation.',
    },
  ],
};

interface CinematicSubtitlesProps {
  variant: SubtitleSceneVariant;
  className?: string;
}

/**
 * Film-paced cinematic subtitles rendered at the bottom of Hero and Contact scenes.
 * Cycles smoothly through thematic dialogue lines about creativity and power when
 * visible in the viewport, styled like theatrical cinema subtitles with high-contrast scrims.
 */
export function CinematicSubtitles({ variant, className = '' }: CinematicSubtitlesProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(containerRef, { amount: 0.1 });
  const prefersReducedMotion = useReducedMotion();
  const lines = SUBTITLE_SCRIPTS[variant];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || !isInView) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((prev) => (prev + 1) % lines.length);
    }, 4600);

    return () => window.clearInterval(timer);
  }, [isInView, lines.length, prefersReducedMotion]);

  const current = lines[index];

  return (
    <div
      ref={containerRef}
      aria-label="Cinematic dialogue subtitles"
      className={`pointer-events-none select-none text-center ${className}`}
    >
      <div className="inline-flex min-h-[44px] max-w-[540px] items-center justify-center rounded-sm bg-[#050507]/76 px-4 py-2 shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
        <AnimatePresence mode="wait">
          <motion.p
            key={`${variant}-${current.cue}`}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="text-xs leading-relaxed tracking-[0.015em] text-[#F2EFEA]/95 italic sm:text-[13.5px]"
          >
            <span className="mr-2 font-mono text-[10px] not-italic tabular-nums tracking-[0.14em] text-[#E11D38]">
              [{current.cue}]
            </span>
            <span>&ldquo;{current.text}&rdquo;</span>
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
