import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { SKILLS_CONSTELLATION } from '../data/spiderPortfolioData';
import { useScrollContainer } from '../context/ScrollContainerContext';
import { SkillWebCard } from './SkillWebCard';
import { SceneFooter } from './SceneFooter';

// Web thread pairs connecting the 5 skill nodes + central anchor (500, 245)
const WEB_CONNECTIONS: { from: string; to: string; x1: number; y1: number; x2: number; y2: number }[] = [
  { from: 'video-editing', to: 'graphic-design', x1: 180, y1: 130, x2: 500, y2: 95 },
  { from: 'graphic-design', to: 'ai-tools', x1: 500, y1: 95, x2: 820, y2: 130 },
  { from: 'video-editing', to: 'web-development', x1: 180, y1: 130, x2: 320, y2: 380 },
  { from: 'ai-tools', to: 'creative-direction', x1: 820, y1: 130, x2: 680, y2: 380 },
  { from: 'web-development', to: 'creative-direction', x1: 320, y1: 380, x2: 680, y2: 380 },
  // Cross-web center hub spokes
  { from: 'video-editing', to: 'hub', x1: 180, y1: 130, x2: 500, y2: 245 },
  { from: 'graphic-design', to: 'hub', x1: 500, y1: 95, x2: 500, y2: 245 },
  { from: 'ai-tools', to: 'hub', x1: 820, y1: 130, x2: 500, y2: 245 },
  { from: 'web-development', to: 'hub', x1: 320, y1: 380, x2: 500, y2: 245 },
  { from: 'creative-direction', to: 'hub', x1: 680, y1: 380, x2: 500, y2: 245 },
];

/**
 * Scene 04: Skills — Animated Spider-Web Constellation.
 * Floating skill cards reveal sequentially on scroll while animated web lines weave between nodes.
 * Hovering or selecting a card illuminates its connected silk strands in glowing crimson.
 */
export function SkillsWebSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [senseSkillId, setSenseSkillId] = useState<string | null>(null);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const webProgress = useTransform(scrollYProgress, [0.08, 0.52], [0, 1]);
  const sectionParallaxY = useTransform(scrollYProgress, [0, 1], [36, -36]);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHoverTimer();
  }, []);

  const handleCardEnter = (skillId: string) => {
    setActiveSkillId(skillId);
    clearHoverTimer();
    setSenseSkillId(null);
    // Reveal cinematic Spider-Sense contextual label after hovering >500ms
    hoverTimerRef.current = window.setTimeout(() => {
      setSenseSkillId(skillId);
    }, 520);
  };

  const handleCardLeave = (skillId: string) => {
    clearHoverTimer();
    setActiveSkillId((prev) => (prev === skillId ? null : prev));
    setSenseSkillId((prev) => (prev === skillId ? null : prev));
  };

  const handleCardToggle = (skillId: string) => {
    setActiveSkillId((prev) => (prev === skillId ? null : skillId));
  };

  const topRow = SKILLS_CONSTELLATION.slice(0, 3);
  const bottomRow = SKILLS_CONSTELLATION.slice(3);

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative z-10 flex min-h-screen flex-col justify-center overflow-hidden border-t border-white/[0.08] bg-[#060608]/48 py-24 lg:py-28 snap-start md:snap-center snap-always"
    >
      <motion.div
        style={{ y: prefersReducedMotion ? 0 : sectionParallaxY }}
        className="mx-auto max-w-[1280px] px-6 lg:px-10 will-change-transform"
      >
        {/* Header */}
        <div className="mb-16 max-w-2xl space-y-3">
          <p className="font-mono text-xs tabular-nums text-[#E11D38]">02. Creative Arsenal</p>
          <h2 className="font-display text-4xl font-bold tracking-tight text-[#F2EFEA] uppercase sm:text-5xl">
            Five disciplines woven into one <span className="text-[#E11D38]">web</span>.
          </h2>
          <p className="text-base leading-relaxed text-[#9B9AA3]">
            Hover or select any node to trace how editing, graphic design, AI pipelines, and code
            connect across every production.
          </p>
        </div>

        {/* Constellation Stage with Animated Connecting Web Lines */}
        <div className="relative">
          {/* Animated SVG Silk Web Network (Desktop Constellation Layer) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 500"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          >
            {/* Outer delicate concentric web arcs */}
            <motion.ellipse
              cx="500"
              cy="245"
              rx="355"
              ry="175"
              stroke="#F2EFEA"
              strokeWidth="0.8"
              strokeOpacity="0.12"
              strokeDasharray="6 6"
              style={{ pathLength: prefersReducedMotion ? undefined : webProgress }}
            />
            <motion.ellipse
              cx="500"
              cy="245"
              rx="185"
              ry="95"
              stroke="#E11D38"
              strokeWidth="0.9"
              strokeOpacity="0.24"
              style={{ pathLength: prefersReducedMotion ? undefined : webProgress }}
            />

            {/* Direct silk threads linking every skill card */}
            {WEB_CONNECTIONS.map((edge, i) => {
              const highlighted =
                activeSkillId !== null &&
                (edge.from === activeSkillId || edge.to === activeSkillId);
              return (
                <motion.path
                  key={`${edge.from}-${edge.to}-${i}`}
                  d={`M ${edge.x1} ${edge.y1} L ${edge.x2} ${edge.y2}`}
                  stroke={highlighted ? '#E11D38' : '#F2EFEA'}
                  strokeWidth={highlighted ? 2.1 : 1}
                  strokeOpacity={highlighted ? 0.9 : 0.18}
                  style={{ pathLength: prefersReducedMotion ? undefined : webProgress }}
                />
              );
            })}

            {/* Center Web Hub Anchor */}
            <circle cx="500" cy="245" r="5" fill="#E11D38" opacity="0.85" />
            <circle cx="500" cy="245" r="14" stroke="#E11D38" strokeWidth="1" opacity="0.35" />
          </svg>

          {/* Top Row: 3 Floating 3D Tilt Skill Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {topRow.map((skill, idx) => (
              <SkillWebCard
                key={skill.id}
                skill={skill}
                order={idx}
                isActive={activeSkillId === skill.id}
                showSenseLabel={senseSkillId === skill.id}
                onEnter={handleCardEnter}
                onLeave={handleCardLeave}
                onToggle={handleCardToggle}
              />
            ))}
          </div>

          {/* Bottom Row: 2 Centered Floating 3D Tilt Skill Cards */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mx-auto lg:mt-10 lg:max-w-[68%] lg:gap-8">
            {bottomRow.map((skill, idx) => (
              <SkillWebCard
                key={skill.id}
                skill={skill}
                order={idx + 3}
                isActive={activeSkillId === skill.id}
                showSenseLabel={senseSkillId === skill.id}
                onEnter={handleCardEnter}
                onLeave={handleCardLeave}
                onToggle={handleCardToggle}
              />
            ))}
          </div>
        </div>

        <SceneFooter
          chapter="Chapter 03: Web Constellation"
          timecode="[02:14]"
          motif="Five Disciplines"
          className="mt-14"
        />
      </motion.div>
    </section>
  );
}
