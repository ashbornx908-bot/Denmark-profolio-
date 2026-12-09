import { useEffect, type RefObject } from 'react';

interface MomentumScrollSnapOptions {
  /** Scroll velocity (px/s) above which snap points temporarily disengage */
  disableVelocityPxPerSec?: number;
  /** Scroll velocity (px/s) below which snap points smoothly re-engage */
  reEnableVelocityPxPerSec?: number;
  /** Wheel deltaY impulse threshold that proactively disengages snap on fast flicks */
  wheelBurstThreshold?: number;
  /** Touch swipe velocity (px/ms) threshold that proactively disengages snap */
  touchSwipeThreshold?: number;
  /** Minimum ms to keep snap disabled after a high-velocity impulse to prevent jitter */
  minHoldMs?: number;
}

const FREE_CLASS = 'scroll-snap-free';

/**
 * Momentum-based scroll listener for the main scroll-snap-container.
 * Detects high-velocity mouse wheel, trackpad, and touch swipes to temporarily
 * disable CSS scroll-snap so users can skip across scenes freely, then re-enables
 * snap points once velocity decelerates below the settle threshold.
 */
export function useMomentumScrollSnap(
  containerRef: RefObject<HTMLElement | null>,
  options: MomentumScrollSnapOptions = {}
) {
  const {
    disableVelocityPxPerSec = 1350,
    reEnableVelocityPxPerSec = 240,
    wheelBurstThreshold = 75,
    touchSwipeThreshold = 1.2,
    minHoldMs = 170,
  } = options;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let snapDisabled = false;
    let lastHighVelAt = 0;
    let lastScrollTop = el.scrollTop;
    let lastScrollTime = performance.now();
    let smoothedVelocity = 0;

    let touchActive = false;
    let lastTouchY = 0;
    let lastTouchTime = 0;

    let rafId = 0;
    let idleTimer = 0;
    let disposed = false;

    const enableSnap = () => {
      if (!snapDisabled) return;
      snapDisabled = false;
      el.classList.remove(FREE_CLASS);
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.clearTimeout(idleTimer);
    };

    const monitorDeceleration = () => {
      if (disposed || !snapDisabled) {
        rafId = 0;
        return;
      }

      const now = performance.now();
      const dt = Math.max(8, now - lastScrollTime);
      const currentTop = el.scrollTop;
      const instantVel = (Math.abs(currentTop - lastScrollTop) / dt) * 1000;

      lastScrollTop = currentTop;
      lastScrollTime = now;

      // Exponential smoothing prevents single-frame pauses from prematurely locking snap
      smoothedVelocity = smoothedVelocity * 0.65 + instantVel * 0.35;

      const heldLongEnough = now - lastHighVelAt >= minHoldMs;
      const hitScrollBound =
        currentTop <= 1 || currentTop + el.clientHeight >= el.scrollHeight - 1;

      if (
        !touchActive &&
        heldLongEnough &&
        (smoothedVelocity <= reEnableVelocityPxPerSec || (hitScrollBound && instantVel < 60))
      ) {
        enableSnap();
        return;
      }

      rafId = requestAnimationFrame(monitorDeceleration);
    };

    const disableSnap = (initialVel: number) => {
      const now = performance.now();
      lastHighVelAt = now;
      smoothedVelocity = Math.max(smoothedVelocity, initialVel);

      if (!snapDisabled) {
        snapDisabled = true;
        lastScrollTop = el.scrollTop;
        lastScrollTime = now;
        el.classList.add(FREE_CLASS);
        if (rafId === 0) {
          rafId = requestAnimationFrame(monitorDeceleration);
        }
      }

      // Safety idle fallback guarantees snap always re-enables even if scroll halts abruptly
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (!touchActive && smoothedVelocity <= reEnableVelocityPxPerSec * 1.4) {
          enableSnap();
        }
      }, minHoldMs + 180);
    };

    const handleScroll = () => {
      const now = performance.now();
      const dt = Math.max(4, now - lastScrollTime);
      const currentTop = el.scrollTop;
      const delta = Math.abs(currentTop - lastScrollTop);
      const instantVel = (delta / dt) * 1000;

      lastScrollTop = currentTop;
      lastScrollTime = now;
      smoothedVelocity = smoothedVelocity * 0.55 + instantVel * 0.45;

      if (instantVel >= disableVelocityPxPerSec || smoothedVelocity >= disableVelocityPxPerSec) {
        disableSnap(Math.max(instantVel, smoothedVelocity));
      } else if (snapDisabled) {
        // Refresh idle timer while momentum scroll is still actively moving
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          if (!touchActive) {
            smoothedVelocity = 0;
            enableSnap();
          }
        }, 210);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      // Normalize line/page wheel modes to approximate pixel delta
      const multiplier = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1;
      const absDelta = Math.abs(e.deltaY * multiplier);

      if (absDelta >= wheelBurstThreshold) {
        disableSnap(Math.max(disableVelocityPxPerSec, absDelta * 18));
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      touchActive = true;
      lastTouchY = e.touches[0].clientY;
      lastTouchTime = performance.now();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const now = performance.now();
      const y = e.touches[0].clientY;
      const dt = Math.max(4, now - lastTouchTime);
      const swipeSpeedPxPerMs = Math.abs(y - lastTouchY) / dt;

      lastTouchY = y;
      lastTouchTime = now;

      if (swipeSpeedPxPerMs >= touchSwipeThreshold) {
        disableSnap(swipeSpeedPxPerMs * 1000);
      }
    };

    const handleTouchEnd = () => {
      touchActive = false;
      if (snapDisabled && rafId === 0) {
        rafId = requestAnimationFrame(monitorDeceleration);
      }
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: true });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      disposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.clearTimeout(idleTimer);
      el.classList.remove(FREE_CLASS);
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [
    containerRef,
    disableVelocityPxPerSec,
    minHoldMs,
    reEnableVelocityPxPerSec,
    touchSwipeThreshold,
    wheelBurstThreshold,
  ]);
}
