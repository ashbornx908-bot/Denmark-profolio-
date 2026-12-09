import { useEffect, useRef } from 'react';
import { SPIDER_VIDEO_SRC } from '../data/spiderPortfolioData';

const CLIP_START = 2.0;
const CLIP_END = 19.0;

/**
 * Full-viewport 16:9 widescreen background video that auto-plays immediately on load
 * and loops reliably across the 2.0s–19.0s window without stalling or unexpected pauses.
 */
export function BackgroundVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Enforce muted properties imperatively so browsers never block autoplay
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    let rafId = 0;
    let watchdogId = 0;
    let disposed = false;
    let lastSeekAt = 0;
    let lastPlayAttemptAt = 0;

    const getEffectiveEnd = () => {
      if (Number.isFinite(video.duration) && video.duration > CLIP_START + 0.5) {
        return Math.min(CLIP_END, video.duration - 0.12);
      }
      return CLIP_END;
    };

    const seekToClipStart = () => {
      const now = performance.now();
      if (now - lastSeekAt < 200) return;
      lastSeekAt = now;
      try {
        if (video.readyState >= 1) {
          video.currentTime = CLIP_START;
        }
      } catch {
        // Ignore transient seek error before metadata finishes loading
      }
    };

    const ensurePlaying = (force = false) => {
      if (disposed || document.hidden) return;
      const now = performance.now();
      if (!force && now - lastPlayAttemptAt < 250) return;
      lastPlayAttemptAt = now;

      video.muted = true;
      if (video.readyState >= 1) {
        const end = getEffectiveEnd();
        if (video.currentTime < CLIP_START - 0.15 || video.currentTime >= end) {
          seekToClipStart();
        }
      }

      if (video.paused || video.ended) {
        const promise = video.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {
            // Will retry on next user gesture or watchdog cycle
          });
        }
      }
    };

    const checkClipBounds = () => {
      if (disposed || document.hidden) return;
      if (video.readyState >= 1) {
        const end = getEffectiveEnd();
        if (video.currentTime >= end || video.currentTime < CLIP_START - 0.15) {
          seekToClipStart();
        }
      }
      if ((video.paused || video.ended) && video.readyState >= 2) {
        ensurePlaying();
      }
    };

    const handleLoadedMetadata = () => {
      seekToClipStart();
      ensurePlaying(true);
    };

    const handleCanPlay = () => {
      if (video.currentTime < CLIP_START - 0.15) {
        seekToClipStart();
      }
      ensurePlaying(true);
    };

    const handlePause = () => {
      // Immediately recover if the browser unexpectedly pauses the background video while visible
      if (!disposed && !document.hidden) {
        window.setTimeout(() => ensurePlaying(true), 40);
      }
    };

    const handleEnded = () => {
      seekToClipStart();
      ensurePlaying(true);
    };

    const handleStalledOrWaiting = () => {
      if (!disposed && !document.hidden && video.readyState >= 2) {
        ensurePlaying();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.hidden) {
        video.pause();
      } else {
        ensurePlaying(true);
      }
    };

    const handleUserGesture = () => {
      ensurePlaying(true);
    };

    const monitorLoop = () => {
      if (disposed) return;
      checkClipBounds();
      rafId = requestAnimationFrame(monitorLoop);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('timeupdate', checkClipBounds);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('stalled', handleStalledOrWaiting);
    video.addEventListener('waiting', handleStalledOrWaiting);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handleVisibilityOrFocus);
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('keydown', handleUserGesture, { passive: true });

    if (video.readyState >= 1) {
      handleLoadedMetadata();
    } else {
      ensurePlaying(true);
    }

    rafId = requestAnimationFrame(monitorLoop);
    // Low-frequency watchdog guarantees recovery even if RAF throttles during heavy transitions
    watchdogId = window.setInterval(() => {
      if (!disposed && !document.hidden && (video.paused || video.ended)) {
        ensurePlaying(true);
      }
    }, 900);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearInterval(watchdogId);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('timeupdate', checkClipBounds);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('stalled', handleStalledOrWaiting);
      video.removeEventListener('waiting', handleStalledOrWaiting);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handleVisibilityOrFocus);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('keydown', handleUserGesture);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-[#060608]"
    >
      {/* Full-screen edge-to-edge glowing background video looping continuously across 2.0s–19.0s */}
      <video
        ref={videoRef}
        src={SPIDER_VIDEO_SRC}
        muted
        loop
        autoPlay
        playsInline
        preload="auto"
        disablePictureInPicture
        className="h-full w-full object-cover object-center opacity-95 brightness-[1.18] contrast-[1.08] saturate-[1.18]"
      />
      {/* Subtle luminous bloom & crimson atmosphere glow */}
      <div className="absolute inset-0 mix-blend-screen bg-[radial-gradient(circle_at_50%_42%,rgba(255,244,230,0.16),rgba(225,29,56,0.22)_46%,transparent_78%)]" />
      {/* Light top/bottom framing gradient that keeps the video bright while protecting edge legibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#060608]/42 via-transparent to-[#060608]/55" />
    </div>
  );
}
