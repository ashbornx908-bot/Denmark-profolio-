import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], input, textarea, select, label';

interface WebPhysicsNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pinned: boolean;
  restLen: number;
  speed: number;
  bornAt: number;
  duration: number;
  hasBarb: boolean;
  barbSign: number;
}

interface WebPhysicsStrand {
  nodes: WebPhysicsNode[];
  bornAt: number;
  duration: number;
  attachedToCursorUntil: number;
}

/**
 * Spatial Interaction kinetic cursor overlay featuring:
 * 1. Momentary high-intensity crimson scale + blur "Spider-Sense" focus flash on button/link hover
 * 2. Real 2D spring-mass web line-physics (elastic tension, whip inertia, gravity catenary sag,
 *    and fading crimson silk strands spawned on rapid cursor motion & interactive focus locks)
 */
export function KineticCursor() {
  const prefersReducedMotion = useReducedMotion();
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Snappy inner reticle for immediate aiming feedback
  const innerX = useSpring(mouseX, { stiffness: 950, damping: 44, mass: 0.14 });
  const innerY = useSpring(mouseY, { stiffness: 950, damping: 44, mass: 0.14 });

  // Slightly delayed outer spatial ring for tactile kinetic inertia
  const outerX = useSpring(mouseX, { stiffness: 260, damping: 28, mass: 0.48 });
  const outerY = useSpring(mouseY, { stiffness: 260, damping: 28, mass: 0.48 });

  // Spider-Sense focus flash motion values (compositor-only, zero React re-renders on flash)
  const senseScale = useMotionValue(0.6);
  const senseOpacity = useMotionValue(0);
  const senseBlurPx = useMotionValue(0);
  const senseFilter = useMotionTemplate`blur(${senseBlurPx}px)`;

  const ringSurgeScale = useMotionValue(1);
  const ringSurgeBlurPx = useMotionValue(0);
  const ringSurgeFilter = useMotionTemplate`blur(${ringSurgeBlurPx}px)`;

  useEffect(() => {
    if (prefersReducedMotion) {
      setEnabled(false);
      return;
    }

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncPointerSupport = () => setEnabled(pointerQuery.matches);
    syncPointerSupport();

    pointerQuery.addEventListener('change', syncPointerSupport);
    return () => pointerQuery.removeEventListener('change', syncPointerSupport);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) return;

    const canvas = trailCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const strands: WebPhysicsStrand[] = [];
    let activeStrand: WebPhysicsStrand | null = null;
    let lastInteractiveEl: Element | null = null;
    let prevX: number | null = null;
    let prevY: number | null = null;
    let prevTime = 0;
    let pointerX = -100;
    let pointerY = -100;
    let barbToggle = 1;
    let rafId = 0;
    let animating = false;
    let lastFrameTime = performance.now();
    let disposed = false;

    const triggerSpiderSenseFlash = () => {
      // Momentary high-intensity crimson scale & blur flash radiating from cursor
      animate(senseScale, [0.55, 2.25, 2.85], {
        duration: 0.34,
        times: [0, 0.42, 1],
        ease: [0.16, 1, 0.3, 1],
      });
      animate(senseOpacity, [0, 0.96, 0], {
        duration: 0.34,
        times: [0, 0.28, 1],
        ease: 'easeOut',
      });
      animate(senseBlurPx, [0, 4.5, 13], {
        duration: 0.34,
        times: [0, 0.4, 1],
        ease: 'easeOut',
      });

      // Outer ring momentary crimson focus snap + soft motion blur surge
      animate(ringSurgeScale, [1, 1.38, 1], {
        duration: 0.28,
        times: [0, 0.35, 1],
        ease: [0.16, 1, 0.3, 1],
      });
      animate(ringSurgeBlurPx, [0, 3.2, 0], {
        duration: 0.26,
        times: [0, 0.35, 1],
        ease: 'easeOut',
      });
    };

    const spawnFocusWebTether = (fromX: number, fromY: number, toX: number, toY: number) => {
      const now = performance.now();
      const dx = toX - fromX;
      const dy = toY - fromY;
      const totalDist = Math.hypot(dx, dy);
      if (totalDist < 8 || totalDist > 420) return;

      const count = 6;
      const segLen = (totalDist / (count - 1)) * 0.92;
      const perpX = -dy / totalDist;
      const perpY = dx / totalDist;
      barbToggle *= -1;

      const nodes: WebPhysicsNode[] = Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const whip = Math.sin(t * Math.PI) * 140 * barbToggle;
        return {
          x: fromX + dx * t,
          y: fromY + dy * t,
          vx: perpX * whip,
          vy: perpY * whip,
          pinned: i === 0 || i === count - 1,
          restLen: segLen,
          speed: 1.4,
          bornAt: now,
          duration: 380,
          hasBarb: i === 2 || i === 3,
          barbSign: i % 2 === 0 ? 1 : -1,
        };
      });

      strands.push({
        nodes,
        bornAt: now,
        duration: 380,
        attachedToCursorUntil: now + 110,
      });

      if (strands.length > 7) strands.shift();
      ensureAnimating();
    };

    const stepAndDrawPhysics = (now: number) => {
      if (disposed || !ctx) {
        animating = false;
        return;
      }

      const dt = Math.min(0.032, Math.max(0.004, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      ctx.clearRect(0, 0, width, height);

      // Prune expired strands & nodes
      for (let s = strands.length - 1; s >= 0; s--) {
        const strand = strands[s];
        const nodes = strand.nodes;

        let writeIdx = 0;
        for (let i = 0; i < nodes.length; i++) {
          if (now - nodes[i].bornAt < nodes[i].duration) {
            nodes[writeIdx++] = nodes[i];
          }
        }
        nodes.length = writeIdx;

        if (nodes.length < 2) {
          if (activeStrand === strand) activeStrand = null;
          strands.splice(s, 1);
        }
      }

      if (strands.length === 0) {
        animating = false;
        return;
      }

      const gravity = 210; // Subtle catenary web droop (px/s^2)
      const damping = Math.pow(0.08, dt); // Frame-rate independent viscous air drag
      const springK = 36; // Crisp silk elasticity

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let s = 0; s < strands.length; s++) {
        const strand = strands[s];
        const nodes = strand.nodes;
        const count = nodes.length;

        // Pull the head node elastically toward the live cursor briefly after spawning
        if (now < strand.attachedToCursorUntil && pointerX > -50) {
          const head = nodes[count - 1];
          head.x += (pointerX - head.x) * Math.min(1, dt * 26);
          head.y += (pointerY - head.y) * Math.min(1, dt * 26);
          head.vx *= 0.65;
          head.vy *= 0.65;
        }

        // Integrate velocities (inertia + subtle gravity)
        for (let i = 0; i < count; i++) {
          const n = nodes[i];
          if (n.pinned) continue;
          n.vy += gravity * dt;
          n.vx *= damping;
          n.vy *= damping;
          n.x += n.vx * dt;
          n.y += n.vy * dt;
        }

        // Relax elastic silk distance constraints (3 solver passes for snappy taut silk)
        for (let iter = 0; iter < 3; iter++) {
          for (let i = 0; i < count - 1; i++) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const diff = (dist - b.restLen) / dist;
            const corr = diff * Math.min(0.65, springK * dt);

            if (!a.pinned && !b.pinned) {
              const hx = dx * corr * 0.5;
              const hy = dy * corr * 0.5;
              a.x += hx;
              a.y += hy;
              b.x -= hx;
              b.y -= hy;
              // Transfer elastic recoil into velocity so strands vibrate like taut silk
              a.vx += hx * 9;
              a.vy += hy * 9;
              b.vx -= hx * 9;
              b.vy -= hy * 9;
            } else if (!a.pinned) {
              a.x += dx * corr;
              a.y += dy * corr;
              a.vx += dx * corr * 9;
              a.vy += dy * corr * 9;
            } else if (!b.pinned) {
              b.x -= dx * corr;
              b.y -= dy * corr;
              b.vx -= dx * corr * 9;
              b.vy -= dy * corr * 9;
            }
          }
        }

        // Render simulated physics web silk segments with smooth spline interpolation
        for (let i = 0; i < count - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const lifeA = Math.max(0, 1 - (now - a.bornAt) / a.duration);
          const lifeB = Math.max(0, 1 - (now - b.bornAt) / b.duration);
          const life = (lifeA + lifeB) * 0.5;
          if (life <= 0.01) continue;

          const eased = life * life;
          const speedNorm = Math.min(1, (b.speed - 0.35) / 2.2);

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const segDist = Math.hypot(dx, dy) || 1;
          const perpX = -dy / segDist;
          const perpY = dx / segDist;

          // Midpoint bows naturally with real physics velocity
          const midX = (a.x + b.x) * 0.5 + (a.vx + b.vx) * 0.004;
          const midY = (a.y + b.y) * 0.5 + (a.vy + b.vy) * 0.004;

          // Outer crimson glow ribbon
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(midX, midY, b.x, b.y);
          ctx.strokeStyle = `rgba(225, 29, 56, ${(0.3 * eased).toFixed(3)})`;
          ctx.lineWidth = (3.8 + speedNorm * 2.5) * life;
          ctx.stroke();

          // Primary taut crimson silk cord
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(midX, midY, b.x, b.y);
          ctx.strokeStyle = `rgba(255, 46, 76, ${(0.94 * eased).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, (1.5 + speedNorm * 1.05) * life);
          ctx.stroke();

          // Secondary parallel vibrating micro-filament on rapid flicks
          if (speedNorm > 0.2) {
            const offset = (2.8 + Math.min(4, Math.hypot(b.vx, b.vy) * 0.01)) * b.barbSign * life;
            ctx.beginPath();
            ctx.moveTo(a.x + perpX * offset, a.y + perpY * offset);
            ctx.lineTo(b.x + perpX * offset * 0.72, b.y + perpY * offset * 0.72);
            ctx.strokeStyle = `rgba(255, 174, 188, ${(0.45 * eased).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.45, 0.72 * life);
            ctx.stroke();
          }

          // Angled silk web cross-barbs swinging dynamically with physics nodes
          if (b.hasBarb && eased > 0.12) {
            const barbLen = (6.5 + speedNorm * 8.5) * life;
            ctx.beginPath();
            ctx.moveTo(midX, midY);
            ctx.lineTo(
              midX + perpX * barbLen * b.barbSign,
              midY + perpY * barbLen * b.barbSign
            );
            ctx.strokeStyle = `rgba(225, 29, 56, ${(0.64 * eased).toFixed(3)})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      rafId = requestAnimationFrame(stepAndDrawPhysics);
    };

    const ensureAnimating = () => {
      if (!animating && !disposed && ctx) {
        animating = true;
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(stepAndDrawPhysics);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const x = e.clientX;
      const y = e.clientY;
      const now = performance.now();

      pointerX = x;
      pointerY = y;
      mouseX.set(x);
      mouseY.set(y);
      setVisible((prev) => (prev ? prev : true));

      if (prevX !== null && prevY !== null) {
        const dx = x - prevX;
        const dy = y - prevY;
        const dist = Math.hypot(dx, dy);
        const dtMs = Math.max(4, now - prevTime);
        const speed = dist / dtMs; // px per ms

        // Spawn / extend a physically simulated crimson web silk strand on fast motion
        if (dist >= 7 && speed >= 0.44 && dist < 360) {
          const dtSec = dtMs / 1000;
          const velX = Math.max(-900, Math.min(900, (dx / dtSec) * 0.22));
          const velY = Math.max(-900, Math.min(900, (dy / dtSec) * 0.22));
          const duration = Math.min(580, 360 + speed * 95);
          barbToggle *= -1;

          // Start a fresh physical strand if there was a pause or the current chain is full
          if (
            !activeStrand ||
            now - prevTime > 75 ||
            activeStrand.nodes.length >= 20
          ) {
            const anchorNode: WebPhysicsNode = {
              x: prevX,
              y: prevY,
              vx: velX * 0.35,
              vy: velY * 0.35,
              pinned: true, // Anchor tail briefly like a freshly shot web anchor
              restLen: dist * 0.88,
              speed,
              bornAt: now,
              duration,
              hasBarb: false,
              barbSign: barbToggle,
            };
            const headNode: WebPhysicsNode = {
              x,
              y,
              vx: velX,
              vy: velY,
              pinned: false,
              restLen: Math.max(8, dist * 0.88),
              speed,
              bornAt: now,
              duration,
              hasBarb: dist >= 16,
              barbSign: barbToggle,
            };

            const newStrand: WebPhysicsStrand = {
              nodes: [anchorNode, headNode],
              bornAt: now,
              duration,
              attachedToCursorUntil: now + 95,
            };
            strands.push(newStrand);
            if (strands.length > 7) strands.shift();
            activeStrand = newStrand;
          } else {
            // Release older anchor slightly once chain grows long so the whole silk whips naturally
            if (activeStrand.nodes.length > 8) {
              activeStrand.nodes[0].pinned = false;
            }
            activeStrand.nodes.push({
              x,
              y,
              vx: velX,
              vy: velY,
              pinned: false,
              restLen: Math.max(8, dist * 0.88),
              speed,
              bornAt: now,
              duration,
              hasBarb: dist >= 15 && activeStrand.nodes.length % 2 === 0,
              barbSign: barbToggle,
            });
            activeStrand.attachedToCursorUntil = now + 90;
          }

          ensureAnimating();
        } else if (now - prevTime > 90) {
          activeStrand = null;
        }
      }

      prevX = x;
      prevY = y;
      prevTime = now;
    };

    const handlePointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const interactiveEl = target?.closest(INTERACTIVE_SELECTOR) ?? null;
      const interactive = Boolean(interactiveEl);
      setIsInteractive(interactive);

      // Fire momentary Spider-Sense focus flash + crisp elastic silk tether on fresh lock-on
      if (interactiveEl && interactiveEl !== lastInteractiveEl) {
        lastInteractiveEl = interactiveEl;
        triggerSpiderSenseFlash();

        const rect = interactiveEl.getBoundingClientRect();
        const anchorX = Math.max(rect.left, Math.min(rect.right, outerX.get()));
        const anchorY = Math.max(rect.top, Math.min(rect.bottom, outerY.get()));
        spawnFocusWebTether(outerX.get(), outerY.get(), anchorX, anchorY);
      } else if (!interactiveEl) {
        lastInteractiveEl = null;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setIsPressed(true);
      if (lastInteractiveEl) {
        triggerSpiderSenseFlash();
      }
    };

    const handlePointerUp = () => {
      setIsPressed(false);
    };

    const handleMouseLeave = () => {
      setVisible(false);
      setIsInteractive(false);
      setIsPressed(false);
      lastInteractiveEl = null;
      activeStrand = null;
      prevX = null;
      prevY = null;
    };

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerover', handlePointerOver);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [
    enabled,
    mouseX,
    mouseY,
    outerX,
    outerY,
    ringSurgeBlurPx,
    ringSurgeScale,
    senseBlurPx,
    senseOpacity,
    senseScale,
  ]);

  if (!enabled) return null;

  const outerScale = isPressed ? 0.82 : isInteractive ? 1.48 : 1;
  const innerScale = isPressed ? 0.65 : isInteractive ? 1.35 : 1;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {/* Fading Fast-Motion & Focus-Lock Red Spider-Web Physics Canvas */}
      <canvas
        ref={trailCanvasRef}
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Momentary High-Intensity Crimson Scale + Blur "Spider-Sense" Focus Flash */}
      <motion.div
        style={{ x: innerX, y: innerY }}
        className="fixed top-0 left-0 -ml-8 -mt-8 h-16 w-16 will-change-transform"
      >
        <motion.div
          style={{
            scale: senseScale,
            opacity: senseOpacity,
            filter: senseFilter,
          }}
          className="relative flex h-full w-full items-center justify-center will-change-transform"
        >
          {/* High-intensity crimson energy ring + radiant core */}
          <div className="absolute inset-2 rounded-full border-2 border-[#FF2E4C] bg-[#E11D38]/35 shadow-[0_0_26px_rgba(255,46,76,0.95)]" />

          {/* Iconic Spider-Sense comic tingle arcs */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="relative h-full w-full text-[#FF2E4C]"
          >
            <path
              d="M11 19 L17 15 L15 22 L21 18 M53 19 L47 15 L49 22 L43 18 M11 45 L17 49 L15 42 L21 46 M53 45 L47 49 L49 42 L43 46"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      </motion.div>

      {/* Trailing Spatial Outer Ring with Momentary Focus Surge */}
      <motion.div
        style={{ x: outerX, y: outerY }}
        className="fixed top-0 left-0 -ml-4 -mt-4 h-8 w-8 will-change-transform"
      >
        <motion.div
          style={{ scale: ringSurgeScale, filter: ringSurgeFilter }}
          className="h-full w-full will-change-transform"
        >
          <motion.div
            animate={{
              opacity: visible ? 1 : 0,
              scale: outerScale,
              borderColor: isInteractive
                ? 'rgba(255, 46, 76, 0.98)'
                : 'rgba(242, 239, 234, 0.36)',
              backgroundColor: isInteractive
                ? 'rgba(225, 29, 56, 0.18)'
                : 'rgba(225, 29, 56, 0)',
              boxShadow: isInteractive
                ? '0 0 18px rgba(225, 29, 56, 0.6)'
                : '0 0 0px rgba(225, 29, 56, 0)',
            }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full w-full items-center justify-center rounded-full border"
          >
            {/* Subtle spatial crosshair ticks shown when locked onto interactive controls */}
            <motion.span
              animate={{
                opacity: isInteractive ? 0.95 : 0,
                rotate: isInteractive ? 45 : 0,
              }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="h-2.5 w-2.5 border border-[#FF2E4C]"
            />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Precision Center Focal Point */}
      <motion.div
        style={{ x: innerX, y: innerY }}
        className="fixed top-0 left-0 -ml-[2.5px] -mt-[2.5px] h-[5px] w-[5px] will-change-transform"
      >
        <motion.div
          animate={{
            opacity: visible ? 1 : 0,
            scale: innerScale,
            backgroundColor: isInteractive ? '#FF2E4C' : '#F2EFEA',
          }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full rounded-full"
        />
      </motion.div>
    </div>
  );
}
