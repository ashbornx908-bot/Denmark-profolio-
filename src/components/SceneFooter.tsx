import { motion, useReducedMotion } from 'motion/react';

interface SceneFooterProps {
  chapter: string;
  timecode: string;
  motif: string;
  compact?: boolean;
  className?: string;
}

/**
 * Translucent Spider-Verse style chapter metadata footer placed at the bottom of each scene.
 * Uses the cinematic display font paired with tabular monospace time-codes and enters smoothly
 * when the section arrives in the viewport.
 */
export function SceneFooter({
  chapter,
  timecode,
  motif,
  compact = false,
  className = '',
}: SceneFooterProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      aria-label={chapter}
      initial={prefersReducedMotion ? { opacity: 0.72 } : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 0.76, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
      className={`pointer-events-none select-none ${
        compact
          ? 'inline-flex items-center gap-3'
          : 'mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/[0.07] pt-5'
      } ${className}`}
    >
      <div className="flex items-center gap-3">
        <motion.span
          aria-hidden="true"
          initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="h-[1px] w-7 origin-left bg-[#E11D38]/80 will-change-transform"
        />

        <span className="font-display text-xs font-medium tracking-[0.22em] text-[#F2EFEA]/85 uppercase whitespace-nowrap">
          {chapter}
        </span>
      </div>

      <div className="flex items-center gap-2.5 font-mono text-[10px] tabular-nums tracking-[0.18em] text-[#9B9AA3]/85 uppercase whitespace-nowrap">
        <span className="text-[#E11D38]/90">{timecode}</span>
        <span aria-hidden="true">·</span>
        <span>{motif}</span>
      </div>
    </motion.div>
  );
}
