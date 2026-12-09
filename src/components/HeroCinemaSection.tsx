import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { HERO_ARTWORK_SRC } from '../data/spiderPortfolioData';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { CinematicSubtitles } from './CinematicSubtitles';
import { HeroProfileBadge } from './HeroProfileBadge';
import { SceneFooter } from './SceneFooter';

interface HeroCinemaSectionProps {
  onOpenConnect: () => void;
}

/**
 * Scenes 01 & 02: Superhero Movie Intro Entrance + Sticky Multi-Layer Ink Parallax.
 * - Black screen fades in -> red & white ink spreads -> glowing spider emblem appears
 * - Spider-Man emerges from bottom -> title & tagline reveal ("GREAT POWER. GREATER CREATIVITY.")
 * - On scroll: background moves slowly, ink textures drift independently, Spider-Man holds pinned
 *   briefly then smoothly ascends out of the hero stage.
 */
export function HeroCinemaSection({ onOpenConnect }: HeroCinemaSectionProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  // Independent parallax layers (compositor-only transform & opacity)
  const bgLayerY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const inkTextureLeftY = useTransform(scrollYProgress, [0, 1], ['0%', '-24%']);
  const inkTextureRightY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);

  // Spider-Man stays pinned firmly from 0 -> 0.52, then gradually glides out from 0.52 -> 1.0
  const spiderY = useTransform(scrollYProgress, [0, 0.52, 1], ['0%', '0%', '-30%']);
  const spiderScale = useTransform(scrollYProgress, [0, 0.52, 1], [1, 1.06, 1.12]);
  const spiderOpacity = useTransform(scrollYProgress, [0, 0.62, 0.96], [1, 1, 0]);

  // Glowing Spider Emblem rises gently ahead of Spider-Man
  const logoY = useTransform(scrollYProgress, [0, 0.55, 1], [0, -24, -120]);
  const logoOpacity = useTransform(scrollYProgress, [0, 0.55, 0.88], [1, 0.85, 0]);

  // Title typography separates cleanly with Y-axis depth
  const copyY = useTransform(scrollYProgress, [0, 0.7, 1], [0, -64, -150]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.58, 0.9], [1, 1, 0]);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative z-10 h-[210vh] w-full snap-start"
    >
      {/* Initial Black Cinema Fade-In Veil */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed inset-0 z-50 bg-[#050507]"
        />
      )}

      {/* Sticky Full-Viewport Movie Intro Frame */}
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden pt-16">
        {/* Layer 1: Atmospheric Background Ink Gradient Letting 2–19s Video Shine Through */}
        <motion.div
          aria-hidden="true"
          style={{ y: prefersReducedMotion ? 0 : bgLayerY }}
          className="pointer-events-none absolute inset-0"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#060608]/62 via-[#060608]/20 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_46%,rgba(225,29,56,0.22),transparent_56%)]" />
        </motion.div>

        {/* Layer 2A: Independent Black Ink Tendril Texture (Left Flank) */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 600 900"
          fill="none"
          style={{ y: prefersReducedMotion ? 0 : inkTextureLeftY }}
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 0.55, x: 0 }}
          transition={{ duration: 1.0, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute -left-16 top-0 h-[115%] w-[420px] will-change-transform"
        >
          <path
            d="M-20 80 C 90 120, 150 220, 60 320 C 170 360, 210 470, 95 560 C 180 620, 120 750, -10 830"
            stroke="#020203"
            strokeWidth="44"
            strokeLinecap="round"
            opacity="0.9"
          />
          <circle cx="170" cy="210" r="8" fill="#E11D38" opacity="0.65" />
          <circle cx="215" cy="245" r="4" fill="#F2EFEA" opacity="0.55" />
          <circle cx="140" cy="495" r="6" fill="#E11D38" opacity="0.5" />
          <circle cx="90" cy="670" r="10" fill="#020203" opacity="0.85" />
          <path
            d="M0 160 L 185 215 M 0 380 L 145 340 M 0 610 L 175 650"
            stroke="#F2EFEA"
            strokeWidth="1"
            opacity="0.18"
          />
        </motion.svg>

        {/* Layer 2B: Independent Crimson Ink Splatter Texture (Right Flank) */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 500 900"
          fill="none"
          style={{ y: prefersReducedMotion ? 0 : inkTextureRightY }}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 0.72, x: 0 }}
          transition={{ duration: 1.0, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute -right-12 top-0 h-[115%] w-[420px] will-change-transform"
        >
          <path
            d="M520 120 C 390 180, 320 290, 410 390 C 290 450, 260 560, 385 650 C 310 730, 370 810, 520 860"
            stroke="#E11D38"
            strokeWidth="26"
            strokeLinecap="round"
            opacity="0.22"
          />
          <circle cx="315" cy="260" r="7" fill="#E11D38" opacity="0.65" />
          <circle cx="275" cy="310" r="3.5" fill="#F2EFEA" opacity="0.5" />
          <circle cx="340" cy="540" r="9" fill="#E11D38" opacity="0.45" />
          <path
            d="M500 220 L 290 285 M 500 480 L 320 510"
            stroke="#E11D38"
            strokeWidth="1.2"
            opacity="0.28"
          />
        </motion.svg>

        {/* Layer 3: Sticky Spider-Man Ink Key Art Emerging From Bottom */}
        <motion.div
          style={{
            y: prefersReducedMotion ? 0 : spiderY,
            scale: prefersReducedMotion ? 1 : spiderScale,
            opacity: prefersReducedMotion ? 1 : spiderOpacity,
          }}
          className="pointer-events-none absolute inset-y-0 right-0 flex w-full items-end justify-center lg:w-[58%] lg:justify-end will-change-transform"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 88, scale: 1.05 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.15, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative h-[92vh] w-full max-w-[680px] overflow-hidden"
          >
            <img
              src={HERO_ARTWORK_SRC}
              alt="Spider-Man emerging from crimson and monochrome ink splatter artwork"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-bottom"
            />
            {/* Seamless noir edge blending into hero canvas */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/25 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-[#060608]/70" />
            <div className="absolute inset-0 bg-gradient-to-l from-[#060608]/75 via-transparent to-transparent" />
          </motion.div>
        </motion.div>

        {/* Layer 4: Foreground Cinematic Title & Glowing Spider Emblem */}
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 lg:px-10">
          <motion.div
            style={{
              y: prefersReducedMotion ? 0 : copyY,
              opacity: prefersReducedMotion ? 1 : copyOpacity,
            }}
            className="max-w-2xl space-y-6 will-change-transform"
          >
            {/* Holographic 3D Tilt Profile Badge & Glowing Spider Emblem */}
            <motion.div
              style={{
                y: prefersReducedMotion ? 0 : logoY,
                opacity: prefersReducedMotion ? 1 : logoOpacity,
              }}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="inline-block"
            >
              <HeroProfileBadge />
            </motion.div>

            {/* Theatrical Title Reveal */}
            <div className="space-y-1">
              <div className="overflow-hidden">
                <motion.h1
                  initial={prefersReducedMotion ? { opacity: 1 } : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[clamp(3rem,7.2vw,6.25rem)] font-bold leading-[0.94] tracking-tight text-[#F2EFEA] uppercase"
                >
                  Great Power.
                </motion.h1>
              </div>
              <div className="overflow-hidden">
                <motion.p
                  initial={prefersReducedMotion ? { opacity: 1 } : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.72, delay: 0.66, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[clamp(3rem,7.2vw,6.25rem)] font-bold leading-[0.94] tracking-tight uppercase"
                >
                  <span className="text-[#E11D38] drop-shadow-[0_0_28px_rgba(225,29,56,0.45)]">
                    Greater
                  </span>{' '}
                  <span className="text-[#F2EFEA]">Creativity.</span>
                </motion.p>
              </div>
            </div>

            {/* Concise Intro Subcopy */}
            <motion.p
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.82, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-lg text-base leading-relaxed text-[#C9C6CE] sm:text-lg"
            >
              Video editor, graphic designer, and creative web developer crafting dark cinematic
              visuals, kinetic ink-reveal websites, and unforgettable digital stories.
            </motion.p>

            {/* Hero Actions */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.94, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <a
                href="#skills"
                data-audio-cta="true"
                className="crimson-glow-btn inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#E11D38] px-6 py-2.5 text-sm font-semibold tracking-wide text-[#F2EFEA] transition-all duration-150 hover:bg-[#FF2E4C] whitespace-nowrap"
              >
                Explore Skills
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                data-audio-cta="true"
                onClick={onOpenConnect}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-md border border-white/[0.16] bg-[#111116]/90 px-6 py-2.5 text-sm font-medium text-[#F2EFEA] transition-colors duration-150 hover:border-[#E11D38]/70 hover:text-[#F2EFEA] whitespace-nowrap"
              >
                Start a Project
              </button>
            </motion.div>
          </motion.div>
        </div>

        {/* Film-Paced Cinematic Subtitles at Bottom Center */}
        <motion.div
          style={{ opacity: prefersReducedMotion ? 1 : logoOpacity }}
          className="pointer-events-none absolute inset-x-4 bottom-16 z-20 flex justify-center lg:bottom-6"
        >
          <CinematicSubtitles variant="hero" />
        </motion.div>

        {/* Chapter 01 Translucent Scene Footer */}
        <motion.div
          style={{ opacity: prefersReducedMotion ? 1 : logoOpacity }}
          className="pointer-events-none absolute bottom-6 left-6 hidden lg:left-10 lg:block"
        >
          <SceneFooter
            chapter="Chapter 01: Hero Initiation"
            timecode="[00:00]"
            motif="Earth-1610"
            compact
          />
        </motion.div>
      </div>
    </section>
  );
}
