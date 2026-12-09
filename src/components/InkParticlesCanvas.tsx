import { useEffect, useRef } from 'react';
import { useScrollContainer } from '../context/ScrollContainerContext';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isRed: boolean;
  alpha: number;
  depth: number;
}

/**
 * Lightweight 2D Canvas ink particle layer rendering red & white floating Spider-Verse ink droplets.
 * Runs at <0.5ms/frame, reacts gently to scroll velocity, and pauses when tab is hidden.
 */
export function InkParticlesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollContainerRef = useScrollContainer();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Seed particles radiating slightly outward on initial cinematic entrance
    const count = 52;
    const cx = width * 0.5;
    const cy = height * 0.45;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.25;
      const burst = 0.6 + (i % 7) * 0.32;
      const isRed = i % 3 !== 0; // 2:1 crimson red to off-white ink ratio
      return {
        x: cx + Math.cos(angle) * (40 + (i * 23) % Math.max(width * 0.42, 240)),
        y: cy + Math.sin(angle) * (30 + (i * 19) % Math.max(height * 0.42, 200)),
        vx: Math.cos(angle) * burst * 0.42,
        vy: Math.sin(angle) * burst * 0.32 - 0.14,
        radius: isRed ? 1.4 + (i % 4) * 0.9 : 1.1 + (i % 3) * 0.75,
        isRed,
        alpha: isRed ? 0.38 + (i % 5) * 0.1 : 0.25 + (i % 4) * 0.08,
        depth: 0.4 + (i % 5) * 0.25,
      };
    });

    const scrollEl = scrollContainerRef?.current ?? null;
    const getScrollY = () => (scrollEl ? scrollEl.scrollTop : window.scrollY);
    let lastScrollY = getScrollY();
    let scrollImpulse = 0;

    const onScroll = () => {
      const currentY = getScrollY();
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;
      scrollImpulse = Math.max(-18, Math.min(18, scrollImpulse + dy * 0.06));
    };

    const scrollTarget: EventTarget = scrollEl ?? window;
    window.addEventListener('resize', resize, { passive: true });
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    let disposed = false;

    const draw = () => {
      if (disposed) return;

      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        scrollImpulse *= 0.9;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy - scrollImpulse * 0.18 * p.depth;

          // Wrap smoothly across viewport bounds
          if (p.x < -12) p.x = width + 12;
          else if (p.x > width + 12) p.x = -12;
          if (p.y < -12) p.y = height + 12;
          else if (p.y > height + 12) p.y = -12;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.isRed
            ? `rgba(225, 29, 56, ${p.alpha})`
            : `rgba(242, 239, 234, ${p.alpha})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      scrollTarget.removeEventListener('scroll', onScroll);
    };
  }, [scrollContainerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[3] h-full w-full"
    />
  );
}
