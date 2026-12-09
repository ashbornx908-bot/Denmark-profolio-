import { useState, type MouseEvent } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import type { SkillNode } from '../data/spiderPortfolioData';
import { SpiderSenseLabel } from './SpiderSenseLabel';

interface SkillWebCardProps {
  skill: SkillNode;
  order: number;
  isActive: boolean;
  showSenseLabel: boolean;
  onEnter: (skillId: string) => void;
  onLeave: (skillId: string) => void;
  onToggle: (skillId: string) => void;
}

// Radial wireframe spider-web geometry anchored at top-right corner of the 360x260 card space
const WIREFRAME_SPOKES = [
  'M 340 16 L 14 26',
  'M 340 16 L 34 118',
  'M 340 16 L 96 206',
  'M 340 16 L 194 252',
  'M 340 16 L 288 256',
  'M 340 16 L 346 254',
];

const WIREFRAME_RINGS = [
  'M 258 20 Q 266 56 290 78 Q 314 96 346 98',
  'M 184 22 Q 204 92 248 134 Q 290 166 346 172',
  'M 106 24 Q 142 128 206 186 Q 268 232 346 240',
];

/**
 * Interactive 3D perspective mouse-tilt skill card with a glowing SVG spider-web wireframe
 * overlay on hover, cursor-tracking crimson spotlight, and 500ms Spider-Sense dwell tooltip.
 */
export function SkillWebCard({
  skill,
  order,
  isActive,
  showSenseLabel,
  onEnter,
  onLeave,
  onToggle,
}: SkillWebCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(75);
  const glareY = useMotionValue(20);

  const springCfg = { stiffness: 240, damping: 22, mass: 0.48 };
  const smoothX = useSpring(rawX, springCfg);
  const smoothY = useSpring(rawY, springCfg);
  const smoothGlareX = useSpring(glareX, { stiffness: 210, damping: 26 });
  const smoothGlareY = useSpring(glareY, { stiffness: 210, damping: 26 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10.5, -10.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-12.5, 12.5]);
  const wireShiftX = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const wireShiftY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);

  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${smoothGlareX}% ${smoothGlareY}%, rgba(255, 46, 76, 0.24), rgba(225, 29, 56, 0.08) 42%, transparent 72%)`;

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    rawX.set(Math.max(-0.5, Math.min(0.5, nx)));
    rawY.set(Math.max(-0.5, Math.min(0.5, ny)));
    glareX.set((nx + 0.5) * 100);
    glareY.set((ny + 0.5) * 100);
  };

  const handleEnter = () => {
    setHovered(true);
    onEnter(skill.id);
  };

  const handleLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    glareX.set(75);
    glareY.set(20);
    onLeave(skill.id);
  };

  const lit = hovered || isActive;
  const labelAlign = order === 0 ? 'left' : 'right';

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 28, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.48,
        delay: prefersReducedMotion ? 0 : order * 0.1,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`relative [perspective:1000px] ${showSenseLabel || lit ? 'z-30' : 'z-10'}`}
    >
      <SpiderSenseLabel
        visible={showSenseLabel}
        heading={skill.senseHeading}
        detail={skill.senseNote}
        align={labelAlign}
      />

      <motion.button
        type="button"
        data-audio-skill-strand={skill.id}
        data-audio-skill-index={order}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleEnter}
        onBlur={handleLeave}
        onClick={() => onToggle(skill.id)}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        className={`group relative flex h-full w-full flex-col justify-between gap-6 overflow-hidden rounded-2xl border p-6 text-left transition-colors duration-200 focus-visible:outline-none will-change-transform ${
          lit
            ? 'border-[#FF2E4C]/80 bg-[#14141C]/95 shadow-[0_18px_46px_rgba(0,0,0,0.72),0_0_38px_rgba(225,29,56,0.28)]'
            : 'border-white/[0.1] bg-[#0D0D12]/92 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
        }`}
      >
        {/* Cursor-Tracking Crimson Spotlight */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: spotlight }}
            animate={{ opacity: lit ? 1 : 0 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none absolute inset-0 rounded-2xl mix-blend-screen"
          />
        )}

        {/* Interactive Glowing Spider-Web Wireframe Overlay */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 360 260"
          fill="none"
          preserveAspectRatio="none"
          style={
            prefersReducedMotion
              ? undefined
              : {
                  x: wireShiftX,
                  y: wireShiftY,
                }
          }
          animate={{ opacity: lit ? 1 : 0.16 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
        >
          {/* Outer subtle crimson glow layer for wireframe strands */}
          {WIREFRAME_SPOKES.map((d, idx) => (
            <motion.path
              key={`wf-glow-s-${idx}`}
              d={d}
              stroke="#E11D38"
              strokeWidth={lit ? 2.4 : 0.8}
              strokeOpacity={lit ? 0.24 : 0}
              initial={false}
              animate={{ pathLength: lit ? 1 : 0.35 }}
              transition={{ duration: 0.34, delay: idx * 0.02, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}

          {/* Crisp wireframe silk spokes */}
          {WIREFRAME_SPOKES.map((d, idx) => (
            <motion.path
              key={`wf-spoke-${idx}`}
              d={d}
              stroke={lit ? '#FF2E4C' : '#F2EFEA'}
              strokeWidth={lit ? 0.95 : 0.6}
              strokeOpacity={lit ? 0.72 : 0.22}
              initial={false}
              animate={{ pathLength: lit ? 1 : 0.45 }}
              transition={{ duration: 0.32, delay: idx * 0.02, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}

          {/* Concentric scalloped wireframe web arcs */}
          {WIREFRAME_RINGS.map((d, idx) => (
            <motion.path
              key={`wf-ring-${idx}`}
              d={d}
              stroke={idx === 1 ? '#FF2E4C' : lit ? '#F2EFEA' : '#9B9AA3'}
              strokeWidth={idx === 1 ? 1.05 : 0.75}
              strokeOpacity={lit ? (idx === 1 ? 0.82 : 0.42) : 0.16}
              initial={false}
              animate={{ pathLength: lit ? 1 : 0.3 }}
              transition={{ duration: 0.38, delay: 0.05 + idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}

          {/* Glowing web anchor hub at top-right wireframe origin */}
          <circle
            cx="340"
            cy="16"
            r={lit ? 3.5 : 2}
            fill="#FF2E4C"
            opacity={lit ? 0.95 : 0.35}
          />
          <circle
            cx="340"
            cy="16"
            r={lit ? 11 : 6}
            stroke="#FF2E4C"
            strokeWidth="0.9"
            opacity={lit ? 0.48 : 0.14}
          />
        </motion.svg>

        {/* Foreground 3D-Lifted Card Content */}
        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(22px)' }}
          className="relative z-10 space-y-3"
        >
          <div className="flex items-center justify-between gap-4 text-xs">
            <span className="font-mono tabular-nums text-[#E11D38]">{skill.index}</span>
            <span className="font-mono tabular-nums text-[#9B9AA3]">{skill.metric}</span>
          </div>

          <h3 className="font-display text-2xl font-semibold tracking-wide text-[#F2EFEA] uppercase">
            {skill.title}
          </h3>

          <p className="text-sm leading-relaxed text-[#B9B6C0]">{skill.summary}</p>
        </div>

        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(14px)' }}
          className="relative z-10 border-t border-white/[0.08] pt-4 text-xs text-[#9B9AA3]"
        >
          {skill.tools.join(' · ')}
        </div>
      </motion.button>
    </motion.div>
  );
}
