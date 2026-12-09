import { useEffect, useRef } from 'react';
import { useScrollContainer } from '../context/ScrollContainerContext';

interface WebNode {
  /** Base drifting position */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Elastic spring displacement from mouse attraction & click pluck */
  ox: number;
  oy: number;
  ovx: number;
  ovy: number;
  phase: number;
  isCrimson: boolean;
}

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

/**
 * Dynamic Spider-Verse interactive web background canvas with mouse-attraction physics.
 * Web intersections and silk curves physically bend, stretch, and glow with elastic tension
 * toward the cursor, springing back smoothly with damped recoil as the pointer moves away.
 */
export function DynamicWebBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollContainerRef = useScrollContainer();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    // Seed organic silk lattice nodes across the full viewport
    const nodeCount = width < 768 ? 22 : 38;
    const nodes: WebNode[] = Array.from({ length: nodeCount }, (_, i) => {
      const cols = Math.ceil(Math.sqrt(nodeCount * (width / Math.max(height, 1))));
      const rows = Math.ceil(nodeCount / cols);
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cellW = width / cols;
      const cellH = height / rows;
      return {
        x: col * cellW + cellW * (0.2 + ((i * 37) % 60) / 100),
        y: row * cellH + cellH * (0.2 + ((i * 53) % 60) / 100),
        vx: (((i * 29) % 100) / 100 - 0.5) * 0.34,
        vy: (((i * 41) % 100) / 100 - 0.5) * 0.28,
        ox: 0,
        oy: 0,
        ovx: 0,
        ovy: 0,
        phase: (i * 1.17) % (Math.PI * 2),
        isCrimson: i % 4 === 0,
      };
    });

    const pulses: PulseWave[] = [];
    const pointer = { x: -9999, y: -9999, active: false };

    const scrollEl = scrollContainerRef?.current ?? null;
    const getScrollTop = () => (scrollEl ? scrollEl.scrollTop : window.scrollY);
    let lastScrollY = getScrollTop();
    let scrollVelocity = 0;

    const handleScroll = () => {
      const currentY = getScrollTop();
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;
      scrollVelocity = Math.max(-20, Math.min(20, scrollVelocity + dy * 0.05));
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const clickX = e.clientX;
      const clickY = e.clientY;

      pulses.push({
        x: clickX,
        y: clickY,
        radius: 12,
        maxRadius: Math.min(width, height) * 0.34,
        alpha: 0.42,
      });
      if (pulses.length > 4) pulses.shift();

      // Physically pluck nearby web nodes outward on click
      const pluckRadius = 260;
      const pluckRadiusSq = pluckRadius * pluckRadius;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const rx = n.x + n.ox - clickX;
        const ry = n.y + n.oy - clickY;
        const dSq = rx * rx + ry * ry;
        if (dSq > 16 && dSq < pluckRadiusSq) {
          const dist = Math.sqrt(dSq);
          const impulse = (1 - dist / pluckRadius) * 260;
          n.ovx += (rx / dist) * impulse;
          n.ovy += (ry / dist) * impulse;
        }
      }
    };

    const handleMouseLeave = () => {
      pointer.active = false;
    };

    // Helper: compute smooth magnetic bend offset for a silk midpoint near the cursor
    const computeSilkBend = (x: number, y: number, radius: number, strengthScale: number) => {
      if (!pointer.active || prefersReducedMotion) {
        return { dx: 0, dy: 0, tension: 0 };
      }
      const dx = pointer.x - x;
      const dy = pointer.y - y;
      const dSq = dx * dx + dy * dy;
      const rSq = radius * radius;
      if (dSq >= rSq || dSq < 1) {
        return { dx: 0, dy: 0, tension: 0 };
      }
      const dist = Math.sqrt(dSq);
      const falloff = 1 - dist / radius;
      const pull = falloff * falloff * strengthScale;
      return {
        dx: dx * pull,
        dy: dy * pull,
        tension: falloff,
      };
    };

    // Draw subtle living radial corner spider-webs whose spokes & arcs physically bend toward cursor
    const drawCornerWeb = (
      originX: number,
      originY: number,
      startAngle: number,
      endAngle: number,
      maxRadius: number,
      time: number,
      swayOffset: number
    ) => {
      const spokes = 6;
      const rings = 4;
      const spokeAngles: number[] = [];

      for (let i = 0; i <= spokes; i++) {
        const frac = i / spokes;
        const baseAngle = startAngle + (endAngle - startAngle) * frac;
        const sway = Math.sin(time * 0.65 + i * 0.9 + swayOffset) * 0.018;
        const angle = baseAngle + sway;
        spokeAngles.push(angle);

        const endX = originX + Math.cos(angle) * maxRadius;
        const endY = originY + Math.sin(angle) * maxRadius;
        const midX = (originX + endX) * 0.5;
        const midY = (originY + endY) * 0.5;
        const bend = computeSilkBend(midX, midY, 270, 0.34);

        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.quadraticCurveTo(midX + bend.dx, midY + bend.dy, endX, endY);
        ctx.strokeStyle =
          bend.tension > 0.08
            ? `rgba(225, 29, 56, ${(0.1 + bend.tension * 0.32).toFixed(3)})`
            : 'rgba(242, 239, 234, 0.085)';
        ctx.lineWidth = 0.8 + bend.tension * 0.55;
        ctx.stroke();
      }

      // Concentric scalloped silk arcs bending toward nearby pointer
      for (let r = 1; r <= rings; r++) {
        const radius = (maxRadius / rings) * r;
        for (let i = 0; i < spokeAngles.length - 1; i++) {
          const a1 = spokeAngles[i];
          const a2 = spokeAngles[i + 1];
          const x1 = originX + Math.cos(a1) * radius;
          const y1 = originY + Math.sin(a1) * radius;
          const x2 = originX + Math.cos(a2) * radius;
          const y2 = originY + Math.sin(a2) * radius;
          const midA = (a1 + a2) * 0.5;
          const sagRadius = radius * 0.89;
          const cx = originX + Math.cos(midA) * sagRadius;
          const cy = originY + Math.sin(midA) * sagRadius;
          const bend = computeSilkBend(cx, cy, 250, 0.42);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx + bend.dx, cy + bend.dy, x2, y2);
          const isCrimsonRing = r === 2;
          if (bend.tension > 0.06) {
            ctx.strokeStyle = `rgba(255, 46, 76, ${(0.14 + bend.tension * 0.36).toFixed(3)})`;
            ctx.lineWidth = 0.8 + bend.tension * 0.65;
          } else {
            ctx.strokeStyle = isCrimsonRing
              ? 'rgba(225, 29, 56, 0.17)'
              : 'rgba(242, 239, 234, 0.08)';
            ctx.lineWidth = isCrimsonRing ? 0.95 : 0.7;
          }
          ctx.stroke();
        }
      }
    };

    let lastFrameMs = performance.now();

    const renderFrame = (timeSec: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle living corner radial webs framing the viewport
      const cornerRadius = Math.min(width, height) * 0.34;
      drawCornerWeb(0, 64, 0.05, Math.PI * 0.48, cornerRadius, timeSec, 0);
      drawCornerWeb(width, height, Math.PI * 1.02, Math.PI * 1.48, cornerRadius, timeSec, 2.2);

      // Update node positions & spring-damper mouse-attraction physics
      const connectDist = width < 768 ? 170 : 230;
      const connectDistSq = connectDist * connectDist;
      const attractRadius = 290;
      const attractRadiusSq = attractRadius * attractRadius;
      const maxStretch = 42;
      const springStiffness = 28; // Restoring elasticity back to base lattice
      const springDamping = Math.pow(0.06, dt); // Crisp damped recoil

      if (!prefersReducedMotion) {
        scrollVelocity *= 0.9;
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx + Math.sin(timeSec * 0.45 + n.phase) * 0.12;
          n.y += n.vy - scrollVelocity * 0.16 + Math.cos(timeSec * 0.4 + n.phase) * 0.1;

          // Compute target elastic stretch toward cursor when inside attraction field
          let targetOx = 0;
          let targetOy = 0;
          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 4 && dSq < attractRadiusSq) {
              const dist = Math.sqrt(dSq);
              const falloff = 1 - dist / attractRadius;
              const pullMag = Math.min(maxStretch, dist * falloff * falloff * 0.58);
              targetOx = (dx / dist) * pullMag;
              targetOy = (dy / dist) * pullMag;
            }
          }

          // Hooke's law spring force toward target displacement (returns cleanly to 0 when mouse leaves)
          const ax = (targetOx - n.ox) * springStiffness;
          const ay = (targetOy - n.oy) * springStiffness;
          n.ovx = (n.ovx + ax * dt) * springDamping;
          n.ovy = (n.ovy + ay * dt) * springDamping;
          n.ox += n.ovx * dt;
          n.oy += n.ovy * dt;

          // Wrap base coordinates smoothly across viewport bounds
          if (n.x < -30) {
            n.x = width + 30;
            n.ox = 0;
            n.ovx = 0;
          } else if (n.x > width + 30) {
            n.x = -30;
            n.ox = 0;
            n.ovx = 0;
          }
          if (n.y < -30) {
            n.y = height + 30;
            n.oy = 0;
            n.ovy = 0;
          } else if (n.y > height + 30) {
            n.y = -30;
            n.oy = 0;
            n.ovy = 0;
          }
        }
      }

      // Inter-node silk web connections that physically bend & stretch toward cursor
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const ax = a.x + a.ox;
        const ay = a.y + a.oy;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const bx = b.x + b.ox;
          const by = b.y + b.oy;

          const dx = bx - ax;
          const dy = by - ay;
          const dSq = dx * dx + dy * dy;
          if (dSq < connectDistSq) {
            const dist = Math.sqrt(dSq);
            const strength = 1 - dist / connectDist;
            const baseMidX = (ax + bx) * 0.5;
            const baseMidY = (ay + by) * 0.5 + strength * 5.5;

            // Physically bend the silk curve's midpoint toward the cursor
            const bend = computeSilkBend(baseMidX, baseMidY, 265, 0.44);
            const ctrlX = baseMidX + bend.dx;
            const ctrlY = baseMidY + bend.dy;

            const stretchEnergy = Math.min(
              1,
              (Math.hypot(a.ox, a.oy) + Math.hypot(b.ox, b.oy)) / (maxStretch * 1.4)
            );
            const tension = Math.max(bend.tension, stretchEnergy);
            const crimsonEdge = a.isCrimson || b.isCrimson || tension > 0.14;

            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);

            if (tension > 0.14) {
              const alpha = Math.min(0.62, strength * 0.24 + tension * 0.42);
              ctx.strokeStyle = `rgba(255, 46, 76, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 0.85 + tension * 0.95;
            } else if (crimsonEdge) {
              ctx.strokeStyle = `rgba(225, 29, 56, ${(strength * 0.23).toFixed(3)})`;
              ctx.lineWidth = 0.95;
            } else {
              ctx.strokeStyle = `rgba(242, 239, 234, ${(strength * 0.125).toFixed(3)})`;
              ctx.lineWidth = 0.7;
            }
            ctx.stroke();
          }
        }
      }

      // Interactive crimson web tethers shooting elastically from cursor to stretched nearest nodes
      const tetherRadius = 225;
      const tetherRadiusSq = tetherRadius * tetherRadius;
      if (pointer.active && !prefersReducedMotion) {
        let tethered = 0;
        for (let i = 0; i < nodes.length && tethered < 6; i++) {
          const n = nodes[i];
          const nx = n.x + n.ox;
          const ny = n.y + n.oy;
          const dx = nx - pointer.x;
          const dy = ny - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < tetherRadiusSq) {
            const strength = 1 - Math.sqrt(dSq) / tetherRadius;
            tethered++;
            // Slight dynamic whip curve on the tether reflecting live spring velocity
            const midX = (pointer.x + nx) * 0.5 + n.ovx * 0.04;
            const midY = (pointer.y + ny) * 0.5 + n.ovy * 0.04;

            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.quadraticCurveTo(midX, midY, nx, ny);
            ctx.strokeStyle = `rgba(225, 29, 56, ${(strength * 0.46).toFixed(3)})`;
            ctx.lineWidth = 0.7 + strength * 0.85;
            ctx.stroke();

            // Highlight tensioned anchor junction point
            ctx.beginPath();
            ctx.arc(nx, ny, 1.8 + strength * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 46, 76, ${(strength * 0.76).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      // Subtle anchor dots on web intersections
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const nx = n.x + n.ox;
        const ny = n.y + n.oy;
        const stretch = Math.min(1, Math.hypot(n.ox, n.oy) / maxStretch);
        ctx.beginPath();
        ctx.arc(nx, ny, (n.isCrimson ? 1.7 : 1.15) + stretch * 1.1, 0, Math.PI * 2);
        ctx.fillStyle =
          n.isCrimson || stretch > 0.18
            ? `rgba(225, 29, 56, ${(0.36 + stretch * 0.48).toFixed(3)})`
            : 'rgba(242, 239, 234, 0.2)';
        ctx.fill();
      }

      // Expanding click silk ripple rings
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.radius += 6.5;
        p.alpha *= 0.93;
        if (p.radius >= p.maxRadius || p.alpha < 0.015) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(225, 29, 56, ${p.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    };

    if (prefersReducedMotion) {
      const handleReducedResize = () => {
        resize();
        renderFrame(0, 0.016);
      };
      renderFrame(0, 0.016);
      window.addEventListener('resize', handleReducedResize, { passive: true });
      return () => {
        window.removeEventListener('resize', handleReducedResize);
      };
    }

    const scrollTarget: EventTarget = scrollEl ?? window;
    window.addEventListener('resize', resize, { passive: true });
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    let rafId = 0;
    let disposed = false;

    const loop = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.032, Math.max(0.004, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      if (!document.hidden) {
        renderFrame(nowMs * 0.001, dt);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      scrollTarget.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [scrollContainerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] h-full w-full"
    />
  );
}
