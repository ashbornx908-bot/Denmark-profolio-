import { useId, useRef, type ReactNode } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { useCameraShake } from './CameraShakeStage';
import { cinemaAudio } from '../audio/cinemaAudioEngine';

export type InkSplashVariant = 'slash-right' | 'slash-left' | 'radial-burst';

interface InkSplashTransitionProps {
  variant?: InkSplashVariant;
}

const CLIP_PATHS: Record<InkSplashVariant, [string, string]> = {
  'slash-right': [
    'polygon(0% 14%, 18% 7%, 38% 15%, 58% 6%, 78% 14%, 100% 4%, 100% 100%, 0% 100%)',
    'polygon(0% 0%, 18% 0%, 38% 0%, 58% 0%, 78% 0%, 100% 0%, 100% 100%, 0% 100%)',
  ],
  'slash-left': [
    'polygon(0% 5%, 20% 15%, 42% 7%, 62% 16%, 82% 8%, 100% 15%, 100% 100%, 0% 100%)',
    'polygon(0% 0%, 20% 0%, 42% 0%, 62% 0%, 82% 0%, 100% 0%, 100% 100%, 0% 100%)',
  ],
  'radial-burst': [
    'polygon(0% 16%, 22% 10%, 50% 2%, 78% 10%, 100% 16%, 100% 100%, 50% 100%, 0% 100%)',
    'polygon(0% 0%, 22% 0%, 50% 0%, 78% 0%, 100% 0%, 100% 100%, 50% 100%, 0% 100%)',
  ],
};

// Organic ink splatter droplet coordinates distributed across the 1440x320 transition stage
const INK_DROPLETS = [
  { cx: 130, cy: 112, r: 9, color: '#E11D38', dx: -48, dy: -28 },
  { cx: 245, cy: 215, r: 5.5, color: '#F2EFEA', dx: -34, dy: 24 },
  { cx: 390, cy: 84, r: 12, color: '#050507', dx: -22, dy: -36 },
  { cx: 520, cy: 238, r: 7.5, color: '#E11D38', dx: -16, dy: 34 },
  { cx: 665, cy: 74, r: 6, color: '#F2EFEA', dx: 12, dy: -30 },
  { cx: 790, cy: 244, r: 11, color: '#050507', dx: 18, dy: 30 },
  { cx: 935, cy: 96, r: 8.5, color: '#E11D38', dx: 26, dy: -26 },
  { cx: 1085, cy: 222, r: 5, color: '#F2EFEA', dx: 36, dy: 22 },
  { cx: 1210, cy: 102, r: 13, color: '#050507', dx: 44, dy: -32 },
  { cx: 1335, cy: 205, r: 8, color: '#E11D38', dx: 52, dy: 26 },
];

/**
 * Spider-Verse scroll-triggered "ink splash" boundary mask.
 * Overlaps adjacent section seams and scrubs noir ink waves, electric crimson paint bursts,
 * chromatic comic-plate misregistration, and halftone dot splatters strictly via GPU transforms.
 */
export function InkSplashTransition({ variant = 'slash-right' }: InkSplashTransitionProps) {
  const boundaryRef = useRef<HTMLDivElement | null>(null);
  const lastProgressRef = useRef<number | null>(null);
  const scrollContainerRef = useScrollContainer();
  const { triggerShake } = useCameraShake();
  const prefersReducedMotion = useReducedMotion();
  const patternId = useId();

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: boundaryRef,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 175,
    damping: 26,
    mass: 0.55,
    restDelta: 0.001,
  });

  const direction = variant === 'slash-left' ? -1 : 1;

  // Trigger directional camera impact the instant the ink splash wave slashes across viewport center
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (prefersReducedMotion) return;
    const prev = lastProgressRef.current;
    lastProgressRef.current = latest;
    if (prev === null) return;

    const crossedDown = prev < 0.46 && latest >= 0.46;
    const crossedUp = prev > 0.54 && latest <= 0.54;

    if (crossedDown || crossedUp) {
      triggerShake({
        direction: variant === 'radial-burst' ? (crossedDown ? 1 : -1) : direction,
        boost: variant === 'radial-burst' ? 1.05 : 0.92,
        verticalBias: variant === 'radial-burst' ? 1.15 : 0.95,
      });
      cinemaAudio.triggerCinemaTransition(variant === 'radial-burst' ? 0.88 : 0.72);
    }
  });

  // Main noir ink splash wave surges in across the seam, peaks at viewport center, then peels open
  const noirScaleY = useTransform(smooth, [0.08, 0.48, 0.88], [0.22, 1.18, 0.16]);
  const noirScaleX = useTransform(smooth, [0.05, 0.48, 0.92], [0.84, 1.06, 0.92]);
  const noirX = useTransform(
    smooth,
    [0.05, 0.5, 0.95],
    variant === 'radial-burst' ? ['0%', '0%', '0%'] : [`${-8 * direction}%`, '0%', `${6 * direction}%`]
  );
  const noirOpacity = useTransform(smooth, [0.04, 0.28, 0.68, 0.94], [0, 0.96, 0.96, 0]);

  // Crimson ink paint surge leads slightly ahead with dramatic scale flare
  const crimsonScaleY = useTransform(smooth, [0.04, 0.44, 0.86], [0.14, 1.28, 0.1]);
  const crimsonX = useTransform(
    smooth,
    [0.04, 0.46, 0.9],
    variant === 'radial-burst' ? ['0%', '0%', '0%'] : [`${-14 * direction}%`, `${1.5 * direction}%`, `${11 * direction}%`]
  );
  const crimsonOpacity = useTransform(smooth, [0.04, 0.3, 0.64, 0.9], [0, 0.92, 0.82, 0]);

  // Spider-Verse print-plate chromatic ghost offset (paper-white ink edge)
  const ghostX = useTransform(
    smooth,
    [0.12, 0.48, 0.84],
    variant === 'radial-burst' ? ['0%', '0.9%', '0%'] : [`${-11 * direction}%`, `${2.2 * direction}%`, `${13 * direction}%`]
  );
  const ghostY = useTransform(smooth, [0.12, 0.48, 0.84], [12, -8, 10]);
  const ghostOpacity = useTransform(smooth, [0.14, 0.46, 0.78], [0, 0.34, 0]);

  // Halftone Ben-Day dot burst peaks right at the frame cut
  const halftoneScale = useTransform(smooth, [0.12, 0.5, 0.88], [0.76, 1.08, 1.24]);
  const halftoneOpacity = useTransform(smooth, [0.12, 0.46, 0.82], [0, 0.46, 0]);

  // Kinetic droplets spray outward during the transition cut
  const dropletSpread = useTransform(smooth, [0.14, 0.5, 0.86], [0.2, 1, 1.35]);
  const dropletOpacity = useTransform(smooth, [0.1, 0.44, 0.82], [0, 0.95, 0]);

  if (prefersReducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-20 mx-auto h-px w-full max-w-[1280px] bg-gradient-to-r from-transparent via-[#E11D38]/45 to-transparent"
      />
    );
  }

  const mirrorClass = variant === 'slash-left' ? '-scale-x-100' : '';

  return (
    <div
      ref={boundaryRef}
      aria-hidden="true"
      className="pointer-events-none relative z-20 -my-20 h-40 w-full overflow-hidden sm:-my-24 sm:h-48 lg:-my-28 lg:h-56"
    >
      <div className={`relative h-full w-full ${mirrorClass}`}>
        <svg
          viewBox="0 0 1440 320"
          fill="none"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <defs>
            {/* Crisp comic Ben-Day halftone dot pattern */}
            <pattern
              id={patternId}
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(24)"
            >
              <circle cx="4" cy="4" r="2.1" fill="#E11D38" />
              <circle cx="10" cy="10" r="1.2" fill="#F2EFEA" opacity="0.6" />
            </pattern>
          </defs>

          {/* Layer 1: Comic Halftone Dot Splash Field */}
          <motion.g
            style={{
              scale: halftoneScale,
              opacity: halftoneOpacity,
              transformOrigin: '720px 160px',
            }}
          >
            <path
              d="M-40 165 C 140 82, 310 238, 495 142 C 660 56, 830 245, 1020 128 C 1185 28, 1320 205, 1490 135 L 1490 250 C 1310 295, 1140 198, 960 264 C 770 330, 580 192, 390 258 C 215 316, 85 224, -40 255 Z"
              fill={`url(#${patternId})`}
            />
          </motion.g>

          {/* Layer 2: Chromatic Print-Plate Ghost Silhouette (Paper White) */}
          <motion.g
            style={{
              x: ghostX,
              y: ghostY,
              scaleY: crimsonScaleY,
              opacity: ghostOpacity,
              transformOrigin: '720px 160px',
            }}
          >
            <path
              d="M-60 156 C 115 92, 260 198, 445 124 C 605 60, 765 186, 945 110 C 1125 36, 1290 164, 1500 108 L 1500 206 C 1325 256, 1155 154, 975 218 C 785 286, 610 156, 425 216 C 245 274, 95 188, -60 226 Z"
              fill="#F2EFEA"
            />
          </motion.g>

          {/* Layer 3: Electric Crimson Ink Surge */}
          <motion.g
            style={{
              x: crimsonX,
              scaleY: crimsonScaleY,
              opacity: crimsonOpacity,
              transformOrigin: '720px 160px',
            }}
          >
            {variant === 'radial-burst' ? (
              <path
                d="M-60 162 C 130 138, 290 118, 470 92 C 625 70, 680 28, 720 16 C 760 28, 815 70, 970 92 C 1150 118, 1310 138, 1500 162 C 1310 186, 1150 210, 970 232 C 815 250, 760 292, 720 304 C 680 292, 625 250, 470 232 C 290 210, 130 186, -60 162 Z"
                fill="#E11D38"
              />
            ) : (
              <path
                d="M-60 152 C 95 86, 235 206, 410 116 C 575 34, 735 198, 920 106 C 1095 20, 1265 174, 1500 94 L 1500 218 C 1320 278, 1135 156, 955 228 C 765 304, 590 158, 405 226 C 225 292, 85 194, -60 236 Z"
                fill="#E11D38"
              />
            )}
            {/* Sharp comic whip-lash ink streaks */}
            <path
              d="M90 108 L 310 74 L 220 116 Z M 615 248 L 875 212 L 735 268 Z M 1060 88 L 1345 58 L 1210 106 Z"
              fill="#FF2E4C"
              opacity="0.88"
            />
          </motion.g>

          {/* Layer 4: Primary Deep Noir Ink Splash Mask */}
          <motion.g
            style={{
              x: noirX,
              scaleX: noirScaleX,
              scaleY: noirScaleY,
              opacity: noirOpacity,
              transformOrigin: '720px 160px',
            }}
          >
            {variant === 'radial-burst' ? (
              <path
                d="M-40 160 C 165 130, 345 124, 515 84 C 630 56, 685 38, 720 34 C 755 38, 810 56, 925 84 C 1095 124, 1275 130, 1480 160 C 1275 190, 1095 196, 925 236 C 810 264, 755 282, 720 286 C 685 282, 630 264, 515 236 C 345 196, 165 190, -40 160 Z"
                fill="#050507"
              />
            ) : (
              <path
                d="M-60 166 C 110 104, 265 212, 440 132 C 605 56, 765 204, 945 122 C 1115 44, 1280 182, 1500 114 L 1500 198 C 1315 248, 1145 148, 965 208 C 775 272, 600 146, 415 204 C 235 260, 95 182, -60 214 Z"
                fill="#050507"
              />
            )}
            {/* Organic dripping ink lobes along the mask edge */}
            <ellipse cx="290" cy="186" rx="46" ry="18" fill="#050507" />
            <ellipse cx="720" cy="152" rx="68" ry="24" fill="#050507" />
            <ellipse cx="1135" cy="176" rx="52" ry="17" fill="#050507" />
          </motion.g>

          {/* Layer 5: Flying Comic Ink Splatter Droplets */}
          <motion.g
            style={{
              scale: dropletSpread,
              opacity: dropletOpacity,
              transformOrigin: '720px 160px',
            }}
          >
            {INK_DROPLETS.map((drop, index) => (
              <g key={`drop-${index}`}>
                <circle cx={drop.cx} cy={drop.cy} r={drop.r} fill={drop.color} />
                <circle
                  cx={drop.cx + drop.dx * 0.32}
                  cy={drop.cy + drop.dy * 0.32}
                  r={drop.r * 0.42}
                  fill={drop.color}
                  opacity="0.72"
                />
              </g>
            ))}
          </motion.g>
        </svg>
      </div>
    </div>
  );
}

interface InkMaskRevealProps {
  variant?: InkSplashVariant;
  children: ReactNode;
}

/**
 * Wraps an incoming section so its leading edge unmasks with a jagged Spider-Verse ink wipe
 * synchronized with the adjacent InkSplashTransition as the section enters the viewport.
 */
export function InkMaskReveal({ variant = 'slash-right', children }: InkMaskRevealProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: wrapperRef,
    offset: ['start 98%', 'start 36%'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 28,
    restDelta: 0.001,
  });

  const [startClip, endClip] = CLIP_PATHS[variant];
  const clipPath = useTransform(smooth, [0, 1], [startClip, endClip]);
  const scale = useTransform(smooth, [0, 1], [0.985, 1]);

  if (prefersReducedMotion) {
    return <div className="relative">{children}</div>;
  }

  return (
    <div ref={wrapperRef} className="relative">
      <motion.div
        style={{ clipPath, scale }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
