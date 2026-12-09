import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { CinematicSubtitles } from './CinematicSubtitles';
import { SceneFooter } from './SceneFooter';

interface ContactFinalSceneProps {
  onOpenConnect: () => void;
}

const FINALE_SPOKES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const x2 = 720 + Math.cos(angle) * 760;
  const y2 = 380 + Math.sin(angle) * 520;
  return `M 720 380 L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
});

const FINALE_RINGS = [120, 230, 350, 480];

/**
 * Scene 06: Contact — Final Scene.
 * Dark theatrical finale with a slowly drawing radial spider-web pattern,
 * iconic closing line "YOUR FRIENDLY NEIGHBOURHOOD CREATOR.", and glowing "LET'S CONNECT →" button.
 */
export function ContactFinalScene({ onOpenConnect }: ContactFinalSceneProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: sectionRef,
    offset: ['start end', 'end end'],
  });

  const webDraw = useTransform(scrollYProgress, [0.05, 0.85], [0, 1]);
  const webOpacity = useTransform(scrollYProgress, [0.05, 0.6], [0, 1]);
  const contentY = useTransform(scrollYProgress, [0, 1], [34, 0]);

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative z-10 flex min-h-screen flex-col justify-between overflow-hidden border-t border-white/[0.08] bg-[#050507]/56 px-6 pt-28 pb-10 lg:px-10 snap-center snap-always"
    >
      {/* Slowly Appearing Radial Spider-Web Backdrop */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        style={{ opacity: prefersReducedMotion ? 0.8 : webOpacity }}
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {FINALE_SPOKES.map((d, i) => (
          <motion.path
            key={`fin-spoke-${i}`}
            d={d}
            stroke={i % 3 === 0 ? '#E11D38' : '#F2EFEA'}
            strokeWidth={i % 3 === 0 ? '1.1' : '0.75'}
            strokeOpacity={i % 3 === 0 ? 0.34 : 0.14}
            style={{ pathLength: prefersReducedMotion ? undefined : webDraw }}
          />
        ))}
        {FINALE_RINGS.map((r, i) => (
          <motion.ellipse
            key={`fin-ring-${r}`}
            cx="720"
            cy="380"
            rx={r * 1.35}
            ry={r * 0.92}
            stroke={i === 0 ? '#E11D38' : '#F2EFEA'}
            strokeWidth={i === 0 ? '1.2' : '0.8'}
            strokeOpacity={i === 0 ? 0.42 : 0.14}
            style={{ pathLength: prefersReducedMotion ? undefined : webDraw }}
          />
        ))}
      </motion.svg>

      {/* Subtle Crimson Radial Glow Behind Finale CTA */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(225,29,56,0.16),transparent_58%)]"
      />

      {/* Centered Movie Finale Content */}
      <motion.div
        style={{ y: prefersReducedMotion ? 0 : contentY }}
        className="relative z-10 mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center text-center will-change-transform"
      >
        <p className="font-mono text-xs tracking-[0.24em] text-[#E11D38] uppercase">
          04. Final Scene
        </p>

        <h2 className="mt-5 font-display text-[clamp(2.6rem,6.5vw,5.5rem)] font-bold leading-[0.98] tracking-tight text-[#F2EFEA] uppercase">
          Your Friendly <span className="text-[#E11D38]">Neighbourhood</span> Creator.
        </h2>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-[#B9B6C0] sm:text-lg">
          Ready to launch a trailer edit, graphic identity, AI-powered visual campaign, or
          scroll-choreographed web experience? Let&apos;s build something unforgettable.
        </p>

        <div className="mt-10">
          <button
            type="button"
            data-audio-cta="true"
            onClick={onOpenConnect}
            className="crimson-glow-btn inline-flex min-h-[54px] items-center gap-3 rounded-md bg-[#E11D38] px-8 py-3.5 font-display text-lg font-semibold tracking-wider text-[#F2EFEA] uppercase transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF2E4C] whitespace-nowrap"
          >
            Let&apos;s Connect
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </motion.div>

      {/* Film-Paced Finale Subtitles */}
      <div className="relative z-10 mt-10 flex justify-center">
        <CinematicSubtitles variant="finale" />
      </div>

      {/* Chapter 04 Translucent Scene Footer */}
      <div className="relative z-10 mt-8">
        <SceneFooter
          chapter="Chapter 04: Final Signal"
          timecode="[03:48]"
          motif="Post-Credits"
        />
      </div>

      {/* Quiet Restrained Footer */}
      <footer className="relative z-10 mx-auto mt-5 flex w-full max-w-[1280px] flex-col justify-between gap-4 border-t border-white/[0.06] pt-5 text-xs text-[#9B9AA3] sm:flex-row sm:items-center">
        <div>© 2026 Soma Newar · Spider-Verse Creative Portfolio</div>
        <div className="flex flex-wrap items-center gap-6">
          <a href="#hero" className="transition-colors hover:text-[#F2EFEA] whitespace-nowrap">
            Intro
          </a>
          <a href="#about" className="transition-colors hover:text-[#F2EFEA] whitespace-nowrap">
            About
          </a>
          <a href="#skills" className="transition-colors hover:text-[#F2EFEA] whitespace-nowrap">
            Skills
          </a>
        </div>
      </footer>
    </section>
  );
}
