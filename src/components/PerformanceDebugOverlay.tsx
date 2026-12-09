import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  cancelFrame,
  frame,
  motion,
  useReducedMotion,
  useScroll,
  useVelocity,
} from 'motion/react';
import { RotateCcw, X } from 'lucide-react';
import { useScrollContainer } from '../context/ScrollContainerContext';

interface ThreeRenderStats {
  calls: number;
  triangles?: number;
}

declare global {
  interface Window {
    __THREE_RENDER_STATS__?: ThreeRenderStats;
  }
}

interface DebugSnapshot {
  fps: number;
  frameTimeMs: number;
  scrollVelocity: number;
  peakVelocity: number;
  scrollProgressPct: number;
  snapFree: boolean;
  threeDrawCalls: number;
  threeTriangles: number;
  hasThreeScene: boolean;
  activeCanvases: number;
  fpsHistory: number[];
}

const INITIAL_SNAPSHOT: DebugSnapshot = {
  fps: 60,
  frameTimeMs: 16.7,
  scrollVelocity: 0,
  peakVelocity: 0,
  scrollProgressPct: 0,
  snapFree: false,
  threeDrawCalls: 0,
  threeTriangles: 0,
  hasThreeScene: false,
  activeCanvases: 0,
  fpsHistory: Array(28).fill(60),
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Hidden developer performance overlay toggled via keyboard shortcut (Shift+D or Ctrl/Cmd+Shift+D).
 * Zero runtime overhead while closed. When active, samples Framer Motion's live frame scheduler,
 * scroll-snap container velocity, and Three.js renderer draw calls.
 */
export function PerformanceDebugOverlay() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      // Ctrl/Cmd + Shift + D works anywhere
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 'd') {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      // Shift + D (when not typing in a form field) for convenient iframe testing
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.shiftKey && key === 'd') {
        if (!isEditableTarget(e.target)) {
          e.preventDefault();
          setOpen((prev) => !prev);
        }
        return;
      }

      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <AnimatePresence>
      {open && <PerformanceDebugPanel onClose={() => setOpen(false)} />}
    </AnimatePresence>
  );
}

interface PerformanceDebugPanelProps {
  onClose: () => void;
}

function PerformanceDebugPanel({ onClose }: PerformanceDebugPanelProps) {
  const scrollContainerRef = useScrollContainer();
  const prefersReducedMotion = useReducedMotion();
  const [stats, setStats] = useState<DebugSnapshot>(INITIAL_SNAPSHOT);
  const peakVelRef = useRef(0);

  const { scrollY, scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });
  const scrollVelocity = useVelocity(scrollY);

  useEffect(() => {
    let sampleCount = 0;
    let deltaSum = 0;
    let lastPublish = performance.now();
    const history: number[] = Array(28).fill(60);

    const processMotionFrame = ({ delta }: { delta: number }) => {
      // Clamp extreme deltas (e.g. tab resume) so FPS averages remain accurate
      const clampedDelta = Math.min(100, Math.max(4, delta));
      deltaSum += clampedDelta;
      sampleCount++;

      const liveVel = Math.round(scrollVelocity.get());
      const absVel = Math.abs(liveVel);
      if (absVel > peakVelRef.current) {
        peakVelRef.current = absVel;
      }

      const now = performance.now();
      // Publish UI snapshot every ~140ms to avoid adding render overhead while measuring
      if (now - lastPublish >= 140) {
        const avgDelta = sampleCount > 0 ? deltaSum / sampleCount : 16.67;
        const fps = Math.min(144, Math.max(1, Math.round(1000 / avgDelta)));
        history.push(fps);
        if (history.length > 28) history.shift();

        const scrollEl = scrollContainerRef?.current ?? null;
        const snapFree = Boolean(scrollEl?.classList.contains('scroll-snap-free'));
        const threeStats = window.__THREE_RENDER_STATS__;
        const canvases = document.querySelectorAll('canvas').length;

        setStats({
          fps,
          frameTimeMs: Number(avgDelta.toFixed(1)),
          scrollVelocity: liveVel,
          peakVelocity: peakVelRef.current,
          scrollProgressPct: Math.round(scrollYProgress.get() * 100),
          snapFree,
          threeDrawCalls: threeStats?.calls ?? 0,
          threeTriangles: threeStats?.triangles ?? 0,
          hasThreeScene: Boolean(threeStats),
          activeCanvases: canvases,
          fpsHistory: [...history],
        });

        sampleCount = 0;
        deltaSum = 0;
        lastPublish = now;
      }
    };

    const scheduled = frame.update(processMotionFrame, true);
    return () => {
      cancelFrame(scheduled);
    };
  }, [scrollContainerRef, scrollVelocity, scrollYProgress]);

  const handleResetPeak = () => {
    peakVelRef.current = 0;
    setStats((prev) => ({ ...prev, peakVelocity: 0 }));
  };

  const fpsColor =
    stats.fps >= 55 ? 'text-[#F2EFEA]' : stats.fps >= 38 ? 'text-[#F59E0B]' : 'text-[#FF2E4C]';

  return (
    <motion.aside
      role="region"
      aria-label="Performance Debug Overlay"
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-20 left-5 z-[65] w-[296px] rounded-xl border border-white/[0.14] bg-[#09090E]/95 p-4 text-xs text-[#F2EFEA] shadow-[0_18px_46px_rgba(0,0,0,0.82)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5">
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold tracking-wider text-[#F2EFEA] uppercase">
            Performance Debug
          </p>
          <p className="font-mono text-[10px] text-[#9B9AA3]">
            Toggle: Shift+D · Esc to close
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleResetPeak}
            aria-label="Reset peak scroll velocity"
            title="Reset peak velocity"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.1] text-[#9B9AA3] transition-colors hover:border-white/[0.25] hover:text-[#F2EFEA]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close performance debug overlay"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.1] text-[#9B9AA3] transition-colors hover:border-[#E11D38]/70 hover:text-[#F2EFEA]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Metrics Table */}
      <div className="mt-3 divide-y divide-white/[0.07]">
        {/* Framer Motion FPS */}
        <div className="py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#9B9AA3]">Framer Motion FPS</span>
            <span className={`font-mono text-sm font-semibold tabular-nums ${fpsColor}`}>
              {stats.fps} fps{' '}
              <span className="text-[11px] font-normal text-[#9B9AA3]">
                ({stats.frameTimeMs.toFixed(1)} ms)
              </span>
            </span>
          </div>

          {/* Lightweight 28-sample FPS history sparkline */}
          <div
            aria-hidden="true"
            className="mt-2 flex h-7 items-end gap-[2px] rounded bg-white/[0.03] px-1.5 py-1"
          >
            {stats.fpsHistory.map((sample, idx) => {
              const heightPct = Math.max(12, Math.min(100, Math.round((sample / 65) * 100)));
              const barColor =
                sample >= 55 ? 'bg-[#E11D38]/85' : sample >= 38 ? 'bg-[#F59E0B]' : 'bg-[#FF2E4C]';
              return (
                <span
                  key={`fps-${idx}`}
                  style={{ height: `${heightPct}%` }}
                  className={`flex-1 rounded-[1px] ${barColor}`}
                />
              );
            })}
          </div>
        </div>

        {/* Scroll Velocity */}
        <div className="space-y-1.5 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#9B9AA3]">Scroll Velocity</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F2EFEA]">
              {stats.scrollVelocity >= 0 ? '+' : ''}
              {stats.scrollVelocity} px/s
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#9B9AA3]">
            <span className="font-mono tabular-nums">Peak {stats.peakVelocity} px/s</span>
            <span className="font-mono tabular-nums">
              {stats.snapFree ? 'Snap: Free Glide' : 'Snap: Locked'} · {stats.scrollProgressPct}%
            </span>
          </div>
        </div>

        {/* Three.js Draw Calls & Active Render Layers */}
        <div className="space-y-1.5 pt-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[#9B9AA3]">Three.js Draw Calls</span>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F2EFEA]">
              {stats.threeDrawCalls}{' '}
              <span className="text-[11px] font-normal text-[#9B9AA3]">
                {stats.hasThreeScene ? `(${stats.threeTriangles} tris)` : '(Idle / 2D)'}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#9B9AA3]">
            <span>2D Canvas Layers</span>
            <span className="font-mono tabular-nums text-[#C9C6CE]">
              {stats.activeCanvases} active
            </span>
          </div>
        </div>
      </div>
    </motion.aside>
  );
}
