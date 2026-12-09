import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface SpiderSenseLabelProps {
  visible: boolean;
  heading: string;
  detail: string;
  align?: 'right' | 'left';
}

/**
 * Compact cinematic "Spider-Sense" hover tooltip label.
 * Pops up next to skill or project cards after >500ms of dwell, revealing concise
 * contextual craft details with comic-noir crimson tingle arcs and compositor-only motion.
 */
export function SpiderSenseLabel({
  visible,
  heading,
  detail,
  align = 'right',
}: SpiderSenseLabelProps) {
  const prefersReducedMotion = useReducedMotion();

  const positionClass = align === 'left' ? 'left-3' : 'right-3';
  const notchClass = align === 'left' ? 'left-7' : 'right-7';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="tooltip"
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 10, scale: 0.93 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 6, scale: 0.95 }
          }
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none absolute -top-3 ${positionClass} z-40 w-[268px] max-w-[calc(100%-1.5rem)] -translate-y-full will-change-transform`}
        >
          {/* Radiating Spider-Sense Comic Tingle Arcs above top corner */}
          <svg
            aria-hidden="true"
            viewBox="0 0 48 18"
            fill="none"
            className={`absolute -top-3.5 ${align === 'left' ? 'left-3' : 'right-3'} h-4 w-11 text-[#FF2E4C]`}
          >
            <path
              d="M4 15 L10 8 L14 13 L21 3 M27 3 L34 13 L38 8 L44 15"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Compact Noir Contextual Callout Card */}
          <div className="relative rounded-xl border border-[#E11D38]/60 bg-[#0B0B10]/96 px-3.5 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.78),0_0_24px_rgba(225,29,56,0.22)]">
            <div className="flex items-center gap-2 text-[11px] leading-none">
              <span className="font-mono tracking-[0.14em] text-[#FF2E4C] uppercase">
                Spider-Sense
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="font-medium text-[#F2EFEA] truncate">{heading}</span>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-[#CFCBD4]">{detail}</p>
          </div>

          {/* Crisp downward notch anchoring the label cleanly to the card */}
          <span
            aria-hidden="true"
            className={`absolute -bottom-[5px] ${notchClass} h-2.5 w-2.5 rotate-45 border-r border-b border-[#E11D38]/60 bg-[#0B0B10]`}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
