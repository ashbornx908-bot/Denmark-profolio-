import { useId, useState, type MouseEvent } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

/**
 * Interactive holographic 3D tilt profile badge for the hero section.
 * Tracks local cursor coordinates via Framer Motion values (zero re-renders on move)
 * to drive 3D perspective tilt, layered crest parallax, and a Spider-Verse foil sheen.
 */
export function HeroProfileBadge() {
  const prefersReducedMotion = useReducedMotion();
  const foilPatternId = useId();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const springConfig = { stiffness: 260, damping: 22, mass: 0.45 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothGlareX = useSpring(glareX, { stiffness: 220, damping: 26 });
  const smoothGlareY = useSpring(glareY, { stiffness: 220, damping: 26 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [16, -16]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const holoAngle = useTransform(smoothX, [-0.5, 0.5], [95, 165]);
  const emblemShiftX = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);
  const emblemShiftY = useTransform(smoothY, [-0.5, 0.5], [-3.5, 3.5]);

  // Dynamic holographic specular glare + Spider-Verse prismatic comic foil band
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${smoothGlareX}% ${smoothGlareY}%, rgba(255, 255, 255, 0.34) 0%, rgba(255, 46, 76, 0.24) 32%, transparent 70%)`;
  const foilBackground = useMotionTemplate`linear-gradient(${holoAngle}deg, transparent 14%, rgba(0, 240, 255, 0.22) 38%, rgba(255, 46, 76, 0.36) 50%, rgba(255, 232, 186, 0.22) 64%, transparent 86%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

    rawX.set(Math.max(-0.5, Math.min(0.5, nx)));
    rawY.set(Math.max(-0.5, Math.min(0.5, ny)));
    glareX.set((nx + 0.5) * 100);
    glareY.set((ny + 0.5) * 100);
  };

  const handleMouseEnter = () => {
    if (!prefersReducedMotion) setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    glareX.set(50);
    glareY.set(50);
  };

  return (
    <div className="inline-block [perspective:900px]">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        animate={{
          borderColor: hovered ? 'rgba(255, 46, 76, 0.68)' : 'rgba(255, 255, 255, 0.14)',
          boxShadow: hovered
            ? '0 16px 38px rgba(0, 0, 0, 0.72), 0 0 28px rgba(225, 29, 56, 0.32)'
            : '0 10px 26px rgba(0, 0, 0, 0.55), 0 0 0px rgba(225, 29, 56, 0)',
        }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative inline-flex cursor-default items-center gap-3.5 overflow-hidden rounded-xl border bg-[#0B0B10]/86 px-4 py-2.5 will-change-transform select-none"
      >
        {/* Subtle Halftone Foil Grain Underlay */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20 mix-blend-screen"
        >
          <defs>
            <pattern
              id={foilPatternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(25)"
            >
              <circle cx="2" cy="2" r="0.85" fill="#F2EFEA" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${foilPatternId})`} />
        </svg>

        {/* Prismatic Spider-Verse Holographic Foil Band */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: foilBackground }}
            animate={{ opacity: hovered ? 0.92 : 0.16 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none absolute inset-0 mix-blend-screen"
          />
        )}

        {/* Mouse-Tracking Specular Light Glare */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: glareBackground }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none absolute inset-0 mix-blend-screen"
          />
        )}

        {/* Foreground 3D-Lifted Glowing Spider Emblem */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  x: emblemShiftX,
                  y: emblemShiftY,
                  transform: 'translateZ(24px)',
                }
          }
          className="relative flex h-11 w-11 shrink-0 items-center justify-center will-change-transform"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#E11D38]/35 blur-md"
          />
          <svg
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="relative h-9 w-9 text-[#F2EFEA] drop-shadow-[0_0_12px_rgba(225,29,56,0.85)]"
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
        </motion.div>

        {/* Foreground 3D-Lifted Profile Identity */}
        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(16px)' }}
          className="relative flex flex-col text-left"
        >
          <span className="font-display text-sm font-semibold tracking-[0.18em] text-[#F2EFEA] uppercase whitespace-nowrap">
            DENMARK SCRIPTER
          </span>
          <span className="font-mono text-[10px] tracking-[0.18em] text-[#E11D38] uppercase whitespace-nowrap">
            Spider-Verse Portfolio · Director
          </span>
        </div>
      </motion.div>
    </div>
  );
}
