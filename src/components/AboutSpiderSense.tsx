import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { SceneFooter } from './SceneFooter';

const ABOUT_STATS = [
  { value: '5+ yrs', label: 'Directing motion, design & web experiences' },
  { value: '120+', label: 'Cinematic edits & graphic campaigns delivered' },
  { value: '60 fps', label: 'Hardware-accelerated web craft baseline' },
];

// Radial spokes & concentric silk rings for scroll-drawn Spider-Sense web SVG
const WEB_SPOKES = [
  'M 960 280 L 120 40',
  'M 960 280 L 40 310',
  'M 960 280 L 160 660',
  'M 960 280 L 580 740',
  'M 960 280 L 980 760',
  'M 960 280 L 1380 650',
  'M 960 280 L 1420 260',
  'M 960 280 L 1240 20',
  'M 960 280 L 660 15',
];

const WEB_RINGS = [
  'M 830 220 Q 875 180 940 165 Q 1030 165 1075 215 Q 1105 280 1070 350 Q 1015 405 940 405 Q 855 390 825 320 Q 815 265 830 220',
  'M 695 160 Q 795 95 925 80 Q 1110 85 1190 175 Q 1245 285 1185 420 Q 1075 515 925 510 Q 755 485 685 360 Q 665 250 695 160',
  'M 520 95 Q 685 15 910 8 Q 1195 20 1320 145 Q 1395 290 1315 500 Q 1150 635 905 630 Q 645 595 520 420 Q 480 250 520 95',
];

/**
 * Scene 03: About Me — Spider-Sense Effect.
 * Spider-web lines draw themselves dynamically across the canvas via scroll-linked pathLength,
 * paired with smooth Y-axis parallax profile reveal and crimson keyword highlights.
 */
export function AboutSpiderSense() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const webDraw = useTransform(scrollYProgress, [0.05, 0.55], [0, 1]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], [44, -44]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative z-10 flex min-h-screen flex-col justify-center overflow-hidden border-t border-white/[0.08] bg-[#07070A]/46 py-24 lg:py-28 snap-center snap-always"
    >
      {/* Self-Drawing Spider-Sense Web Geometry */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {WEB_SPOKES.map((d, i) => (
          <motion.path
            key={`spoke-${i}`}
            d={d}
            stroke={i % 3 === 0 ? '#E11D38' : '#F2EFEA'}
            strokeWidth={i % 3 === 0 ? '1.3' : '0.9'}
            strokeOpacity={i % 3 === 0 ? 0.34 : 0.16}
            style={{ pathLength: prefersReducedMotion ? undefined : webDraw }}
          />
        ))}
        {WEB_RINGS.map((d, i) => (
          <motion.path
            key={`ring-${i}`}
            d={d}
            stroke={i === 0 ? '#E11D38' : '#F2EFEA'}
            strokeWidth={i === 0 ? '1.2' : '0.85'}
            strokeOpacity={i === 0 ? 0.36 : 0.14}
            style={{ pathLength: prefersReducedMotion ? undefined : webDraw }}
          />
        ))}
      </svg>

      {/* Foreground Profile Reveal with Subtle Y-Axis Parallax */}
      <motion.div
        style={{ y: prefersReducedMotion ? 0 : textParallaxY }}
        className="relative z-10 mx-auto max-w-[1280px] px-6 lg:px-10 will-change-transform"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#9B9AA3]">
              <span className="font-mono tabular-nums text-[#E11D38]">01. About Me</span>
              <span aria-hidden="true">·</span>
              <span>Spider-Sense Craft</span>
              <span aria-hidden="true">·</span>
              <span>Director &amp; Creative Technologist</span>
            </div>

            <h2 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#F2EFEA] uppercase sm:text-5xl lg:text-6xl">
              Every frame is built to hit like an{' '}
              <span className="text-[#E11D38]">opening credit sequence</span>.
            </h2>

            <div className="space-y-5 text-base leading-relaxed text-[#C9C6CE] sm:text-lg">
              <p>
                I combine <span className="font-semibold text-[#E11D38]">visual storytelling</span>,{' '}
                <span className="font-semibold text-[#E11D38]">cinematic motion</span>, and modern
                frontend engineering to craft digital experiences that feel alive the moment they
                load. Instead of static templates, every project is paced with sharp rhythm,
                layered depth, and dramatic lighting.
              </p>
              <p>
                From high-energy trailer edits and comic-noir graphic design to{' '}
                <span className="font-semibold text-[#E11D38]">AI-powered workflows</span> and{' '}
                <span className="font-semibold text-[#E11D38]">interactive web worlds</span>, my
                focus is simple: make audiences stop scrolling and remember what they saw.
              </p>
            </div>
          </motion.div>

          {/* Right Column: Clean Unboxed Discipline Proof */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-end lg:col-span-4"
          >
            <div className="divide-y divide-white/[0.09] rounded-2xl border border-white/[0.1] bg-[#0D0D12]/90 px-6">
              {ABOUT_STATS.map((stat) => (
                <div key={stat.label} className="py-5">
                  <div className="font-mono text-2xl font-medium tabular-nums text-[#E11D38]">
                    {stat.value}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9B9AA3]">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <SceneFooter
          chapter="Chapter 02: Spider-Sense Craft"
          timecode="[01:12]"
          motif="Origin Reel"
          className="mt-16"
        />
      </motion.div>
    </section>
  );
}
